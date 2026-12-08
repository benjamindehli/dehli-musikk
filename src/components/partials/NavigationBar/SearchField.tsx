"use client";
import type { Lang } from "lib/pageMetadata";

import type { SearchResult } from "helpers/search";

// Dependencies
import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { searchPagePath } from "helpers/urlFormatter";
import Icon from "components/template/Icon";
import {
    faMagnifyingGlass,
    faPhotoFilm,
    faFilm,
    faCartShopping,
    faMusic,
    faGuitar,
    faBullhorn,
    faSliders,
    faComments
} from "@fortawesome/free-solid-svg-icons";
import Link from "components/template/HoverPrefetchLink";

// Lib
import { useLang } from "lib/LangContext";

// Stylesheets
import style from "components/partials/NavigationBar/SearchField.module.scss";

/*
 * The search code is loaded on first use rather than with the page. This field
 * is in the navigation bar on every page, and a static import put the whole
 * scoring module (about 30 KB) into every page's JavaScript for a box most
 * visitors never type in. Focusing the field starts the download, so it is
 * normally there before the first keystroke needs it.
 */
const loadSearch = () => import("helpers/search");

const SearchField = () => {
    const router = useRouter();
    const { lang, languageSlug } = useLang();

    // State
    // No initial value, so both start undefined rather than false/empty. The
    // list is hidden until a search has actually returned something.
    const [showResultsList, setShowResultsList] = useState<boolean | undefined>();
    const [results, setResults] = useState<SearchResult[] | undefined>();

    // Refs
    const resultsListWrapperRef = useRef<HTMLDivElement>(null);
    // Each keystroke starts a search, and they do not finish in order: the first
    // one also waits for the search code and data to download. Only the newest
    // may update the list, or typing "korg" can end on the results for "kor".
    const latestSearchRef = useRef(0);

    const handleShowResultsList = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const searchId = ++latestSearchRef.current;
        const { getSearchResults } = await loadSearch();
        const searchResults = await getSearchResults(event.target.value, lang);
        if (searchId !== latestSearchRef.current) return;
        if (searchResults) {
            setShowResultsList(true);
            setResults(searchResults);
        } else {
            setShowResultsList(false);
        }
    };

    const hideResultsList = () => {
        setShowResultsList(false);
    };

    useEffect(() => {
        const handleClickOutsideResultsList = (event: MouseEvent) => {
            if (resultsListWrapperRef.current && !resultsListWrapperRef.current.contains(event.target as Node) && showResultsList) {
                hideResultsList();
            }
        };
        document.addEventListener("mousedown", handleClickOutsideResultsList);
        return () => {
            document.removeEventListener("mousedown", handleClickOutsideResultsList);
        };
    }, [resultsListWrapperRef, showResultsList]);

    const handleSubmitSearch = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "Enter") {
            let searchString = (event.target as HTMLInputElement).value.replace(/[^a-å0-9- ]+/gi, "");
            searchString = searchString.replace(/\s\s+/g, " ");
            if (searchString.length > 1 && results?.length) {
                router.push(searchPagePath(languageSlug, searchString));
                setShowResultsList(false);
            }
        }
    };

    useEffect(() => {
        const keyDownFunction = (event: KeyboardEvent) => {
            switch (event.keyCode) {
                case 27: // Escape
                    if (showResultsList) {
                        hideResultsList();
                    }
                    break;
                default:
                    return null;
            }
        };
        document.addEventListener("keydown", keyDownFunction);
        return () => {
            document.removeEventListener("keydown", keyDownFunction);
        };
    }, [showResultsList]);

    // The box is a fixed 55px, so the candidates vary by pixel ratio rather than
    // by layout width: x descriptors, and no sizes attribute to get wrong.
    const renderReleaseThumbnail = (thumbnailPaths: SearchResult["thumbnailPaths"], alt: string) => {
        return (
            <picture>
                <source srcSet={`${thumbnailPaths.avif} 1x, ${thumbnailPaths.avif110} 2x`} type="image/avif" />
                <source srcSet={`${thumbnailPaths.webp} 1x, ${thumbnailPaths.webp110} 2x`} type="image/webp" />
                <img src={thumbnailPaths.jpg ? thumbnailPaths.jpg : thumbnailPaths.png} width="55" height="55" alt={alt} />
            </picture>
        );
    };

    const itemTypeIcons = {
        post: faPhotoFilm,
        video: faFilm,
        product: faCartShopping,
        release: faMusic,
        instruments: faGuitar,
        amplifiers: faBullhorn,
        effects: faSliders,
        faq: faComments
    };

    const renderResultsList = (results: SearchResult[] | undefined, lang: Lang) => {
        if (results && results.length) {
            const resultsElements = results.map((result: SearchResult, resultKey: number) => {
                const href = result.hash ? `${result.link}${result.hash}` : result.link;
                return (
                    <Link onClick={() => hideResultsList()} href={href} title={result.linkTitle} key={resultKey} className={style.resultsListItem}>
                        {result.thumbnailPaths && result.thumbnailDescription
                            ? renderReleaseThumbnail(result.thumbnailPaths, result.thumbnailDescription)
                            : ""}
                        <span className={style.resultsListItemText}>{result.text}</span>
                        <span className={`${style.resultsListItemTypeLabel} ${style[result.type]}`}>
                            <span>
                                <Icon icon={itemTypeIcons[result.type as keyof typeof itemTypeIcons]} /> {result.label}
                            </span>
                        </span>
                    </Link>
                );
            });
            return resultsElements;
        } else {
            return <span className={style.resultsListItem}>{lang === "en" ? "No results" : "Ingen resultat"}</span>;
        }
    };

    return (
        <React.Fragment>
            <div className={style.searchFieldContainer}>
                <Icon icon={faMagnifyingGlass} />
                <label htmlFor="search" className={style.hidden}>
                    {lang === "en" ? "Search" : "Søk"}
                </label>
                <input
                    type="search"
                    autoComplete="off"
                    id="search"
                    aria-label={lang === "en" ? "Search" : "Søk"}
                    onFocus={() => void loadSearch()}
                    onChange={handleShowResultsList}
                    onKeyUp={handleSubmitSearch}
                    placeholder={lang === "en" ? "Search" : "Søk"}
                    className={style.searchField}
                />
            </div>
            <div className={`${style.resultsListContainer} ${showResultsList ? style.active : ""}`}>
                <div ref={resultsListWrapperRef} className={style.resultsList}>
                    {renderResultsList(results, lang)}
                </div>
            </div>
        </React.Fragment>
    );
};

export default SearchField;
