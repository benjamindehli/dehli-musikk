import type { LangProps } from "types/content";

// Dependencies
import { getArtistNamesStringFromReleases } from "helpers/releaseHelpers";
import React from "react";
import Link from "components/template/HoverPrefetchLink";

// Data
import releases from "data/portfolio";

const IntroContent = ({ lang, languageSlug }: LangProps) => {
    const facebookLink = "https://www.facebook.com/DehliMusikk/";
    const emailLink = "mailto:superelg@gmail.com";

    const artistNamesString = getArtistNamesStringFromReleases(releases, lang);

    const norwegianContent = (
        <React.Fragment>
            <p>
                Dehli Musikk er et enkeltpersonforetak i Bø i Telemark, drevet av keyboardist og produsent Benjamin Dehli. Foretaket spiller inn
                tangentinstrumenter på låter for artister og band, og lager virtuelle instrumenter og plugins.
            </p>
            <p>
                <Link href={`/${languageSlug}products/`} title="Produkter fra Dehli Musikk">
                    Produktene
                </Link>{" "}
                er sampleinstrumenter spilt inn fra ekte instrumenter, patchbiblioteker for Yamaha DX7 og gratis plugins med åpen kildekode.
                Sampleinstrumentene finnes som VST3, AU og Standalone for macOS, og i en versjon for den gratis Decent Sampler-pluginen, som også
                dekker Windows og Linux.
            </p>
            <p>
                Har du en låt som skal spilles inn og mangler tangenter, ta gjerne kontakt på{" "}
                <a href={facebookLink} title="Dehli Musikks Facebook-side" target="_blank" rel="noopener noreferrer">
                    Facebook
                </a>{" "}
                eller{" "}
                <a href={emailLink} title="Send Dehli Musikk en e-post">
                    e-post
                </a>
                .
            </p>
            <p>
                Sjekk ut{" "}
                <Link href={`/${languageSlug}portfolio/`} title="Dehli Musikks portefølje">
                    porteføljen
                </Link>{" "}
                om du vil høre utgivelser Benjamin Dehli (Dehli Musikk) har bidratt på.
            </p>
            <h2>Artister som Dehli Musikk har samarbeidet med</h2>
            <p>{artistNamesString}.</p>
        </React.Fragment>
    );

    const englishContent = (
        <React.Fragment>
            <p>
                Dehli Musikk is a sole proprietorship in Bø i Telemark, Norway, run by keyboard player and producer Benjamin Dehli. It records
                keyboard instrument tracks for artists and bands, and makes virtual instruments and plugins.
            </p>
            <p>
                The{" "}
                <Link href={`/${languageSlug}products/`} title="Products from Dehli Musikk">
                    products
                </Link>{" "}
                are sample instruments recorded from real instruments, patch libraries for the Yamaha DX7, and free, open source plugins. The sample
                instruments come as VST3, AU and Standalone for macOS, and as a version for the free Decent Sampler plugin, which also covers Windows
                and Linux.
            </p>
            <p>
                If you&apos;re recording a song and want some keyboard instrument tracks, feel free to contact me on{" "}
                <a href={facebookLink} title="Dehli Musikk's Facebook page" target="_blank" rel="noopener noreferrer">
                    Facebook
                </a>{" "}
                or{" "}
                <a href={emailLink} title="Send Dehli Musikk an email">
                    email
                </a>
                .
            </p>
            <p>
                Check out the{" "}
                <Link href={`/${languageSlug}portfolio/`} title="Dehli Musikk's portfolio">
                    portfolio
                </Link>{" "}
                if you want to hear releases where Benjamin Dehli (Dehli Musikk) contributed.
            </p>
            <h2>Artists who have collaborated with Dehli Musikk</h2>
            <p>{artistNamesString}.</p>
        </React.Fragment>
    );

    return <div>{lang === "en" ? englishContent : norwegianContent}</div>;
};

export default IntroContent;
