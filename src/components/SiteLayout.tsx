import { LangProvider } from "lib/LangContext";
import { ModalProvider } from "lib/ModalContext";
import Analytics from "components/partials/Analytics";
import NavigationBar from "components/partials/NavigationBar";
import Footer from "components/partials/Footer";
import SiteJsonLd from "components/SiteJsonLd";
import WebMcpTools from "components/partials/WebMcpTools";
import { preload } from "react-dom";
import style from "App.module.scss";
import { WEBSITE_URL } from "lib/constants";
import type { Lang } from "lib/pageMetadata";

const feedTitles: Record<Lang, string> = { no: "Dehli Musikk nyheter", en: "Dehli Musikk news" };

/*
 * The document both language trees render: app/(no)/layout and app/en/layout
 * differ only in the language they pass. Every page belongs to one of the two,
 * so this is the site's <html>.
 */
export default function SiteLayout({ lang, children }: { lang: Lang; children: React.ReactNode }) {
    /*
     * Called rather than rendered as <link rel="preload">: React turns such a
     * tag into this same hint and then renders the tag too, so every page had
     * the font preloaded twice. crossOrigin is required even same-origin:
     * fonts are always fetched in CORS mode, and without it the preload is not
     * reused and the font downloads twice.
     */
    preload("/fonts/Roboto.woff2", { as: "font", type: "font/woff2", crossOrigin: "anonymous" });

    return (
        <html lang={lang}>
            {/* The root layout's <head>, which the App Router requires. The lint rule
                targets the Pages Router and only recognises this inside app/. */}
            {/* eslint-disable-next-line @next/next/no-head-element */}
            <head>
                {/* No YouTube preconnect here: the player is only fetched once a
                    visitor presses play, so a page-load hint would open a
                    connection that most pages never use. ListItemVideo warms it
                    when someone is about to click instead. */}
                <link rel="alternate" type="application/rss+xml" title={feedTitles[lang]} href={`${WEBSITE_URL}/feed-${lang}.rss`} />
                <SiteJsonLd lang={lang} />
            </head>
            <body>
                <LangProvider lang={lang}>
                    <ModalProvider>
                        <NavigationBar />
                        <div className={style.container}>
                            <main style={{ minHeight: "100vh" }}>{children}</main>
                            <Footer lang={lang} />
                        </div>
                        {/* Registers the site's tools with the browser for in-page
                            agents. Renders nothing. */}
                        <WebMcpTools lang={lang} />
                        <Analytics />
                    </ModalProvider>
                </LangProvider>
            </body>
        </html>
    );
}
