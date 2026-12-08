import type { Lang } from "lib/pageMetadata";

// Helpers
import { getSearchableFrequentlyAskedQuestions, searchDataLanguages, searchDataResponse } from "helpers/searchDataHelpers";

// Data
import frequentlyAskedQuestions from "data/frequentlyAskedQuestions";

export const dynamic = "force-static";

export const generateStaticParams = searchDataLanguages;

export async function GET(request: Request, { params }: { params: Promise<{ lang: string }> }) {
    const { lang } = await params;
    return searchDataResponse(getSearchableFrequentlyAskedQuestions(frequentlyAskedQuestions, lang as Lang));
}
