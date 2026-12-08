import type { Metadata } from "next";
import Link from "components/template/HoverPrefetchLink";
import Button from "components/partials/Button";
import Container from "components/template/Container";
import IntroContent from "components/partials/IntroContent";
import List from "components/template/List";
import ListItem from "components/template/List/ListItem";
import Post from "components/partials/Post";
import Product from "components/partials/Product";
import Release from "components/partials/Portfolio/Release";
import Video from "components/partials/Video";
import SocialMediaLinks from "components/partials/SocialMediaLinks";
import { getLanguageSlug } from "lib/i18n";
import { buildAlternates, socialMetadata, WEBSITE_URL, type Lang } from "lib/pageMetadata";
import { productSlug } from "helpers/ids";
import { latestPosts } from "data/posts";
import { latestProducts } from "data/products";
import { latestReleases } from "data/portfolio";
import { latestVideos } from "data/videos";
import style from "components/routes/Home.module.scss";

const translations = {
    no: {
        metaTitle: "Dehli Musikk - tangentinnspilling og virtuelle instrumenter",
        description:
            "Dehli Musikk spiller inn tangentinstrumenter for artister og band, og lager plugins og sampleinstrumenter. Drevet av Benjamin Dehli i Bø i Telemark.",
        latestPosts: "Siste oppdateringer",
        seeAllPosts: "Se alle innlegg",
        showAllPosts: "Vis alle innlegg",
        latestReleases: "Siste utgivelser",
        seeAllReleases: "Se alle utgivelser",
        showAllReleases: "Vis alle utgivelser",
        latestVideos: "Siste videoer",
        seeAllVideos: "Se alle videoer",
        showAllVideos: "Vis alle videoer",
        latestProducts: "Nyeste produkter",
        seeAllProducts: "Se alle produkter",
        showAllProducts: "Se alle produkter",
        followOnSocialMedia: "Følg Dehli Musikk på sosiale medier"
    },
    en: {
        metaTitle: "Dehli Musikk - keyboard tracks and virtual instruments",
        description:
            "Dehli Musikk records keyboard tracks for artists and bands, and makes plugins and sample instruments. Run by Benjamin Dehli in Bø i Telemark, Norway.",
        latestPosts: "Latest updates",
        seeAllPosts: "See all posts",
        showAllPosts: "Show all posts",
        latestReleases: "Latest releases",
        seeAllReleases: "See all releases",
        showAllReleases: "Show all releases",
        latestVideos: "Latest videos",
        seeAllVideos: "See all videos",
        showAllVideos: "Show all videos",
        latestProducts: "Newest products",
        seeAllProducts: "See all products",
        showAllProducts: "See all products",
        followOnSocialMedia: "Follow Dehli Musikk on social media"
    }
} as const;

export function getHomePageMetadata(lang: Lang): Metadata {
    const t = translations[lang];
    const languageSlug = getLanguageSlug(lang);
    return {
        title: t.metaTitle,
        description: t.description,
        alternates: buildAlternates(lang, { no: "", en: "" }),
        ...socialMetadata(lang, {
            // Kept as the bare brand name: og:title is a social-card heading,
            // not a search snippet, and the keywords read as noise there.
            title: "Dehli Musikk",
            url: `${WEBSITE_URL}/${languageSlug}`,
            description: t.description
        })
    };
}

/*
 * The header spans the full width of the viewport, so every candidate is offered
 * with a w descriptor and sizes="100vw". The browser then multiplies viewport
 * width by device pixel ratio and picks the smallest file that covers it, which
 * is what the previous media + 1x/2x pairs could not express: the widest file
 * was 1680, so any display above 840 CSS px at 2x was served fewer pixels than
 * it could show.
 *
 * Only avif and webp need <source> elements. The <img> carries the jpeg
 * candidates, so it doubles as the fallback for browsers supporting neither.
 */
const HEADER_IMAGE_WIDTHS = [480, 640, 800, 1024, 1260, 1440, 1680, 1920, 2160, 2560, 2880, 3200, 3840];

const headerSrcSet = (extension: "avif" | "webp" | "jpg") =>
    HEADER_IMAGE_WIDTHS.map((width) => `/images/header_${width}.${extension} ${width}w`).join(", ");

const renderHeaderImage = () => (
    <picture className={style.backgroundsImage}>
        <source type="image/avif" sizes="100vw" srcSet={headerSrcSet("avif")} />
        <source type="image/webp" sizes="100vw" srcSet={headerSrcSet("webp")} />
        <img
            src="/images/header_1260.jpg"
            srcSet={headerSrcSet("jpg")}
            sizes="100vw"
            width="1260"
            height="804"
            fetchPriority="high"
            alt="A Korg MS-20 with a cassette and tape recorder"
        />
    </picture>
);

export function HomePage({ lang }: { lang: Lang }) {
    const t = translations[lang];
    const languageSlug = getLanguageSlug(lang);

    return (
        <>
            <div className={style.header} style={{ minHeight: "135px" }}>
                {renderHeaderImage()}
                <div className={style.overlay}>
                    <span className={style.logo}>
                        {/*
                         * This logo is above the fold, but the header image
                         * behind it is the LCP element and already claims
                         * fetchPriority="high". Preloading a 7kB overlay SVG
                         * only takes bandwidth from that, so the hint is
                         * declined here and the logo is fetched on discovery.
                         */}
                        <img src="/images/DehliMusikkLogoInverse.svg" alt="Logo for Dehli Musikk" width="350" height="207" fetchPriority="low" />
                    </span>
                </div>
            </div>

            <div className={style.contentSection} style={{ minHeight: "468px" }}>
                <header>
                    <h1>Dehli Musikk</h1>
                </header>
                <IntroContent lang={lang} languageSlug={languageSlug} />
            </div>

            <div className={style.mutedSection} style={{ minHeight: "650px" }}>
                <Container>
                    <h2 className={style.sectionHeader}>{t.latestPosts}</h2>
                    <List>
                        {latestPosts.map((post) => (
                            <ListItem key={post.id}>
                                <Post post={post} lang={lang} languageSlug={languageSlug} />
                            </ListItem>
                        ))}
                    </List>
                    <div className={style.callToActionButtonContainer}>
                        <Link href={`/${languageSlug}posts/`} title={t.seeAllPosts}>
                            <Button>{t.showAllPosts}</Button>
                        </Link>
                    </div>
                </Container>
            </div>

            <div style={{ minHeight: "650px" }}>
                <Container>
                    <h2 className={style.sectionHeader}>{t.latestReleases}</h2>
                    <List>
                        {latestReleases.map((release) => (
                            <ListItem key={release.id}>
                                <Release release={release} lang={lang} languageSlug={languageSlug} />
                            </ListItem>
                        ))}
                    </List>
                    <div className={style.callToActionButtonContainer}>
                        <Link href={`/${languageSlug}portfolio/`} title={t.seeAllReleases}>
                            <Button>{t.showAllReleases}</Button>
                        </Link>
                    </div>
                </Container>
            </div>

            <div className={style.mutedSection} style={{ minHeight: "650px" }}>
                <Container>
                    <h2 className={style.sectionHeader}>{t.latestVideos}</h2>
                    <List>
                        {latestVideos.map((video) => (
                            <ListItem key={video.id}>
                                <Video video={video} lang={lang} languageSlug={languageSlug} />
                            </ListItem>
                        ))}
                    </List>
                    <div className={style.callToActionButtonContainer}>
                        <Link href={`/${languageSlug}videos/`} title={t.seeAllVideos}>
                            <Button>{t.showAllVideos}</Button>
                        </Link>
                    </div>
                </Container>
            </div>

            <div style={{ minHeight: "650px" }}>
                <Container>
                    <h2 className={style.sectionHeader}>{t.latestProducts}</h2>
                    <List>
                        {latestProducts.map((product) => (
                            <ListItem key={productSlug(product)}>
                                <Product product={product} lang={lang} languageSlug={languageSlug} />
                            </ListItem>
                        ))}
                    </List>
                    <div className={style.callToActionButtonContainer}>
                        <Link href={`/${languageSlug}products/`} title={t.seeAllProducts}>
                            <Button>{t.showAllProducts}</Button>
                        </Link>
                    </div>
                </Container>
            </div>

            <div id="contact" className={style.socialMediaSection} style={{ minHeight: "297px" }}>
                <div className={style.contentSection}>
                    <h2>{t.followOnSocialMedia}</h2>
                    <SocialMediaLinks lang={lang} />
                </div>
            </div>
        </>
    );
}
