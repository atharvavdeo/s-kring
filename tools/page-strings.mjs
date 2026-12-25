// Collects every English sentence that the India page can show, for translation.
// Numbers are taken out, so "Results (3)" and "Results (4)" need one translation.
import { readFile } from "node:fs/promises";
import { PACKS } from "../engine/packs/index.js";
import { FIRST_STEPS, HELPER, NOTE, PAPER_KINDS } from "../sites/desk/js/now.js";
import { key } from "../sites/desk/js/languages.js";

const root = new URL("../", import.meta.url);
const SKIP = new Set(["id", "version", "event", "status", "url", "file", "read", "source", "example", "expect", "mistakes", "fact", "kind", "from", "who", "is", "in", "type", "says", "para", "number"]);
function walk(v, out, k = "") {
  if (typeof v === "string") { if (!SKIP.has(k)) out.add(v); }
  else if (Array.isArray(v)) v.forEach(x => walk(x, out, k));
  else if (v && typeof v === "object" && !(v instanceof RegExp)) for (const [n, x] of Object.entries(v)) if (!SKIP.has(n)) walk(x, out, n);
}
// Names of events, files, addresses and page parts. Nobody reads them.
const CODE = /^(AbortError|viewBox|className|htmlFor|form own|0Last date: .*|0Status: .*)$|^\S*[/[\]]\S*$|^\S+\.(json|ics|pdf|js|chunk|completion)$|^\w+:\S*$|^paper:|^X-Unsent|^policy\.0$|^\(max-|assistant-review|SameSite/;
const isText = s => !CODE.test(s) && /[a-z]{2}/.test(s) && !/^[a-z0-9_-]+$/.test(s) && !/^https?:|^application\/|^[#.][a-z]|=>|[{}<>]|^\W*$|^\.\.\/|^, |^MIME-|^Content-T|^PRODID|^UID:|pointer:|tabindex/.test(s);
export async function pageStrings({ only } = {}) {
  const raw = new Set(), panel = only === "extension";
  if (!panel) {
  walk(PACKS.IN.rules, raw); walk(PACKS.IN.facts, raw); walk(FIRST_STEPS.IN, raw); walk(HELPER.IN, raw); walk(NOTE, raw); PAPER_KINDS.forEach(([n]) => raw.add(n));
  for (const s of [FIRST_STEPS.IN, HELPER.IN]) JSON.stringify(s, (k, v) => { if (k === "source" && v) raw.add(v.name); return v; });
  const html = (await readFile(new URL("sites/desk/app.html", root), "utf8")).replace(/<(script|style|head)\b[\s\S]*?<\/\1>/g, "").replace(/<!--[\s\S]*?-->/g, "");
  for (const t of html.split(/<[^>]+>/)) raw.add(t);
  for (const m of html.matchAll(/(?:placeholder|aria-label)="([^"]+)"/g)) raw.add(m[1]);
  }
  // Quoted words in the scripts. Pieces of a template are taken one by one, as the page shows them.
  for (const t of (await readFile(new URL("extension/panel.html", root), "utf8")).replace(/<head[\s\S]*?<\/head>/, "").split(/<[^>]+>/)) raw.add(t);
  for (const f of ["extension/panel.js", "extension/lib/details.js", ...(panel ? [] : ["sites/desk/js/page.js", "sites/desk/site.js", "sites/desk/js/voice.js", "sites/desk/js/demo.js", "sites/desk/js/gift.js", "sites/desk/js/forms.js", "sites/desk/js/papers.js", "sites/desk/js/cover.js", "sites/desk/js/scan.js", "sites/desk/js/policies.js", "sites/desk/js/files.js", "sites/desk/js/claim.js", "sites/desk/js/guides.js", "sites/desk/js/help.js", "sites/desk/js/share.js", "sites/desk/js/family.js", "sites/desk/js/lost.js", "sites/desk/js/find.js", "sites/desk/js/remind.js", "sites/desk/js/hands.js", "sites/desk/js/reminders.js", "proxy/mail-words.mjs", "engine/chance.js", "sites/desk/js/guide.js", "proxy/script.mjs", "sites/desk/js/desk.js", "engine/amounts.js", "engine/engine.js", "engine/parse.js", "engine/dates.js"])]) {
    const code = (await readFile(new URL(f, root), "utf8")).replace(/^\s*(\/\/|import ).*$/gm, "").replace(/\b(className|rel|accept|autocomplete|htmlFor): (\w+ \? )?("[^"]*"( : )?|`[^`]*`)+/g, "");
    for (const m of code.matchAll(/"((?:[^"\\\n]|\\.)*)"/g)) raw.add(m[1].replace(/\\"/g, '"'));
    for (const m of code.matchAll(/`((?:[^`\\]|\\.)*)`/g)) if (!m[1].includes("\\n")) raw.add(m[1].replace(/\$\{(?:[^{}]|\{[^{}]*\})*\}/g, "7"));
  }
  const keys = new Set();
  for (const s of raw) { const k = key(s.replace(/&amp;/g, "&").replace(/&nbsp;/g, " ")); if (isText(k.replace(/\{\d+\}/g, "0")) && k.length < 600) keys.add(k); }
  return [...keys].sort();
}
if (import.meta.url === `file://${encodeURI(process.argv[1])}`) { const s = await pageStrings(); console.log(s.length, "texts,", s.join(" ").split(/\s+/).length, "words"); if (process.argv[2]) console.log(s.join("\n")); }
