// Copies the shared readers into the partner sites, which must be self-contained when hosted.
import { copyFileSync, mkdirSync } from "node:fs";
for (const site of ["insurer", "transport", "bank"]) {
const to = new URL(`../sites/${site}/engine/`, import.meta.url);
mkdirSync(to, { recursive: true });
for (const f of ["parse.js", "dates.js", "clean.js", "words.js"]) copyFileSync(new URL(`../engine/${f}`, import.meta.url), new URL(f, to));
}
