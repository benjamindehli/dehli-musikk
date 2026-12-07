import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { config } from "@fortawesome/fontawesome-svg-core";
import "@fortawesome/fontawesome-svg-core/styles.css";
import "style/styles.scss";
import { WEBSITE_URL } from "lib/constants";

config.autoAddCss = false;

/*
 * No openGraph or twitter here. Next.js resolves those two by replacing the
 * parent's object rather than merging into it, so any default set at this level
 * is discarded by every page that declares its own, which is all of them. The
 * sitewide defaults live in socialMetadata() in lib/pageMetadata instead.
 *
 * The other fields below are safe here because no page sets them, so nothing
 * overwrites them. robots is the exception: the noindex pages (search and
 * not-found) declare their own, which replaces this one whole. That is wanted -
 * a page kept out of the index has no preview to size.
 */
export const metadata: Metadata = {
    metadataBase: new URL(WEBSITE_URL),
    /*
     * Lets search engines show a large image preview, a full-length text snippet
     * and a video preview of any length. Without max-image-preview:large Google
     * shows only small thumbnails in Discover and similar surfaces, however big
     * the image. Bing reads the same three directives.
     */
    robots: {
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1
    },
    manifest: "/manifest.json",
    icons: {
        icon: [
            { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
            { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" }
        ],
        // iOS ignores the manifest icons and looks for this one
        apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }]
    },
    other: {
        "fb:app_id": "525744544728800"
    }
};

/*
 * Only themeColor is set: mergeViewport copies the keys a viewport export
 * actually declares over Next's defaults, so width=device-width and
 * initial-scale=1 still come from those and do not need restating.
 *
 * The value matches theme_color in public/manifest.json, which is what the
 * browser falls back to once the site is installed.
 */
export const viewport: Viewport = {
    themeColor: "#C32A22"
};

export default function RootLayout({ children }: { children: ReactNode }) {
    return children;
}
