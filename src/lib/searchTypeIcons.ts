import type { IconDefinition } from "@fortawesome/free-solid-svg-icons";
import { faPhotoFilm, faFilm, faCartShopping, faMusic, faGuitar, faBullhorn, faSliders, faComments } from "@fortawesome/free-solid-svg-icons";

/*
 * The icon on each search result's type badge, shared by the search field's
 * dropdown and the search page. Keyed by the result types in helpers/search;
 * the badge colours for the same keys are in
 * style/abstracts/mixins/_search-type-badges.scss.
 */
export const searchTypeIcons: Record<string, IconDefinition> = {
    post: faPhotoFilm,
    video: faFilm,
    product: faCartShopping,
    release: faMusic,
    instruments: faGuitar,
    amplifiers: faBullhorn,
    effects: faSliders,
    faq: faComments
};
