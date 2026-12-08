import type { Lang } from "lib/pageMetadata";

// Helpers
import { getSearchablePosts, searchDataLanguages, searchDataResponse } from "helpers/searchDataHelpers";

// Data
import posts from "data/posts";

export const dynamic = "force-static";

export const generateStaticParams = searchDataLanguages;

export async function GET(request: Request, { params }: { params: Promise<{ lang: string }> }) {
    const { lang } = await params;
    return searchDataResponse(getSearchablePosts(posts, lang as Lang));
}
