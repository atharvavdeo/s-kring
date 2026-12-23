// Copies what the extension shares with the site: the language code, and the panel's own lines.
import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { PAGE_LANGUAGES } from "../sites/desk/js/languages.js";
import { pageStrings } from "./page-strings.mjs";
const root = new URL("../", import.meta.url), at = p => new URL(p, root);
await writeFile(at("extension/lib/languages.js"), `// Copied from sites/desk/js/languages.js by npm run sync. Change it there.\n${await readFile(at("sites/desk/js/languages.js"), "utf8")}`);
// The same look: colours and letters from the site's stylesheet, the living background, the loaders.
const css = await readFile(at("sites/desk/styles.css"), "utf8");
await writeFile(at("extension/look.css"), `/* Copied from sites/desk/styles.css by npm run sync. Change it there. */\n${css.slice(css.indexOf("@font-face"), css.indexOf("* { box-sizing"))}${css.slice(css.indexOf("/* Loaders."), css.indexOf("/* Home */")).replace(", #agent-app .ns-turn-status-spinner", "")}`);
for (const f of ["glass.js", "theme.js"]) await cp(at(`sites/desk/js/${f}`), at(`extension/lib/${f}`));
for (const f of ["fonts", "dots"]) await cp(at(`sites/desk/${f}`), at(`extension/${f}`), { recursive: true });
await mkdir(at("extension/languages"), { recursive: true });
const mine = await pageStrings({ only: "extension" }); let least = 1;
for (const l of Object.keys(PAGE_LANGUAGES)) { const { text } = JSON.parse(await readFile(at(`sites/desk/languages/${l}.json`), "utf8")), some = Object.fromEntries(mine.filter(k => text[k]).map(k => [k, text[k]])); least = Math.min(least, Object.keys(some).length / mine.length); await writeFile(at(`extension/languages/${l}.json`), JSON.stringify(some, null, 1)); }
console.log(`Extension ready: ${mine.length} lines, at least ${Math.round(least * 100)}% in every language.`);
