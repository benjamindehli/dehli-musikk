import type { EquipmentItemData, EquipmentType } from "data/equipment";
import type { FaqItem, Localized, Post, Product, Release, Video } from "types/content";
import type { Lang } from "lib/pageMetadata";
import { LANGUAGES } from "lib/i18n";
import { thumbnailVersion } from "helpers/thumbnailUrls";
import { convertToUrlFriendlyString } from "helpers/urlFormatter";
import { equipmentItemSlug } from "helpers/ids";
/*
 * The JSON the search box fetches at runtime, built from src/data at build time.
 *
 * These files used to live in public/data/ as hand-maintained copies of the same
 * content, which meant every item existed twice in the repo and stayed correct
 * only as long as nobody forgot. Something had already been forgotten:
 * public/data/equipment.json was missing the Roland VP-550 that src/data has.
 *
 * Each payload carries only the fields helpers/search.js actually reads. Nothing
 * else reaches the browser, so a field added for authoring - orderNumber, say -
 * stays out of the search download without anyone having to remember.
 *
 * The shapes below are deliberately identical to what search.js received before,
 * including equipment staying an object keyed by type rather than an array.
 *
 * The one addition is thumbnailVersion: search builds its thumbnail URLs in the
 * browser, where it cannot hash files, so the version helpers/thumbnailUrls puts
 * on every other thumbnail URL travels in here instead.
 *
 * Posts, videos, products and the FAQ are written once per language, under
 * /data/no/ and /data/en/, each carrying only that language's text. A search
 * only ever reads the visitor's language, and the text is most of the weight:
 * videos.json was 357 KB with both. Titles of posts and videos keep both
 * languages, because their URL slugs are built from them. Releases and
 * equipment have nothing to split and stay as one file each.
 */

/** Only the given language's value, in the same keyed shape search reads. */
const inLanguage = (value: Localized, lang: Lang): Partial<Localized> => ({ [lang]: value[lang] });

const searchablePost = (lang: Lang, { title, content, thumbnailFilename, thumbnailDescription }: Post) => ({
    title,
    content: inLanguage(content, lang),
    thumbnailFilename,
    thumbnailDescription,
    thumbnailVersion: thumbnailVersion("/data/posts/web", thumbnailFilename)
});

const searchableVideo = (lang: Lang, { title, content, thumbnailFilename, thumbnailDescription }: Video) => ({
    title,
    content: inLanguage(content, lang),
    thumbnailFilename,
    thumbnailDescription,
    thumbnailVersion: thumbnailVersion("/data/videos/web", thumbnailFilename)
});

// Products need no thumbnail fields: search derives both the image paths and the
// alt text from the title.
const searchableProduct = (lang: Lang, { title, content }: Product) => ({
    title,
    content: inLanguage(content, lang),
    thumbnailVersion: thumbnailVersion("/data/products/web", convertToUrlFriendlyString(title))
});

/*
 * genre is read without a guard in search.js (release.genre.match(...)), so it
 * is passed through as-is rather than defaulted; a release without one should
 * fail loudly here rather than silently score zero.
 */
const searchableRelease = ({ artistName, title, genre, releaseDate, duration, thumbnailFilename, unreleased }: Release) => ({
    artistName,
    title,
    genre,
    releaseDate,
    duration,
    thumbnailFilename,
    unreleased,
    thumbnailVersion: unreleased ? undefined : thumbnailVersion("/data/releases/web", thumbnailFilename)
});

const searchableEquipmentItem = (equipmentType: string, { brand, model }: EquipmentItemData) => ({
    brand,
    model,
    thumbnailVersion: thumbnailVersion(`/data/equipment/${equipmentType}/web`, equipmentItemSlug({ brand, model }))
});

// Every FAQ hit shows the same speech bubble, so each carries the same version
const searchableFaq = (lang: Lang, { question, answer }: FaqItem) => ({
    question: inLanguage(question, lang),
    answer: inLanguage(answer, lang),
    thumbnailVersion: thumbnailVersion("/data/frequentlyAskedQuestions/web", "thumbnail")
});

export const getSearchablePosts = (posts: Post[], lang: Lang) => posts.map((post) => searchablePost(lang, post));
export const getSearchableVideos = (videos: Video[], lang: Lang) => videos.map((video) => searchableVideo(lang, video));
export const getSearchableProducts = (products: Product[], lang: Lang) => products.map((product) => searchableProduct(lang, product));
export const getSearchableReleases = (releases: Release[]) => releases.map(searchableRelease);
export const getSearchableFrequentlyAskedQuestions = (faqs: FaqItem[], lang: Lang) => faqs.map((faq) => searchableFaq(lang, faq));

/** generateStaticParams for the per-language files under /data/[lang]/. */
export const searchDataLanguages = () => (Object.keys(LANGUAGES) as Lang[]).map((lang) => ({ lang }));

export const getSearchableEquipment = (equipmentTypes: Record<string, EquipmentType>) =>
    Object.fromEntries(
        Object.keys(equipmentTypes).map((key) => [
            key,
            {
                equipmentType: equipmentTypes[key].equipmentType,
                name: equipmentTypes[key].name,
                items: equipmentTypes[key].items.map((item) => searchableEquipmentItem(key, item))
            }
        ])
    );

/*
 * Shared by all six route handlers. The cache header matches what Firebase
 * applied to these paths when they were static files, so nothing about how they
 * are cached changes with the move.
 */
export const searchDataResponse = (payload: unknown) =>
    new Response(JSON.stringify(payload), {
        headers: { "Content-Type": "application/json; charset=utf-8" }
    });
