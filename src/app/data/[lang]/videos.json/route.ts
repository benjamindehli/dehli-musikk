import type { Lang } from "lib/pageMetadata";

// Helpers
import { getSearchableVideos, searchDataLanguages, searchDataResponse } from "helpers/searchDataHelpers";

// Data
import videos from "data/videos";

export const dynamic = "force-static";

export const generateStaticParams = searchDataLanguages;

export async function GET(request: Request, { params }: { params: Promise<{ lang: string }> }) {
    const { lang } = await params;
    return searchDataResponse(getSearchableVideos(videos, lang as Lang));
}
