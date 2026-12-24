// Makes a copy that can be hosted. It uploads nothing.
//   node tools/release.mjs                      uses the addresses in tools/addresses.json
//   node tools/release.mjs desk=https://a insurer=https://b transport=https://c bank=https://d proxy=https://e
// Writes release/desk, release/insurer, release/transport, release/bank, release/proxy and release/extension.
// Each of the first five is one project on any host. The keys go in the proxy host's own settings, never in a file.
import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { extname, join, posix } from "node:path";
import { fileURLToPath } from "node:url";
import { APP, KEEP, RULES } from "./headers.mjs";

const root = fileURLToPath(new URL("../", import.meta.url)), given = process.argv.slice(2);
const to = given.length ? Object.fromEntries(given.map(a => [a.slice(0, a.indexOf("=")), a.slice(a.indexOf("=") + 1).replace(/\/+$/, "")])) : JSON.parse(await readFile(join(root, "tools/addresses.json"), "utf8"));
const LOCAL = { desk: "http://localhost:8081", insurer: "http://localhost:8080", transport: "http://localhost:8082", bank: "http://localhost:8083", proxy: "http://localhost:8790" }, SITES = ["desk", "insurer", "transport", "bank"];
const stop = why => { console.error(why); process.exit(1); };
for (const k of Object.keys(LOCAL)) if (!to[k]) stop(`Please give an address for ${k}, such as ${k}=https://example.org`);
const testing = Object.values(to).every(u => /^http:\/\/localhost:\d+$/.test(u));
for (const [k, u] of Object.entries(to)) { let ok; try { ok = new URL(u).origin === u; } catch { ok = false; } if (!ok || (!testing && !u.startsWith("https://"))) stop(`${k} must be a plain https address, without a path: ${u}`); }
if (new Set(Object.values(to)).size !== 5) stop("Every part needs an address of its own.");

const out = join(root, testing ? "test-results/release" : "release"); await rm(out, { recursive: true, force: true }); await mkdir(out, { recursive: true });
const TEXT = new Set([".js", ".mjs", ".json", ".hocon", ".html", ".css", ".txt", ".xml", ".webmanifest", ".md"]);
async function files(dir) { return (await readdir(dir, { withFileTypes: true, recursive: true })).filter(f => f.isFile()).map(f => join(f.parentPath, f.name)); }
// One pass, so that no address is swapped twice.
const swap = async dir => { for (const f of await files(dir)) if (TEXT.has(extname(f)) && !/[/\\]runtime[/\\]/.test(f)) { const t = await readFile(f, "utf8"), n = t.replace(/http:\/\/localhost:(?:808[0-3]|8790)/g, u => to[Object.keys(LOCAL).find(k => LOCAL[k] === u)]); if (n !== t) await writeFile(f, n); } };
for (const s of SITES) {
  await cp(join(root, "sites", s), join(out, s), { recursive: true, filter: f => !/[/\\](tests|\.site|\.vercel|vercel\.json)$/.test(f) }); await swap(join(out, s));
  const list = [...RULES, KEEP].map(r => ({ source: r.source, headers: Object.entries(r.headers).map(([key, value]) => ({ key, value })) }));
  await writeFile(join(out, s, "vercel.json"), JSON.stringify({ ...(s === "desk" ? { rewrites: APP } : {}), headers: list }, null, 2));
}
// Error reports name the version they came from.
const watch = join(out, "desk/js/watch.js"), sha = (process.env.VERCEL_GIT_COMMIT_SHA || "").replace(/[^0-9a-f]/g, "").slice(0, 12); if (sha) await writeFile(watch, (await readFile(watch, "utf8")).replace('RELEASE = "dev"', `RELEASE = "${sha}"`));
// The page's own files import each other several steps deep. Naming them all in the page lets a first visit
// fetch them at once. The runtime is left out: it loads after the page is ready.
const page = join(out, "desk/app.html"), html = await readFile(page, "utf8"), deep = new Set(), queue = [...html.matchAll(/<script type="module" src="(js\/[^"]+)"/g)].map(m => m[1]);
while (queue.length) { const f = queue.pop(); if (deep.has(f)) continue; deep.add(f); if (f.startsWith("runtime/")) continue; for (const m of (await readFile(join(out, "desk", f), "utf8")).matchAll(/^\s*(?:import|export)\b[^;"']*["'](\.[^"']+)["']/gm)) queue.push(posix.join(posix.dirname(f), m[1])); }
await writeFile(page, html.replace(/<link rel="modulepreload"[^>]*>/g, "").replace("</head>", `${[...deep].sort().map(f => `<link rel="modulepreload" href="${f}">`).join("")}\n</head>`));

await cp(join(root, "extension"), join(out, "extension"), { recursive: true }); await swap(join(out, "extension"));

const p = join(out, "proxy"), dev = await readFile(join(root, "proxy/dev.mjs"), "utf8"), ext = dev.match(/chrome-extension:\/\/[a-p]{32}/)[0];
await mkdir(join(p, "api"), { recursive: true });
for (const f of [...["handler", "translate", "language", "language-data", "script", "words", "remind", "mail-words"].map(n => `proxy/${n}.mjs`), "sites/desk/js/languages.js", "sites/desk/js/story.js", "sites/desk/languages"]) await cp(join(root, f), join(p, f), { recursive: true });
await cp(join(root, "engine"), join(p, "engine"), { recursive: true });
await writeFile(join(p, "package.json"), JSON.stringify({ name: "sakring-proxy", private: true, type: "module", engines: { node: ">=20" } }, null, 2));
await writeFile(join(p, "vercel.json"), JSON.stringify({ rewrites: [{ source: "/v1/(.*)", destination: "/api/model" }], functions: { "api/model.mjs": { maxDuration: 120 } }, crons: [{ path: "/v1/remind/run", schedule: "30 2 * * *" }] }, null, 2));
// The same function as proxy/api/model.mjs, which a host can also run straight from this project.
const origins = [...SITES.map(s => to[s]), ext];
await writeFile(join(p, "proxy/origins.json"), `${JSON.stringify({ origins }, null, 2)}\n`);
await writeFile(join(p, "api/model.mjs"), (await readFile(join(root, "proxy/api/model.mjs"), "utf8")).replaceAll('"../', '"../proxy/'));
if (!given.length && JSON.parse(await readFile(join(root, "proxy/origins.json"), "utf8")).origins.join() !== origins.join()) stop("proxy/origins.json does not match tools/addresses.json.");

// Last look: no local address, no key, nothing private.
const bad = []; const secrets = (await readFile(join(root, ".env"), "utf8").catch(() => "")).split("\n").map(l => l.split("=")[1]?.trim()).filter(v => v && v.length > 20 && !/^https?:|\//.test(v));
for (const f of await files(out)) { const t = await readFile(f, "latin1"), name = f.slice(out.length + 1); if (/[/\\]\.env|\.pem$/.test(f)) bad.push(`${name}: private file`); if (secrets.some(s => t.includes(s))) bad.push(`${name}: holds a key`); if (!testing && !/[/\\]runtime[/\\]/.test(f) && TEXT.has(extname(f)) && /localhost:(808[0-3]|8790)/.test(t)) bad.push(`${name}: local address`); }
if (bad.length) stop(`Not ready:\n${bad.join("\n")}`);
console.log(`Ready in ${testing ? "test-results/release" : "release"}: ${(await files(out)).length} files. No key and no local address in them.`);
