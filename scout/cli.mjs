// npm run scout -- KE            find and draft rules for a country
// npm run scout -- recheck KE    read every source again
// npm run scout -- approve KE KE-1234abcd "Reviewer name"    after a person has read the page
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createModel } from "./model.mjs";
import { scout, recheck } from "./agent.mjs";
import { quotesIn, seal } from "./pack.mjs";

const dir = new URL("./packs/", import.meta.url), file = (cc, ext) => new URL(`${cc}.${ext}`, dir);
const save = pack => { mkdirSync(dir, { recursive: true }); writeFileSync(file(pack.cc, "json"), JSON.stringify(pack, null, 1)); writeFileSync(file(pack.cc, "md"), sheet(pack)); };
const load = cc => { if (!existsSync(file(cc, "json"))) throw new Error(`No rules for ${cc} yet.`); return JSON.parse(readFileSync(file(cc, "json"))); };

// A new run never throws away what a person approved, and an empty run never replaces a full one.
export function carry(old, now) {
  if (!old) return now;
  if (!now.rules.length && old.rules.length) return null;
  const mine = old.rules.filter(r => r.status === "verified" || r.approved), ids = new Set(mine.map(r => r.id));
  return { ...now, listed: [...new Set([...(old.listed || []), ...now.listed])], basis: { ...old.basis, ...now.basis }, facts: { ...now.facts, ...Object.fromEntries(mine.flatMap(r => Object.keys(old.facts).filter(f => f.startsWith(`${r.id}_`)).map(f => [f, old.facts[f]]))) }, rules: [...mine, ...now.rules.filter(r => !ids.has(r.id))] };
}

export function sheet(p) {
  const q = s => `"${s.replace(/\s+/g, " ")}"`, n = p.report;
  return `# ${p.country}: draft rules

Made on ${p.made} by the country scout. Each line below shows the words it came from. **Drafts can be wrong.** Read the page before you approve one.

${p.rules.map(r => `## ${r.title}

${r.status === "verified" ? `Approved by ${r.approved.by} on ${r.approved.on}.` : r.status === "off" ? "**Switched off:** the page has changed." : "Draft. No person has checked it."}

- Rule: ${r.id} (${r.event}). Paid by: ${r.payer}
- Source: [${r.source.name.replace(/[[\]|]/g, " ")}](${r.source.url}), ${r.source.site === "government" ? "government address" : `official site (${p.basis[Object.keys(p.basis).find(h => new URL(r.source.url).hostname.endsWith(h))] || "listed"})`}, read ${r.source.read_on}${r.source.page_date ? `, page dated ${r.source.page_date}` : ", page gives no date"}
- What it is: ${q(r.source.para)}
- Amount: ${r.amount.say}${(r.amount.parts || []).map(a => `\n  - ${q(a.quote)}`).join("")}
${[...r.needs, ...r.doubts].map(x => { const c = x.if.not || x.if, unsure = x.if.not ? " (the two readers disagree, so this never rules anyone out)" : ""; return `- ${c.any ? "Any one of these" : "Needed"}${unsure}:\n${(c.any || [c]).map((y, i) => `  - ${p.facts[y.fact].ask} **${y.is ? "Yes" : "No"}.** ${q(x.quotes[i])}`).join("\n")}`; }).join("\n")}
${r.clocks.map(c => `- Time limit: ${c.say}, ${c.months ? `${c.months} months` : `${c.days} days`} from the ${p.facts[c.from].label.toLowerCase()}\n  - ${q(c.quote)}`).join("\n")}
${r.papers.length ? `- Papers:\n${r.papers.map(x => `  - ${q(x)}`).join("\n")}\n` : ""}${r.steps.length ? `- Steps:\n${r.steps.map(x => `  - ${q(x)}`).join("\n")}\n` : ""}${r.flags.length ? `\n**Check these first:**\n${r.flags.map(f => `- ${f}`).join("\n")}\n` : ""}`).join("\n")}
${p.leads.length ? `## Places to look\n\nThese pages name a payment but do not say enough for a rule.\n\n${p.leads.map(l => `- ${l.title} (${l.event}): ${l.url}`).join("\n")}\n` : ""}
## How it went

${n.seconds} seconds, ${n.model.calls} model calls, ${p.rules.length} drafts kept. On this computer: ${n.crawl.pages} pages from ${n.crawl.sites} official sites (${n.crawl.characters.toLocaleString("en")} characters). Sent to the model: ${n.pages.length} pages (${n.pages.reduce((a, x) => a + x.sent, 0).toLocaleString("en")} characters).

Dropped or refused:
${[...n.dropped.map(d => `- ${d.title}: ${d.what ? `${d.what}, ` : ""}${d.why}`), ...n.refused.map(r => `- ${r.url}: ${r.why}`), ...n.notes.map(x => `- ${x}`)].join("\n") || "- nothing"}
`.replace(/\n{3,}/g, "\n\n");
}

// Optional web search. Without a key the scout uses Wikidata, site menus, site maps and each site's own search box.
export const webSearch = (key, fetcher = fetch) => key ? async query => {
  const r = await fetcher("https://api.tavily.com/search", { method: "POST", signal: AbortSignal.timeout(20_000), headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify({ query, max_results: 8 }) });
  if (!r.ok) throw new Error(`answered ${r.status}`);
  return ((await r.json()).results || []).map(x => x.url).filter(u => typeof u === "string");
} : null;

if (import.meta.main ?? process.argv[1]?.endsWith("scout/cli.mjs")) {
  const [first, ...rest] = process.argv.slice(2), known = ["recheck", "approve"];
  const cc = (known.includes(first) ? rest[0] : first || "").toUpperCase();
  if (!/^[A-Z]{2}$/.test(cc) || new Intl.DisplayNames("en", { type: "region" }).of(cc) === cc) { console.error("Give a two-letter country code, such as KE."); process.exit(1); }
  if (first === "approve") {
    const pack = load(cc), rule = pack.rules.find(r => r.id === rest[1]), by = rest.slice(2).join(" ");
    if (!rule || !by) { console.error("Give the rule id and the reviewer's name."); process.exit(1); }
    rule.status = "verified"; rule.approved = { by, on: new Date().toISOString().slice(0, 10), seal: seal(rule) }; save(pack); console.log(`${rule.id} approved.`);
  } else if (first === "recheck") {
    const pack = load(cc), results = await recheck(pack, { quotesIn });
    for (const r of results) { console.log(`${r.id}: ${r.state}${r.gone ? ` (${r.gone.length} quotes gone)` : ""}${r.why ? ` (${r.why})` : ""}`); if (r.state === "changed") pack.rules.find(x => x.id === r.id).status = "off"; }
    save(pack);
  } else {
    const { TOKENROUTER_BASE_URL: baseUrl, TOKENROUTER_API_KEY: apiKey, TOKENROUTER_MODEL: name, TAVILY_API_KEY } = process.env;
    if (!apiKey) { console.error("TOKENROUTER_API_KEY is empty."); process.exit(1); }
    const pack = await scout(cc, { model: createModel({ baseUrl, apiKey, model: name }), search: webSearch(TAVILY_API_KEY), log: console.log });
    const old = existsSync(file(cc, "json")) ? load(cc) : null, kept = carry(old, pack);
    if (!kept) { console.log(`\n${pack.country}: nothing found this time, probably because sites did not answer. The earlier rules were kept.`); process.exit(0); }
    save(kept);
    console.log(`\n${pack.country}: ${pack.rules.length} drafts from ${pack.report.pages.length} pages in ${pack.report.seconds} s. Read scout/packs/${cc}.md`);
  }
}
