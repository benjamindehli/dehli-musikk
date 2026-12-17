import type { Lang } from "lib/pageMetadata";
import type { Product, ProductVideo } from "types/content";
// Helpers
import { formatContentAsString } from "./contentFormatter";
import { getPlusOneYear } from "./dateFormatter";
import { getMinimumPrice, getPriceCurrency } from "./productPricing";
import { convertToUrlFriendlyString } from "./urlFormatter";
import { productSlug } from "helpers/ids";
import { formatProductFormats } from "./productSpecs";
import { thumbnailUrl } from "./thumbnailUrls";
import { getYouTubeId } from "./youTube";

// Data
import countryCodes from "data/countryCodes";
import videos from "data/videos";
import { WEBSITE_URL } from "lib/constants";

// The LocalBusiness node in components/SiteJsonLd, which every page carries
const SITE_JSON_LD_ID = `${WEBSITE_URL}/`;

// Distinct from the business above, which is an organisation and not a brand,
// following the same fragment convention as #website, #service and #product
const BRAND_JSON_LD_ID = `${WEBSITE_URL}/#brand`;

function generateHasMerchantReturnPolicySnippet() {
    return {
        "@type": "MerchantReturnPolicy",
        applicableCountry: countryCodes,
        returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted"
    };
}

// productType is ordered as [category, ...platforms], e.g.
// ["Sample instruments", "Decent Sampler"] or ["Software", "Elektron SidStation"].
// Only the categories below are software you run; a patch library is sysex data
// for a hardware synth and is a Product but not a SoftwareApplication.
const SOFTWARE_PRODUCT_CATEGORIES = ["Software", "Sample instruments"];

function generateSoftwareApplicationProperties(product: Product) {
    const [category, ...platforms] = product.productType || [];
    if (!SOFTWARE_PRODUCT_CATEGORIES.includes(category)) return null;

    const formats = formatProductFormats(product);

    return {
        /*
         * From the product data now, rather than from a lookup keyed by slug
         * that lived here. That map needed editing whenever a product was
         * added, and a product missing from it got no operatingSystem at all
         * with nothing to show for it - the same silent gap the gallery
         * manifest has a verify step for.
         */
        operatingSystem: product.operatingSystem,
        applicationCategory: ["EntertainmentApplication", "MultimediaApplication"],
        softwareRequirements: platforms.length ? platforms.join(", ") : undefined,
        softwareVersion: product.softwareVersion,
        fileSize: product.fileSize,
        license: product.license,
        /*
         * schema.org has no property for "which plugin formats is this", and
         * fileFormat wants a media type rather than "VST3". A PropertyValue
         * says the same thing without misusing a typed property, and is the
         * shape consumers already read arbitrary specs out of.
         */
        additionalProperty: formats ? [{ "@type": "PropertyValue", name: "Formats", value: formats }] : undefined,
        /*
         * The optional docs link, which is what softwareHelp is for. It lives
         * here rather than beside the other product properties because
         * softwareHelp belongs to SoftwareApplication: the patch libraries are
         * plain Products, so a docs link on one of those stays a button on the
         * page without a structured data equivalent.
         *
         * A page node rather than a bare URL, since softwareHelp expects a
         * CreativeWork.
         */
        softwareHelp: product.documentationLink?.url ? { "@type": "WebPage", url: product.documentationLink.url } : undefined
    };
}

/*
 * The demo video, as the same node its own page describes. Every product demo is
 * also in the videos collection, which knows what the product's copy does not:
 * the duration, the video's own thumbnail and the date it was published. So the
 * product points at that node by its @id - the theater page's, Norwegian slug, as
 * on the video page itself - and repeats only the properties a video rich result
 * needs, so a consumer that does not follow the @id still has a complete video.
 *
 * embedUrl rather than contentUrl: contentUrl is meant for the media file, and a
 * YouTube watch page is not one. The description is left to the video page; it
 * is long, and the products list page carries every product's snippet.
 *
 * A product whose video is not in the collection keeps the authored fields, so
 * a demo added to a product before its video entry still says something true.
 */
function generateProductVideoSnippet(productVideo: ProductVideo, languageSlug: string, lang: Lang, productThumbnailSrc: string) {
    const youTubeId = getYouTubeId(productVideo.contentUrl);
    const embedUrl = youTubeId ? `https://www.youtube.com/embed/${youTubeId}` : undefined;
    const demo = youTubeId ? videos.find((video) => video.youTubeId === youTubeId) : undefined;

    if (!demo) {
        return {
            "@type": "VideoObject",
            name: productVideo.name?.[lang],
            description: productVideo.description?.[lang],
            thumbnailUrl: productThumbnailSrc,
            uploadDate: productVideo.uploadDate ? `${productVideo.uploadDate}T18:00:00Z` : undefined,
            embedUrl
        };
    }

    return {
        "@type": "VideoObject",
        "@id": `${WEBSITE_URL}/videos/${convertToUrlFriendlyString(demo.title.no)}/video/`,
        name: demo.title[lang],
        url: `${WEBSITE_URL}/${languageSlug}videos/${convertToUrlFriendlyString(demo.title[lang])}/video/`,
        embedUrl,
        duration: demo.duration,
        thumbnailUrl: `${WEBSITE_URL}${thumbnailUrl("/data/videos/web", demo.thumbnailFilename, 540, "jpg")}`,
        uploadDate: new Date(demo.timestamp).toISOString()
    };
}

export function generateProductSnippet(product: Product, languageSlug: string, selectedLanguageKey: Lang) {
    const productId = productSlug(product);

    const productDate = new Date(product.timestamp).toISOString();
    const plusOneYear = getPlusOneYear();

    const productThumbnailSrc = `${WEBSITE_URL}${thumbnailUrl("/data/products/web", productId, 540, "jpg")}`;

    /*
     * mainImage and additionalImages are bare filenames, and the files sit in
     * public/product-images. The directory used to be missing here, so every
     * product advertised images at the site root that had never been there, while
     * the merchant feed built the same filenames correctly. Nothing on the page
     * showed it, because what visitors see comes from the generated sizes under
     * data/products/web instead.
     */
    const image = [product?.mainImage]
        .concat(product?.additionalImages || [])
        .filter(Boolean)
        .map((image) => `${WEBSITE_URL}/product-images/${image}`);

    /*
     * One video stays a single object, as it was before products could have
     * several; more than one becomes an array, which video and subjectOf both
     * accept.
     */
    const videoSnippets = (product.videos ?? []).map((productVideo) =>
        generateProductVideoSnippet(productVideo, languageSlug, selectedLanguageKey, productThumbnailSrc)
    );
    const video = videoSnippets.length > 1 ? videoSnippets : videoSnippets[0];

    const softwareApplicationProperties = generateSoftwareApplicationProperties(product);

    /*
     * video belongs to CreativeWork. A SoftwareApplication is one, so the sample
     * libraries and the plugins can carry it, but the patch libraries are typed
     * Product alone, deliberately, and a Product is not a CreativeWork. Their demo
     * attaches through subjectOf instead, which any Thing can carry.
     *
     * Spread rather than assigned, so a product without a video says nothing at
     * all instead of carrying an explicit null.
     */
    const videoProperty = video ? (softwareApplicationProperties ? { video } : { subjectOf: video }) : {};

    const minimumPrice = getMinimumPrice(product);
    const priceCurrency = getPriceCurrency(product);

    const snippet = {
        "@context": "https://schema.org",
        // A single node typed as both, rather than two nodes sharing one @id:
        // same @id means same node, so separate Product/SoftwareApplication
        // snippets would merge into one node with contradictory types.
        "@type": softwareApplicationProperties ? ["Product", "SoftwareApplication"] : "Product",
        /*
         * The product's identity belongs on this site rather than on the store or
         * GitHub page it is downloaded from, which is where the @id used to
         * point: an @id is what other nodes refer to, and handing that to an
         * external URL means anything describing the product describes a page
         * Dehli Musikk does not control. The store URL is still in offers.url
         * and sameAs, which is what those are for.
         *
         * Language independent, so both language versions describe one product,
         * with the localised address in url. The #product fragment keeps it clear
         * of the WebPage node in mainEntityOfPage below, which owns the bare page
         * URL, the same way the WebSite node uses #website to stay clear of the
         * LocalBusiness.
         */
        "@id": `${WEBSITE_URL}/products/${productId}/#product`,
        url: `${WEBSITE_URL}/${languageSlug}products/${productId}/`,
        description: formatContentAsString(product.content[selectedLanguageKey]),
        /*
         * References the LocalBusiness node that SiteJsonLd puts on every page,
         * rather than describing Dehli Musikk again. As anonymous nodes these
         * were two more copies of the business sitting beside the real one in the
         * same document with nothing tying them together.
         *
         * name is restated rather than left to the reference alone: each snippet
         * here goes out in its own script tag instead of a shared @graph, and a
         * consumer that reads one tag in isolation would otherwise see a brand
         * with no name. The value is the referenced node's own, so the two cannot
         * disagree.
         *
         * The brand is its own node rather than a reference to the business.
         * Google requires a typed object here and reports "Invalid object type
         * for field brand" without one, but typing the business's @id as Brand
         * would add Brand to that node's types, which it is not. A separate @id
         * gives the brand one identity across all the product pages, instead of
         * the anonymous copy per page this replaced, without touching the
         * business node.
         */
        brand: { "@type": "Brand", "@id": BRAND_JSON_LD_ID, name: "Dehli Musikk" },
        productionDate: productDate,
        releaseDate: productDate,
        name: product.title,
        image: image.length ? image : productThumbnailSrc,
        ...videoProperty,
        offers: {
            "@type": "Offer",
            /*
             * Store products are pay what you want, so this is the least a buyer
             * can pay and not a fixed amount. minPrice below says so.
             *
             * price stays regardless: Merchant Center compares it against the
             * g:price in the product feed when it crawls this page, and dropping
             * it in favour of the specification alone would leave that with
             * nothing to match. The two are the same number by construction.
             */
            price: minimumPrice,
            priceCurrency,
            // Nothing to qualify where a product is free: no minimum to clear,
            // and minPrice: 0 would only restate the price above.
            ...(minimumPrice > 0
                ? {
                      priceSpecification: {
                          "@type": "PriceSpecification",
                          minPrice: minimumPrice,
                          priceCurrency
                      }
                  }
                : {}),
            url: product.link.url,
            availability: "https://schema.org/OnlineOnly",
            validFrom: productDate,
            priceValidUntil: plusOneYear,
            hasMerchantReturnPolicy: generateHasMerchantReturnPolicySnippet(),
            /*
             * The business itself, which does sell these, so this one stays a
             * reference to the LocalBusiness node the page already describes in
             * full. Typed Organization for the same reason brand is typed: Google
             * wants an object type here. LocalBusiness is a subtype of
             * Organization, so the two descriptions of that node agree.
             */
            seller: { "@type": "Organization", "@id": SITE_JSON_LD_ID, name: "Dehli Musikk" }
        },
        /*
         * dateModified on the page rather than the product: Product has no such
         * property, and it is the page's description that changes. The same
         * date the sitemap and the markdown twin give.
         */
        mainEntityOfPage: {
            "@type": "WebPage",
            "@id": `${WEBSITE_URL}/${languageSlug}products/${productId}/`,
            dateModified: new Date(product.lastmod ?? product.timestamp).toISOString()
        },
        sameAs: product.sameAs?.length ? product.sameAs : undefined,
        ...softwareApplicationProperties
    };
    return snippet;
}

/*
 * The ItemList each list page (posts, videos, portfolio, products) carries. Its
 * @id is the Norwegian list URL in both languages, like every other @id here;
 * the items differ per page and are built there.
 */
export const itemListSnippet = (section: string, name: string, items: unknown[]) => ({
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": `${WEBSITE_URL}/${section}/`,
    name,
    numberOfItems: items.length,
    itemListElement: items
});
