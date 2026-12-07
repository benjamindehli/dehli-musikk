import fs from "node:fs";
import path from "node:path";
import type { Release } from "types/content";

/*
 * Every release, read from releases/data/ rather than imported one by one.
 *
 * This used to be 82 hand-written imports plus the same 82 names again in an
 * array, and the admin dashboard writes a new release's JSON without touching
 * this file - so a new release stayed invisible until someone remembered the
 * third step. Reading the directory makes adding the file the whole job, the
 * same way admin/lib/dataFiles.ts and scripts/verify-release-albums.mjs
 * already read it.
 *
 * Read with fs at build time, as data/products.ts reads versions.json. Nothing
 * that runs in the browser imports this module: search fetches /data/*.json.
 * A running `yarn dev` reads the directory once, so restart it to see a
 * release added while it was running.
 *
 * Declared as Release[] for the reason given in data/products.ts: types/content
 * is the authority, not whatever the JSON happens to infer.
 */
const releasesDir = path.join(process.cwd(), "src/data/releases/data");

/*
 * Artist, then title. The list page, the previous/next links and the sitemap all
 * follow this order. The hand-kept list was meant to be the same order and
 * mostly was, so this mostly reproduces it and fixes the few it had out of place.
 */
const allReleases: Release[] = fs
    .readdirSync(releasesDir)
    .filter((file) => file.endsWith(".json"))
    .map((file) => JSON.parse(fs.readFileSync(path.join(releasesDir, file), "utf8")) as Release)
    .sort((a, b) => a.artistName.localeCompare(b.artistName, "en") || a.title.localeCompare(b.title, "en"));

/*
 * The homepage's "latest" list, derived rather than maintained, as in
 * data/posts.ts. Tracks released together share a releaseDate; the sort is
 * stable, so those fall back to the artist-then-title order above.
 */
const LATEST_COUNT = 3;

const latestReleases = [...allReleases].sort((a, b) => b.releaseDate - a.releaseDate).slice(0, LATEST_COUNT);

export { latestReleases };

export default allReleases;
