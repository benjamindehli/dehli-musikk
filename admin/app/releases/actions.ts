"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Release, ReleaseAlbum, ReleaseInstrumentLink, ReleaseLinks } from "types/content";
import { convertToUrlFriendlyString } from "helpers/urlFormatter";
import { deleteReleaseFile, readDataFile, readReleases, RELEASE_FILE, writeDataFile, writeRelease } from "@admin/lib/dataFiles";
import { fromOsloDate, toOsloDate } from "@admin/lib/dates";
import { clockToSeconds, secondsToClock, secondsToIso } from "@admin/lib/durations";
import { checked, isAbsoluteUrl, Problems, text, texts, type FormState } from "@admin/lib/forms";
import { RELEASE_PLATFORMS } from "./platforms";

/*
 * "KAASIN" + "Wrong" -> "kAASIN_wrong": letters and digits only, Norwegian
 * letters spelled out, first letter lowered. The same rule the old authoring
 * app used, so new files are named like the 81 already there. Only used when a
 * release is created: the album art on disk is named after it.
 */
function camelize(value: string): string {
    return value
        .replace(/Æ/g, "Ae")
        .replace(/æ/g, "ae")
        .replace(/Ø/g, "Oe")
        .replace(/ø/g, "oe")
        .replace(/Å/g, "Aa")
        .replace(/å/g, "aa")
        .replace(/Ë/g, "E")
        .replace(/ë/g, "e")
        .replace(/[^a-zA-Z0-9]/g, "")
        .replace(/^\w/, (first) => first.toLowerCase());
}

const ISRC = /^[A-Z]{2}[A-Z0-9]{3}\d{7}$/;

/*
 * Optional fields are only written when they say something, but a field a
 * release already carries keeps its key even when cleared or false - 14
 * releases say "unreleased": false outright, and dropping that would be a diff
 * with no meaning.
 */
function setOptional<T extends object, K extends keyof T>(target: T, existing: T | undefined, key: K, value: T[K], meaningful: boolean): void {
    if (meaningful || (existing && key in existing)) target[key] = value;
    else delete target[key];
}

function readLinks(form: FormData, existing: ReleaseLinks | undefined, problems: Problems): ReleaseLinks {
    const entered: ReleaseLinks = {};
    for (const platform of RELEASE_PLATFORMS) {
        const url = text(form, `link_${platform.key}`);
        if (!url) continue;
        if (!isAbsoluteUrl(url)) problems.add(`The ${platform.label} link must start with https://.`);
        entered[platform.key] = url;
    }
    // Existing links keep their order, and new ones follow in the list's order.
    const ordered: ReleaseLinks = {};
    for (const key of Object.keys(existing ?? {}) as (keyof ReleaseLinks)[]) if (entered[key]) ordered[key] = entered[key];
    return { ...ordered, ...entered };
}

/*
 * The instrument and product links for one release live as a block of rows in
 * releasesInstruments.json. Rows that stay are kept where and as they are;
 * rows that go are removed; new ones are added at the end of the block. A
 * release whose links did not change leaves the file byte for byte the same.
 */
function updateLinks(all: ReleaseInstrumentLink[], slug: string, instruments: string[], products: string[]): ReleaseInstrumentLink[] {
    const wanted = new Set([...instruments.map((id) => `i:${id}`), ...products.map((id) => `p:${id}`)]);
    const key = (link: ReleaseInstrumentLink) => `${link.isProduct ? "p" : "i"}:${link.equipmentId}`;
    const firstIndex = all.findIndex((link) => link.releaseId === slug);
    const kept = all.filter((link) => link.releaseId === slug && wanted.has(key(link)));
    const present = new Set(kept.map(key));
    const added: ReleaseInstrumentLink[] = [
        ...instruments.filter((id) => !present.has(`i:${id}`)).map((equipmentId) => ({ releaseId: slug, equipmentId })),
        ...products.filter((id) => !present.has(`p:${id}`)).map((equipmentId) => ({ releaseId: slug, equipmentId, isProduct: true }))
    ];
    const others = all.filter((link) => link.releaseId !== slug);
    const block = [...kept, ...added];
    if (firstIndex === -1) return [...others, ...block];
    // Put the block back where the release's first row was.
    const before = all.slice(0, firstIndex).filter((link) => link.releaseId !== slug).length;
    return [...others.slice(0, before), ...block, ...others.slice(before)];
}

export async function saveRelease(originalFile: string | null, _previous: FormState, form: FormData): Promise<FormState> {
    // Bound on the page, but a server action's arguments can be replayed with any value.
    if (originalFile !== null && !RELEASE_FILE.test(originalFile)) return { status: "error", errors: [`Not a release file name: ${originalFile}`] };
    const releases = await readReleases<Release>();
    const existing = originalFile === null ? undefined : releases[originalFile];
    if (originalFile !== null && !existing) return { status: "error", errors: [`Release ${originalFile} no longer exists. Was it deleted?`] };

    const problems = new Problems();
    const artistName = problems.require(text(form, "artistName"), "Artist");
    const title = problems.require(text(form, "title"), "Title");
    const genre = problems.require(text(form, "genre"), "Genre");
    const id = problems.require(text(form, "spotifyId"), "Spotify track id");
    // Written with or without hyphens (NO-ABC-26-00001); stored without, like the rest.
    const isrcCode = text(form, "isrcCode").replace(/[-\s]/g, "").toUpperCase();
    if (isrcCode && !ISRC.test(isrcCode)) problems.add("ISRC must look like DEUJ62100289: two letters, three letters or digits, then seven digits.");
    const spotifyThumbnailUrl = text(form, "spotifyThumbnailUrl");
    if (spotifyThumbnailUrl && !isAbsoluteUrl(spotifyThumbnailUrl)) problems.add("Cover image URL must start with https://.");
    const jsonLdId = text(form, "jsonLdId");
    if (jsonLdId && !isAbsoluteUrl(jsonLdId)) problems.add("JSON-LD id must be a full URL, such as a MusicBrainz recording.");

    const releaseDate = fromOsloDate(text(form, "releaseDate"));
    if (releaseDate === null) problems.add("Release date must be a valid day.");
    const seconds = clockToSeconds(text(form, "duration"));
    if (seconds === null || seconds === 0) problems.add("Length must be a time like 5:25.");

    const links = readLinks(form, existing?.links, problems);

    const slug = existing ? existing.slug : convertToUrlFriendlyString(`${artistName} ${title}`);
    const fileName = existing ? originalFile! : `${camelize(artistName)}_${camelize(title)}.json`;
    if (!existing) {
        if (releases[fileName]) problems.add(`There is already a release file named ${fileName}.`);
        const sameSlug = Object.values(releases).find((release) => release.slug === slug);
        if (sameSlug) problems.add(`Another release already has the URL portfolio/${slug}/ ("${sameSlug.artistName} - ${sameSlug.title}").`);
    }

    if (problems.any || releaseDate === null || seconds === null) return problems.state();

    // The stored length is in milliseconds from Spotify; keep it when the
    // whole seconds were not changed, rather than rounding it off.
    const sameLength = existing && Math.floor(existing.duration / 1000) === seconds;
    const duration = sameLength ? existing.duration : seconds * 1000;
    const durationISO = sameLength ? existing.durationISO : secondsToIso(seconds);
    // Release dates were stored at several different hours over the years; a
    // date that was not changed keeps its exact value.
    const keptDate = existing && toOsloDate(existing.releaseDate) === toOsloDate(releaseDate) ? existing.releaseDate : releaseDate;

    const release: Release = existing
        ? { ...existing, id, artistName, title, duration, durationISO, isrcCode, genre, releaseDate: keptDate, spotifyThumbnailUrl, links }
        : {
              id,
              slug,
              artistName,
              title,
              duration,
              durationISO,
              isrcCode,
              genre,
              releaseDate: keptDate,
              spotifyThumbnailUrl,
              thumbnailFilename: fileName.replace(/\.json$/, ""),
              links
          };
    setOptional(release, existing, "producedByDehliMusikk", checked(form, "producedByDehliMusikk"), checked(form, "producedByDehliMusikk"));
    setOptional(release, existing, "composedByDehliMusikk", checked(form, "composedByDehliMusikk"), checked(form, "composedByDehliMusikk"));
    setOptional(release, existing, "unreleased", checked(form, "unreleased"), checked(form, "unreleased"));
    setOptional(release, existing, "jsonLdId", jsonLdId, Boolean(jsonLdId));

    await writeRelease(fileName, release);

    const allLinks = await readDataFile<ReleaseInstrumentLink[]>("releasesInstruments");
    const updatedLinks = updateLinks(allLinks, slug, texts(form, "instrument"), texts(form, "product"));
    if (JSON.stringify(updatedLinks) !== JSON.stringify(allLinks)) await writeDataFile("releasesInstruments", updatedLinks);

    revalidatePath("/releases", "layout");
    if (!existing) redirect(`/releases/${encodeURIComponent(fileName.replace(/\.json$/, ""))}/?created=1`);
    return { status: "saved", message: `Saved to src/data/releases/data/${fileName}.` };
}

export async function deleteRelease(file: string): Promise<FormState> {
    const releases = await readReleases<Release>();
    const release = releases[file];
    if (!release) redirect("/releases/");
    const albums = await readDataFile<ReleaseAlbum[]>("releaseAlbums");
    const album = albums.find((candidate) => candidate.releaseIds.includes(release.slug));
    if (album)
        return { status: "error", errors: [`This release is a track on the album "${album.title}" in releaseAlbums.json. Remove it there first.`] };

    await deleteReleaseFile(file);
    const links = await readDataFile<ReleaseInstrumentLink[]>("releasesInstruments");
    const remaining = links.filter((link) => link.releaseId !== release.slug);
    if (remaining.length !== links.length) await writeDataFile("releasesInstruments", remaining);
    revalidatePath("/releases", "layout");
    redirect("/releases/?deleted=" + encodeURIComponent(`${release.artistName} - ${release.title}`));
}

export type TrackLookup =
    | {
          ok: true;
          artistName?: string;
          title?: string;
          thumbnailUrl?: string;
          releaseDate?: string;
          duration?: string;
          isrcCode?: string;
          links: ReleaseLinks;
          notes: string[];
      }
    | { ok: false; error: string };

const LOOKUP_OPTIONS = { signal: AbortSignal.timeout(15_000), cache: "no-store" } as const;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

function decodeEntities(value: string): string {
    return value
        .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
        .replace(/&#(\d+);/g, (_, decimal) => String.fromCodePoint(Number(decimal)))
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&amp;/g, "&");
}

/* Every <meta> tag's name or property, with its content, in page order. */
function readMetaTags(html: string): [string, string][] {
    const tags: [string, string][] = [];
    for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
        const key = /\b(?:property|name)="([^"]+)"/i.exec(tag)?.[1];
        const content = /\bcontent="([^"]*)"/i.exec(tag)?.[1];
        if (key && content !== undefined) tags.push([key.toLowerCase(), decodeEntities(content).trim()]);
    }
    return tags;
}

type SpotifyPage = { title?: string; artists: string[]; thumbnailUrl?: string; releaseDate?: string; seconds?: number };

/*
 * The public track page, open.spotify.com/track/<id>, describes the track in
 * its meta tags for link previews: og:title, og:image, music:musician_description,
 * music:release_date and music:duration (seconds). The Web API would need a
 * Spotify developer app, which needs an account Spotify lets make one.
 *
 * This depends on Spotify keeping those tags. If they go, the lookup fills
 * less, and the fields are typed in as before; nothing is saved without review.
 */
async function readSpotifyPage(trackId: string): Promise<SpotifyPage | { error: string }> {
    const response = await fetch(`https://open.spotify.com/track/${trackId}`, {
        ...LOOKUP_OPTIONS,
        headers: { "Accept-Language": "en" }
    });
    if (response.status === 404) return { error: "Spotify has no track with that id." };
    if (!response.ok) return { error: `Spotify answered ${response.status}.` };
    const tags = readMetaTags(await response.text());
    const first = (key: string) => tags.find(([name, content]) => name === key && content)?.[1];

    // "2020 Vision · Song · 2021": the artist comes first in og:description.
    const describedArtist = first("og:description")?.split(" · ")[0];
    const musicians = tags.filter(([name, content]) => name === "music:musician_description" && content).map(([, content]) => content);
    const artists = musicians.length ? musicians : describedArtist ? [describedArtist] : [];
    const image = first("og:image");
    const date = first("music:release_date")?.slice(0, 10);
    const seconds = Number(first("music:duration"));

    return {
        title: first("og:title"),
        artists,
        thumbnailUrl: image && isAbsoluteUrl(image) ? image : undefined,
        releaseDate: date && DAY.test(date) ? date : undefined,
        seconds: Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds) : undefined
    };
}

type DeezerTrack = { link?: unknown; title?: string; isrc?: string; duration?: number; release_date?: string; artist?: { name?: string } };

const isDeezerTrackUrl = (link: unknown): link is string =>
    typeof link === "string" && /^https:\/\/www\.deezer\.com\/(?:[a-z]{2}\/)?track\/\d+$/.test(link);

/*
 * Deezer's API needs no key. A search hit is only taken when the title and
 * the first artist match exactly, and the length is within two seconds when
 * Spotify gave one, so a cover version or remix is not picked up. The hit is
 * then fetched whole, since search results leave out the ISRC.
 */
async function findOnDeezer(artistName: string, title: string, seconds: number | undefined): Promise<DeezerTrack | undefined> {
    const query = encodeURIComponent(`artist:"${artistName}" track:"${title}"`);
    const response = await fetch(`https://api.deezer.com/search/track?q=${query}`, LOOKUP_OPTIONS);
    if (!response.ok) return undefined;
    const data: { data?: (DeezerTrack & { id?: number })[] } = await response.json();
    const same = (a: string | undefined, b: string) => a?.trim().toLowerCase() === b.trim().toLowerCase();
    const matches = (data.data ?? []).filter(
        (track) =>
            same(track.title, title) &&
            same(track.artist?.name, artistName) &&
            (seconds === undefined || Math.abs((track.duration ?? -99) - seconds) <= 2)
    );
    // Without a length to tell them apart, several exact matches are ambiguous.
    if (matches.length === 0 || (seconds === undefined && matches.length > 1) || typeof matches[0].id !== "number") return undefined;
    const full = await fetch(`https://api.deezer.com/track/${matches[0].id}`, LOOKUP_OPTIONS);
    // Deezer reports errors as an error object with status 200.
    const track: DeezerTrack & { error?: unknown } = full.ok ? await full.json() : {};
    return !track.error && isDeezerTrackUrl(track.link) ? track : undefined;
}

/*
 * Fills a release from Spotify's public track page and Deezer's open API, with
 * no keys: title, artist, cover, release date and length from Spotify, and
 * the ISRC and Deezer link from the same track on Deezer. Odesli used to find
 * the other services' links too, but closed its free public API in 2026, so
 * those are pasted by hand. Genre is typed in as before.
 */
export async function fetchFromSpotify(spotifyId: string): Promise<TrackLookup> {
    const trackId = spotifyId
        .replace(/^https:\/\/open\.spotify\.com\/(?:intl-[a-z]+\/)?track\//, "")
        .replace(/\?.*$/, "")
        .replace(/\/$/, "")
        .trim();
    if (!/^[A-Za-z0-9]{22}$/.test(trackId)) return { ok: false, error: "That is not a Spotify track id (22 letters and digits) or track link." };

    let page: SpotifyPage;
    try {
        const result = await readSpotifyPage(trackId);
        if ("error" in result) return { ok: false, error: result.error };
        page = result;
    } catch (error) {
        return { ok: false, error: `Could not reach Spotify: ${(error as Error).message}` };
    }

    const notes: string[] = [];
    const missing = [!page.title && "title", !page.artists.length && "artist", !page.releaseDate && "release date", !page.seconds && "length"];
    if (missing.some(Boolean)) notes.push(`Spotify's page did not give: ${missing.filter(Boolean).join(", ")}.`);

    const links: ReleaseLinks = { spotify: `https://open.spotify.com/track/${trackId}` };
    let deezer: DeezerTrack | undefined;
    if (page.title && page.artists.length) {
        try {
            deezer = await findOnDeezer(page.artists[0], page.title, page.seconds);
            if (deezer && isDeezerTrackUrl(deezer.link)) links.deezer = deezer.link;
            else notes.push("Not found on Deezer, so no ISRC.");
        } catch (error) {
            notes.push(`Could not reach Deezer: ${(error as Error).message}`);
        }
    }

    const isrc = deezer?.isrc?.toUpperCase();
    const seconds = page.seconds ?? deezer?.duration;
    const deezerDate = deezer?.release_date && DAY.test(deezer.release_date) ? deezer.release_date : undefined;
    return {
        ok: true,
        artistName: page.artists.join(", ") || undefined,
        title: page.title,
        thumbnailUrl: page.thumbnailUrl,
        releaseDate: page.releaseDate ?? deezerDate,
        duration: seconds ? secondsToClock(seconds) : undefined,
        isrcCode: isrc && /^[A-Z]{2}[A-Z0-9]{3}\d{7}$/.test(isrc) ? isrc : undefined,
        links,
        notes
    };
}
