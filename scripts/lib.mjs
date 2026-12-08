/*
 * Shared by the scripts in this folder. They run under plain Node, outside the
 * bundler, so they cannot use the site's path aliases.
 */
import fs from "node:fs";
import path from "node:path";

/** The canonical origin, no trailing slash. The same value as WEBSITE_URL in src/lib/constants.ts. */
export const SITE_ORIGIN = "https://www.dehlimusikk.no";

/** Reads a JSON file given relative to the repo root (the scripts run from there). */
export const readJson = (relativePath) => JSON.parse(fs.readFileSync(path.join(process.cwd(), relativePath), "utf8"));
