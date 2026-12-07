"use client";

import Link from "next/link";
import { useState, type ComponentProps } from "react";

/*
 * next/link, but prefetching only once the visitor shows intent.
 *
 * Every page here is static, and for a static route the default <Link>
 * prefetches the whole page's data as soon as the link scrolls into view.
 * Measured on a production build: opening the home page prefetched 1.3 MB (the
 * navigation alone pulls the full videos, posts, portfolio and products
 * lists), and scrolling /videos/ prefetched 200 files, 8.6 MB, for pages the
 * visitor mostly never opens.
 *
 * This is the hover-triggered pattern from Next's prefetching guide
 * (node_modules/next/dist/docs/app/guides/prefetching.md): no prefetch until
 * the pointer enters the link, keyboard focus reaches it, or a finger touches
 * it, then the default behaviour. The click that follows a hover is still
 * instant; a link nobody reaches for costs nothing.
 */
const HoverPrefetchLink = ({ onMouseEnter, onFocus, onTouchStart, ...props }: ComponentProps<typeof Link>) => {
    const [active, setActive] = useState(false);

    return (
        <Link
            {...props}
            prefetch={active ? null : false}
            onMouseEnter={(event) => {
                setActive(true);
                onMouseEnter?.(event);
            }}
            onFocus={(event) => {
                setActive(true);
                onFocus?.(event);
            }}
            onTouchStart={(event) => {
                setActive(true);
                onTouchStart?.(event);
            }}
        />
    );
};

export default HoverPrefetchLink;
