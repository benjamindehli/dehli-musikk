/*
 * Looks up the latest GitHub release of every product that has a repository and
 * writes the version numbers to src/data/products/data/versions.json, which
 * data/products.ts merges into the product data. Run from the repo root before
 * the build:
 *
 *   node scripts/fetch-product-versions.mjs
 *
 * Fetched rather than authored because the plugins release far faster than the
 * site does - Overtonium went from 1.13.0 to 1.19.0 in six weeks - and a stated
 * version that is out of date is worse than none: it is exactly what an answer
 * engine quotes when asked for the latest one.
 *
 * Never fails the build. A repository that cannot be reached, has no release or
 * has a tag that is not a plain version number is left out, and its product
 * simply states no version. The file is always rewritten from scratch, so a
 * value from an earlier run cannot outlive the release it came from.
 *
 * GITHUB_TOKEN is used when set, which CI does, because GitHub-hosted runners
 * share addresses and the unauthenticated API limit is 60 requests an hour per
 * address. Locally the 16 requests fit comfortably without one.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const PRODUCTS_FILE = path.join(ROOT, "src/data/products/data/all.json");
const OUTPUT_FILE = path.join(ROOT, "src/data/products/data/versions.json");
const REPOSITORY_PATTERN = /^https:\/\/github\.com\/benjamindehli\/([A-Za-z0-9._-]+)\/?$/;
const VERSION_PATTERN = /^\d+(\.\d+){1,3}$/;
const TIMEOUT_MS = 10_000;

/*
 * The repository is the product's own github.com/benjamindehli/<repo> link in
 * sameAs. Only a bare repository URL counts, so a link to a file or a release
 * page in some other field cannot be mistaken for it.
 */
function findRepository(product) {
    for (const url of product.sameAs ?? []) {
        const match = REPOSITORY_PATTERN.exec(url);
        if (match) return match[1];
    }
    return null;
}

async function fetchLatestVersion(repository) {
    const headers = { Accept: "application/vnd.github+json", "User-Agent": "dehli-musikk-build" };
    if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    // releases/latest skips drafts and prereleases, which is what "current version" should mean.
    const response = await fetch(`https://api.github.com/repos/benjamindehli/${repository}/releases/latest`, {
        headers,
        signal: AbortSignal.timeout(TIMEOUT_MS)
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const { tag_name: tag } = await response.json();
    const version = typeof tag === "string" ? tag.replace(/^v/, "") : "";
    if (!VERSION_PATTERN.test(version)) throw new Error(`tag ${JSON.stringify(tag)} is not a version number`);
    return version;
}

const products = JSON.parse(fs.readFileSync(PRODUCTS_FILE, "utf8"));
const lookups = products.map((product) => ({ title: product.title, repository: findRepository(product) })).filter((lookup) => lookup.repository);

const results = await Promise.allSettled(lookups.map((lookup) => fetchLatestVersion(lookup.repository)));

const versions = {};
results.forEach((result, index) => {
    const { title, repository } = lookups[index];
    if (result.status === "fulfilled") {
        versions[title] = result.value;
        console.log(`${title}: ${result.value}`);
    } else {
        console.warn(`${title}: no version stated (${repository}: ${result.reason.cause?.message ?? result.reason.message})`);
    }
});

fs.writeFileSync(OUTPUT_FILE, `${JSON.stringify(versions, null, 4)}\n`);
console.log(`Wrote ${Object.keys(versions).length} of ${lookups.length} versions to ${path.relative(ROOT, OUTPUT_FILE)}`);
