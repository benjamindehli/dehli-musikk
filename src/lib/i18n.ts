import type { Lang } from "lib/pageMetadata";

export const LANGUAGES: Record<Lang, { name: string; slug: string }> = {
    no: { name: "norsk", slug: "" },
    en: { name: "english", slug: "en/" }
};

export const getLanguageSlug = (lang: Lang): string => LANGUAGES[lang]?.slug ?? "";
