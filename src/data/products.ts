import fs from "node:fs";
import path from "node:path";
import type { Product } from "types/content";
import allProductsJson from "./products/data/all.json";

/*
 * Declared as Product[] rather than left as whatever the JSON happens to infer.
 *
 * Inference types the array from the records that exist, so an optional field
 * no product uses yet does not exist on the type at all, and every caller that
 * reads one fails to compile - which is how softwareVersion and fileSize broke
 * the markdown twins the moment they were added to the type but not to any
 * product. The declaration makes types/content authoritative, and adding the
 * first product that carries a field becomes a data change rather than a data
 * change plus a type puzzle.
 */
const authoredProducts: Product[] = allProductsJson;

/*
 * Version numbers come from each product's latest GitHub release, written to
 * versions.json by scripts/fetch-product-versions.mjs before the build. The file
 * is generated and gitignored, so it is read rather than imported: a checkout
 * that has not fetched yet - typecheck, lint, a local build - still compiles and
 * simply states no versions.
 *
 * A fetched version wins over an authored one. The plugins release far more
 * often than the site, so a number typed into the admin is the one likely to be
 * stale; the authored field remains for a product without a GitHub release.
 */
function readFetchedVersions(): Record<string, string> {
    try {
        return JSON.parse(fs.readFileSync(path.join(process.cwd(), "src/data/products/data/versions.json"), "utf8"));
    } catch {
        return {};
    }
}

const fetchedVersions = readFetchedVersions();

const allProducts: Product[] = authoredProducts.map((product) =>
    fetchedVersions[product.title] ? { ...product, softwareVersion: fetchedVersions[product.title] } : product
);

// Derived, not maintained: see the note in data/posts.js
const LATEST_COUNT = 3;

const latestProducts = [...allProducts].sort((a, b) => b.timestamp - a.timestamp).slice(0, LATEST_COUNT);

export { latestProducts };

export default allProducts;
