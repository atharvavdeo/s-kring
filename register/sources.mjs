// Reads the official page behind every hand-checked rule again and says what is different.
// It never edits a rule. A changed page is a job for a person.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { crawl as localCrawl } from "../scout/local.mjs";
import { figures } from "./trust.mjs";

const same = u => { try { return decodeURI(new URL(u).href); } catch { return u; } };   // "Kotak.com" and "kotak.com" are one address
const plain = s => s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
const hash = s => createHash("sha256").update(plain(s)).digest("hex").slice(0, 16);

// [{ url, rules, quotes }] for every rule in every hand-checked country.
export function watched(packs) {
  const by = new Map();
  for (const [cc, pack] of Object.entries(packs)) for (const r of pack.rules) for (const s of [r.source].flat()) {
    if (!s?.url) continue;
    const w = by.get(s.url) || { url: s.url, name: s.name, rules: [], quotes: [] };
    w.rules.push(`${cc}:${r.id}`); if (s.quote && !w.quotes.includes(s.quote)) w.quotes.push(s.quote); by.set(s.url, w);
  }
  return [...by.values()];
}

export function judge(w, doc, was, today) {
  if (!doc) return { ...was, state: "not readable", last_try: today };
  const now = { hash: hash(doc.text), figures: [...figures(doc.text)].sort((a, b) => a - b), last_read: today }, page = plain(doc.text), lost = w.quotes.filter(q => !page.includes(plain(q)));
  if (!was?.hash) return { ...now, state: lost.length ? "quote not found" : "first reading", ...(lost.length && { lost }) };
  if (lost.length) return { ...now, state: "quote gone", lost, since: was.state === "quote gone" ? was.since : today };
  if (now.hash === was.hash) return { ...now, state: "same" };
  const a = new Set(was.figures), b = new Set(now.figures);
  return { ...now, state: "page changed", figures_gone: [...a].filter(n => !b.has(n)).slice(0, 30), figures_new: [...b].filter(n => !a.has(n)).slice(0, 30) };
}

export async function checkSources(packs, { crawl = localCrawl, before = {}, today }) {
  const list = watched(packs), { docs, refused } = await crawl({ government: [], listed: [...new Set(list.map(w => new URL(w.url).hostname.toLowerCase().replace(/^www\./, "")))], urls: list.map(w => w.url), follow: false, words: {}, seconds: 40 });
  const by = new Map(docs.flatMap(d => [d.asked, d.url].filter(Boolean).map(u => [same(u), d]))), why = new Map((refused || []).map(r => [same(r.url), r.why]));
  return Object.fromEntries(list.map(w => [w.url, { name: w.name, rules: w.rules, ...judge(w, by.get(same(w.url)), before[w.url], today), ...(!by.get(same(w.url)) && { why: why.get(same(w.url)) || "no answer" }) }]));
}
export const needsPerson = results => Object.entries(results).filter(([, r]) => ["quote gone", "quote not found", "page changed"].includes(r.state));

if (process.argv[1]?.endsWith("register/sources.mjs")) {
  const { PACKS } = await import("../engine/packs/index.js"), today = new Date().toISOString().slice(0, 10), dir = new URL("./data/", import.meta.url), file = new URL("sources.json", dir);
  const results = await checkSources(PACKS, { before: existsSync(file) ? JSON.parse(readFileSync(file)) : {}, today });
  mkdirSync(dir, { recursive: true }); writeFileSync(file, JSON.stringify(results, null, 1));
  const n = {}; for (const r of Object.values(results)) n[r.state] = (n[r.state] || 0) + 1; console.log(n);
  const l = needsPerson(results), blind = Object.entries(results).filter(([, r]) => r.state === "not readable");
  // This file becomes the text of the daily issue. It exists only when a person has something to read.
  writeFileSync(new URL("to-check.md", dir), l.length ? `# Pages to read again\n\nThe rules were not changed.\n\n${l.map(([u, r]) => `- ${r.name}: **${r.state}**. ${u}\n  - Rules: ${r.rules.join(", ")}${r.lost ? `\n  - Words not found: ${r.lost.map(q => `"${q}"`).join("; ")}` : ""}${r.figures_gone?.length || r.figures_new?.length ? `\n  - Figures gone: ${r.figures_gone.join(", ") || "none"}. New: ${r.figures_new.join(", ") || "none"}` : ""}`).join("\n")}\n` : "");
  if (blind.length) console.log(`A program cannot read these ${blind.length}. Check them by hand:\n${blind.map(([u, r]) => `- ${r.name} (${r.why}): ${u}`).join("\n")}`);
}
