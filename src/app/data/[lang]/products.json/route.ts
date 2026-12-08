import type { Lang } from "lib/pageMetadata";

// Helpers
import { getSearchableProducts, searchDataLanguages, searchDataResponse } from "helpers/searchDataHelpers";

// Data
import products from "data/products";

export const dynamic = "force-static";

export const generateStaticParams = searchDataLanguages;

export async function GET(request: Request, { params }: { params: Promise<{ lang: string }> }) {
    const { lang } = await params;
    return searchDataResponse(getSearchableProducts(products, lang as Lang));
}
