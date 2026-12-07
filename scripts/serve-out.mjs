// `yarn start`: serve the static export in out/ locally.
//
// `next start` refuses to run with `output: "export"`, so this stands in for
// it. Run `yarn build` first. Mirrors the parts of Firebase Hosting the site
// relies on: trailing-slash redirects for directories, index.html inside them,
// and out/404.html for anything missing. Headers and redirects in firebase.json
// are not applied - this is for looking at pages, not for testing the edge.
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..", "out");
const port = Number(process.env.PORT) || 3000;

const types = {
    ".html": "text/html; charset=utf-8",
    ".md": "text/markdown; charset=utf-8",
    ".txt": "text/plain; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".xml": "application/xml; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".avif": "image/avif",
    ".gif": "image/gif",
    ".ico": "image/x-icon",
    ".woff2": "font/woff2",
    ".mp3": "audio/mpeg",
    ".mp4": "video/mp4"
};

if (!existsSync(root)) {
    console.error("No out/ directory. Run `yarn build` first.");
    process.exit(1);
}

function send(res, status, file) {
    res.writeHead(status, { "Content-Type": types[path.extname(file).toLowerCase()] ?? "application/octet-stream" });
    createReadStream(file).pipe(res);
}

createServer((req, res) => {
    const { pathname } = new URL(req.url ?? "/", "http://localhost");
    let decoded;
    try {
        decoded = decodeURIComponent(pathname);
    } catch {
        res.writeHead(400).end();
        return;
    }
    const file = path.join(root, decoded);
    // path.join normalises "..", so anything outside out/ is a traversal attempt.
    if (file !== root && !file.startsWith(root + path.sep)) {
        res.writeHead(403).end();
        return;
    }

    const stat = existsSync(file) ? statSync(file) : null;
    if (stat?.isDirectory()) {
        if (!pathname.endsWith("/")) {
            res.writeHead(301, { Location: pathname + "/" }).end();
            return;
        }
        const index = path.join(file, "index.html");
        if (existsSync(index)) return send(res, 200, index);
    } else if (stat?.isFile()) {
        return send(res, 200, file);
    }

    const notFound = path.join(root, "404.html");
    if (existsSync(notFound)) return send(res, 404, notFound);
    res.writeHead(404).end("Not found");
}).listen(port, () => {
    console.log(`Serving out/ at http://localhost:${port}/`);
});
