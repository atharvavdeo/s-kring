// Serves one site folder on this computer: node tools/serve.mjs sites/insurer 8080
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { headersFor } from "./headers.mjs";
const root = resolve(process.argv[2] || "."), port = Number(process.argv[3]) || 8080;
const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".hocon": "text/plain", ".txt": "text/plain", ".md": "text/plain", ".png": "image/png", ".wasm": "application/wasm", ".woff2": "font/woff2", ".mp3": "audio/mpeg", ".webp": "image/webp", ".webmanifest": "application/manifest+json", ".xml": "application/xml" };
createServer(async (req, res) => {
  try {
    let path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    if (path.endsWith("/")) path += "index.html";
    if (!extname(path)) path += ".html"; // /app is app.html, as on most hosts
    const file = resolve(root, `.${path}`);
    if (!file.startsWith(root + sep)) throw new Error("outside the site");
    const body = await readFile(file);
    res.writeHead(200, { "Content-Type": `${types[extname(file)] || "application/octet-stream"}${/png|woff2|wasm/.test(extname(file)) ? "" : "; charset=utf-8"}`, "Cache-Control": "no-store", ...headersFor(path) }).end(body);
  } catch { res.writeHead(404, { "Content-Type": "text/plain" }).end("Not found"); }
}).listen(port, "127.0.0.1", () => console.log(`Open http://localhost:${port}/`));
