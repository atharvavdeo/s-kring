// Writes the hosting settings of each site and the proxy's list of allowed sites, from tools/addresses.json.
// Every part is one Vercel project whose root folder is sites/<name> or proxy.
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { APP, KEEP, RULES } from "./headers.mjs";

const root = fileURLToPath(new URL("../", import.meta.url)), save = (f, v) => writeFile(root + f, `${JSON.stringify(v, null, 2)}\n`);
const to = JSON.parse(await readFile(`${root}tools/addresses.json`, "utf8")), SITES = ["desk", "insurer", "transport", "bank"];
const headers = [...RULES, KEEP].map(r => ({ source: r.source, headers: Object.entries(r.headers).map(([key, value]) => ({ key, value })) }));
for (const s of SITES) await save(`sites/${s}/vercel.json`, {
  framework: null, installCommand: "", outputDirectory: ".site",
  buildCommand: `node ../../tools/release.mjs && rm -rf .site && cp -R ../../release/${s} .site && rm -f .site/vercel.json`, ...(s === "desk" ? { rewrites: APP } : {}), headers,
});
const ext = (await readFile(`${root}proxy/dev.mjs`, "utf8")).match(/chrome-extension:\/\/[a-p]{32}/)[0];
await save("proxy/origins.json", { origins: [...SITES.map(s => to[s]), ext] });
// Once a day, in the morning in India: the reminder emails. The host sends CRON_SECRET with it.
const CLOCK = [{ path: "/v1/remind/run", schedule: "30 2 * * *" }];
// Only proxy/public is served as files, so the code itself is not.
await save("proxy/vercel.json", { framework: null, installCommand: "", outputDirectory: "public", rewrites: [{ source: "/v1/(.*)", destination: "/api/model" }], functions: { "api/model.mjs": { maxDuration: 120 } }, crons: CLOCK });
