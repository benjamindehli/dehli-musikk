import type { Lang } from "lib/pageMetadata";
import { convertToUrlFriendlyString } from "helpers/urlFormatter";

/*
 * The URL slug of each kind of item: the last path segment of its page, and
 * the id the rest of the site (JSON-LD, sitemaps, search, markdown twins, the
 * admin) refers to it by.
 *
 * Each one used to be rebuilt inline wherever it was needed, about fifty times
 * over. A release slug is "artist title" and an equipment slug "brand model", so
 * a copy that put the two halves together differently would still compile and
 * would quietly point at a page that does not exist. One definition each
 * removes that.
 *
 * The parameters ask only for the fields used, so these work on the full
 * content types and on the partial shapes the admin and linked data carry.
 */

export const releaseSlug = (release: { artistName: string; title: string }): string =>
    convertToUrlFriendlyString(`${release.artistName} ${release.title}`);

export const equipmentItemSlug = (item: { brand: string; model: string }): string => convertToUrlFriendlyString(`${item.brand} ${item.model}`);

export const productSlug = (product: { title: string }): string => convertToUrlFriendlyString(product.title);

/** Posts and videos have a title per language, and so a slug per language. */
export const postSlug = (post: { title: Record<Lang, string> }, lang: Lang): string => convertToUrlFriendlyString(post.title[lang]);

export const videoSlug = (video: { title: Record<Lang, string> }, lang: Lang): string => convertToUrlFriendlyString(video.title[lang]);
