// The country scout. Leads (the model, Wikidata, forums, web search) say where to look.
// Only an official page, saved and checked by code, can become a rule.
import { endings, officialSites, standing, site } from "./net.mjs";
import { crawl as localCrawl } from "./local.mjs";
import { checkScheme, compare, onPage, plain } from "./check.mjs";
import { toRule, selfTest, EVENTS } from "./pack.mjs";
import { plan, read, reread } from "./model.mjs";

const LIMITS = { read: 18, pages: 400, seconds: 75 };
const COUNTRY = cc => new Intl.DisplayNames("en", { type: "region" }).of(cc);
// Words the model writes are shown to people, so they may not carry a link, an address or a phone number.
const CONTACT = /https?:|www\.|\S@\S|[<>]|\+?\d[\d\s().-]{7,}\d/i;
const clean = s => typeof s === "string" && s.trim().length > 2 && s.length < 260 && !CONTACT.test(s);

// Question titles from a public forum. They only suggest what to search for.
export async function forumLeads(country, { fetcher = fetch, note } = {}) {
  const out = [], tag = country.toLowerCase().replace(/ /g, "-");
  for (const q of ["death", "accident", "insurance"]) {
    try {
      const r = await fetcher(`https://api.stackexchange.com/2.3/search/advanced?${new URLSearchParams({ site: q === "accident" ? "law" : "money", tagged: tag, q, pagesize: "5", order: "desc", sort: "votes" })}`, { signal: AbortSignal.timeout(10_000) });
      if (!r.ok) throw new Error(`answered ${r.status}`);
      for (const x of (await r.json()).items || []) out.push({ title: x.title.slice(0, 160), url: x.link });
    } catch (e) { note?.(`Forum search failed: ${e.message}`); }
  }
  return out;
}

export async function scout(cc, { model, search = null, fetcher = fetch, log = () => {}, limits = {}, now = Date.now, crawl = localCrawl, lookupSites = officialSites, forums = forumLeads }) {
  const L = { ...LIMITS, ...limits }, country = COUNTRY(cc), readOn = new Date(now()).toISOString().slice(0, 10), today = readOn;
  const report = { country, cc, started: new Date(now()).toISOString(), sites: [], refused: [], pages: [], dropped: [], notes: [], forum: [] };
  const note = x => { report.notes.push(x); log(`  note: ${x}`); };

  log(`1. Asking where to look in ${country}`);
  const [p, forum] = await Promise.all([plan(model, country), forums(country, { fetcher, note })]);
  report.forum = forum;
  const bodies = (p.bodies || []).filter(b => b?.name).slice(0, 10), lang = /^[a-z]{2,3}(-|$)/i.test(p.language || "") ? p.language.slice(0, 2).toLowerCase() : "en";
  const searches = (p.searches || []).filter(clean).slice(0, 6);

  // A government address proves itself. Every other body must be confirmed by Wikidata.
  const listed = new Set(), unproved = bodies.filter(b => standing(b.site, cc, listed) !== "government");
  const basis = new Map();
  log(`2. Confirming ${unproved.length} of ${bodies.length} bodies in Wikidata`);

  const found = await lookupSites(unproved, cc, { lang, fetcher, note });
  for (const f of found) { const h = site(new URL(f.url).hostname); listed.add(h); basis.set(h, `Wikidata ${f.id}`); }

  // Start from confirmed homepages and from addresses the model suggested, if they are official.
  const urls = new Set(), offer = (url, from) => { if (standing(url, cc, listed)) urls.add(new URL(url).href.replace(/^http:/, "https:")); else report.refused.push({ url, why: "not a confirmed official site", from }); };
  for (const f of found) offer(f.url, "Wikidata");
  for (const b of bodies) if (b.site) offer(b.site, "model");
  for (const u of (p.pages || []).slice(0, 12)) if (typeof u === "string") offer(u, "model");
  if (search) for (const s of searches) try { for (const u of await search(`${s} ${country}`)) offer(u, "web search"); } catch (e) { note(`Web search failed: ${e.message}`); }

  log(`3. Crawling and ranking on this computer, from ${urls.size} official addresses`);
  const wanted = bodies.flatMap(b => { try { return [site(new URL(b.site).hostname)]; } catch { return []; } });
  const list = x => (Array.isArray(x) ? x : []).filter(clean).slice(0, 20), words = Object.fromEntries([...Object.keys(EVENTS), "rules"].map(k => [k, list(p.words?.[k])]));
  const languages = [...new Set([lang, ...(Array.isArray(p.languages) ? p.languages : [])].filter(x => /^[a-z]{2}/i.test(x)).map(x => x.slice(0, 2).toLowerCase()))];
  // Asking the government portal about a body we could not confirm may turn up an official link to it.
  const unknown = unproved.filter(b => !standing(b.site, cc, listed)).map(b => b.name).filter(clean).slice(0, 2);
  const local = await crawl({ government: endings(cc), languages, listed: [...listed], wanted, urls: [...urls], searches: [...searches, ...unknown], menu: list(p.menu), words, seconds: L.seconds, pages: L.pages, read: L.read });
  for (const [h, from] of Object.entries(local.linked)) { listed.add(h); basis.set(h, `linked from ${from}`); }
  report.refused = [...report.refused.filter(r => !standing(r.url, cc, listed)), ...local.refused]; report.crawl = local.stats;
  log(`   ${local.stats.pages} pages from ${local.stats.sites} sites in ${local.stats.seconds} s, ${local.docs.length} worth reading`);

  log("4. Reading those pages, twice each");
  const drafts = [], leads = [], limit = 9500;
  await Promise.all(local.docs.map(async page => {
    const shown = { ...page, text: page.text.slice(0, limit) }, cut = page.cut || page.text.length > limit, entry = { url: page.url, title: page.title, kind: page.kind, dated: page.dated, hash: page.hash, cut, sent: shown.text.length, of: page.full_length, schemes: 0 };
    report.pages.push(entry);
    let got;
    try { got = await read(model, country, shown); } catch (e) { note(`Could not read ${page.url}: ${e.message}`); return; }
    const schemes = (Array.isArray(got.schemes) ? got.schemes : []).slice(0, 6);
    await Promise.all(schemes.map(async s => {
      const drop = why => report.dropped.push({ url: page.url, title: String(s?.title).slice(0, 120), why });
      if (s && !clean(s.payer)) s.payer = `the body behind ${site(new URL(page.url).hostname)}`;
      if (!s || !EVENTS[s.event] || !clean(s.title)) return drop("the title or event is not usable");
      const c = checkScheme({ ...s, conditions: (s.conditions || []).filter(x => clean(x?.ask)), amounts: (s.amounts || []).map(a => ({ ...a, for: clean(a?.for) ? a.for : "" })), deadlines: (s.deadlines || []).map(d => ({ ...d, what: clean(d?.what) ? d.what : "Claim" })) }, shown.text, page.lang || lang);
      for (const d of c.dropped) report.dropped.push({ url: page.url, title: s.title, why: d.why, what: d.what, quote: String(d.claim?.quote || "").slice(0, 300) });
      if (!c.ok) return drop(c.why);
      if ((s.conditions || []).some(x => !clean(x?.ask))) c.flags.push("A condition could not be used.");
      let second;
      try { second = await reread(model, country, shown, c.scheme); } catch { return drop("the second reading failed"); }
      if (second.closed === true) return drop("the second reader says it is closed to new claims");
      const agreed = compare(c.scheme, { ...second, amounts: (second.amounts || []).filter(a => onPage(a?.quote, shown.text)), deadlines: (second.deadlines || []).filter(d => onPage(d?.quote, shown.text)) }), flags = [...c.flags, ...agreed.flags];
      for (const x of (second.missed || []).slice(0, 5)) if (onPage(x?.quote, shown.text) && ![{ quote: c.scheme.what_quote }, ...c.scheme.conditions, ...c.scheme.papers, ...c.scheme.steps].some(k => plain(k.quote).includes(plain(x.quote)) || plain(x.quote).includes(plain(k.quote)))) flags.push(`This may also matter: "${x.quote}"`);
      if (cut) flags.push("The page is long, so only its most relevant parts were read. Check the rest for exceptions.");
      if (page.year && page.year < Number(today.slice(0, 4)) - 1) flags.push(`The page seems to be from ${page.year}. Look for a newer one.`);
      for (const a of c.scheme.amounts) { const y = Math.max(0, ...[...a.quote.matchAll(/\b20[0-4]\d\b/g)].map(m => Number(m[0]))); if (y && y < Number(today.slice(0, 4))) flags.push(`This amount is dated ${y} on the page and may have changed: "${a.quote}"`); }
      if (!c.scheme.conditions.length) flags.push("No condition could be confirmed, so it is unclear who qualifies.");
      c.scheme.amounts = c.scheme.amounts.filter((_, i) => agreed.paid[i]);
      // A page that only names a payment is a place to look, not a rule.
      if (agreed.sure.filter(Boolean).length < 2 && !c.scheme.amounts.length && !c.scheme.deadlines.length) { leads.push({ title: s.title, event: s.event, url: page.url, quote: s.what_quote }); return; }
      const { rule, facts } = toRule(c.scheme, { page, cc, flags, readOn, sure: agreed.sure, timed: agreed.timed });
      const tested = selfTest(rule, facts, today);
      if (tested.wrong.length) return drop(`failed its own tests: ${tested.wrong[0]}`);
      entry.schemes++;
      drafts.push({ rule, facts, tests: tested.count });
    }));
  }));

  // The same payment on two pages: keep the fuller draft, and say so if the amounts differ.
  const kept = new Map(), wordsOf = t => new Set(plain(t).split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 3));
  for (const d of drafts.sort((a, b) => b.rule.needs.length + b.rule.clocks.length - a.rule.needs.length - a.rule.clocks.length || a.rule.id.localeCompare(b.rule.id))) {
    const twin = [...kept.values()].find(k => { const a = wordsOf(k.rule.title), b = wordsOf(d.rule.title), same = [...a].filter(w => b.has(w)).length; return k.rule.event === d.rule.event && same && same / Math.max(a.size, b.size) >= 0.75; });
    if (!twin) { kept.set(d.rule.id, d); continue; }
    const v = r => new Set((r.amount.parts || []).map(a => a.value)), a = v(twin.rule), b = v(d.rule);
    if (a.size && b.size && [...b].some(x => !a.has(x))) twin.rule.flags.push(`Another official page gives other amounts: ${d.rule.source.url}`);
    report.dropped.push({ url: d.rule.source.url, title: d.rule.title, why: `same payment as ${twin.rule.id}` });
  }
  const final = [...kept.values()].sort((a, b) => a.rule.event.localeCompare(b.rule.event) || a.rule.title.localeCompare(b.rule.title));
  report.seconds = Math.round((now() - Date.parse(report.started)) / 1000); report.model = { ...model.used };
  return { country, cc, language: lang, made: readOn, rules: final.map(d => d.rule), facts: Object.assign({}, ...final.map(d => d.facts)), listed: [...listed], basis: Object.fromEntries(basis), leads, report };
}

// Reads each source again. A rule whose words are gone from the page is switched off.
export async function recheck(pack, { crawl = localCrawl, quotesIn }) {
  const urls = [...new Set(pack.rules.flatMap(r => r.source.parts.map(x => x.url)))];
  const { docs, refused } = await crawl({ government: endings(pack.cc), listed: pack.listed, urls, follow: false, seconds: 60 });
  const by = new Map(docs.flatMap(d => [[d.url, d], [d.asked, d]])), why = new Map(refused.map(r => [r.url, r.why]));
  return pack.rules.map(r => {
    const pages = r.source.parts.map(x => by.get(x.url)), missing = r.source.parts.find((x, i) => !pages[i]);
    if (missing) return { id: r.id, state: "unreachable", why: why.get(missing.url) || "no answer" };
    if (pages.every((x, i) => x.hash === r.source.parts[i].hash)) return { id: r.id, state: "same" };
    const text = pages.map(x => x.text).join("\n\n"), gone = quotesIn(r).filter(q => !onPage(q, text));
    return gone.length ? { id: r.id, state: "changed", gone } : { id: r.id, state: "page changed, quotes still there" };
  });
}
