// Finds each insurer's own hospital list. We link to it and never copy or rank hospitals:
// no open, official list covers every insurer, and an old copy could send someone to the wrong desk.
import { readFileSync, writeFileSync } from "node:fs";

const AGENT = "rules-scout/0.1";
const NO_HEALTH = new Set(["aic", "ecgc"]);   // crop and export-credit insurers
const text = html => html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&nbsp;|&#160;/g, " ").replace(/\s+/g, " ").trim();

// The rules in robots.txt that apply to us: our own block if there is one, otherwise the general one. The longest match wins.
export function allowed(robots, path, agent = AGENT) {
  const groups = []; let g = null, open = false;
  for (const line of (robots || "").split(/\r?\n/)) {
    const m = line.replace(/#.*/, "").match(/^\s*([a-z-]+)\s*:\s*(.*?)\s*$/i); if (!m) continue;
    const key = m[1].toLowerCase(), value = m[2];
    if (key === "user-agent") { if (!open) groups.push(g = { agents: [], rules: [] }); g.agents.push(value.toLowerCase()); open = true; continue; }
    open = false;
    if (g && value && (key === "allow" || key === "disallow")) g.rules.push({ ok: key === "allow", value });
  }
  const name = agent.split("/")[0].toLowerCase(), own = groups.filter(x => x.agents.includes(name)), use = own.length ? own : groups.filter(x => x.agents.includes("*"));
  const hits = use.flatMap(x => x.rules).filter(r => new RegExp(`^${r.value.replace(/[.+?^{}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\?\$$/, "$")}`).test(path));
  return hits.sort((a, b) => b.value.length - a.value.length || b.ok - a.ok)[0]?.ok ?? true;
}

const base = host => { const p = host.replace(/^www\./, "").split("."); return p.slice(/^(co|org|gov|nic|net)$/.test(p.at(-2)) ? -3 : -2).join("."); };
const STRONG = /(network|cashless|empanelled)[\s_-]*hospital|hospital[\s_-]*(network|locator|list|search|finder)|(find|locate|search)[\s_-]*(a[\s_-]*)?(network[\s_-]*)?hospital/i;
const WEAK = /provider[\s_-]*network|cashless[\s_-]*(network|locator)|network[\s_-]*(locator|provider)|hospitals?\b/i;
const NOT = /blacklist|excluded|delisted|de-?empan|suspend|garage|blog|article|news|daily|hospital[\s_-]*cash\b|career|hospitali[sz]ation|declaration/i;

// The best link on a page to that insurer's own hospital list, or null.
export function hospitalLink(html, page) {
  const at = new URL(page), found = [];
  for (const m of html.matchAll(/<a\b[^>]*?href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    let url; try { url = new URL(m[1].replace(/&amp;/g, "&"), at); } catch { continue; }
    if (!/^https?:$/.test(url.protocol) || base(url.hostname) !== base(at.hostname)) continue;   // the insurer's own site only
    url.protocol = "https:"; url.hash = "";
    const words = text(m[2]).slice(0, 120), all = `${words} ${decodeURIComponent(url.pathname.replace(/%(?![0-9a-f]{2})/gi, ""))}`;
    if (NOT.test(all) || !/hospital|ppn/i.test(url.pathname)) continue;   // a contact or sales page is not a list
    const score = (STRONG.test(words) ? 4 : 0) + (STRONG.test(url.pathname) ? 3 : 0) + (WEAK.test(all) ? 1 : 0);
    if (score) found.push({ url: url.href, words, score });
  }
  return found.sort((a, b) => b.score - a.score || a.url.length - b.url.length)[0] || null;
}

async function get(url, seconds = 15) {
  const r = await fetch(url, { headers: { "User-Agent": AGENT, Accept: "text/html,*/*;q=0.5" }, signal: AbortSignal.timeout(seconds * 1000) });
  return { status: r.status, url: r.url, body: r.ok ? (await r.text()).slice(0, 4_000_000) : "" };
}

export async function findList(insurer, { load = get } = {}) {
  const plain = { name: insurer.short || insurer.name, full: insurer.name, website: insurer.website || null, list: null };
  if (!insurer.website) return { ...plain, why: "no website on record" };
  try {
    const home = new URL(insurer.website), robots = await load(new URL("/robots.txt", home).href).catch(() => null), rules = robots?.status === 200 && !/<html/i.test(robots.body) ? robots.body : "";
    if (!allowed(rules, home.pathname)) return { ...plain, why: "the site asks programs not to read it" };
    const page = await load(home.href);
    if (!page.body) return { ...plain, why: `the site answered ${page.status}` };
    const link = hospitalLink(page.body, page.url);
    if (!link) return { ...plain, why: "no hospital list linked from the home page" };
    const path = new URL(link.url);
    if (!allowed(rules, path.pathname + path.search)) return { ...plain, why: "the list asks programs not to read it" };
    const check = await load(link.url);
    return check.status === 200 ? { ...plain, list: link.url, words: link.words } : { ...plain, why: `the link answered ${check.status}` };
  } catch (e) { return { ...plain, why: e.name === "TimeoutError" ? "the site was too slow" : "the site did not answer" }; }
}

// A site that is down today keeps yesterday's link. A site that dropped the link or now says no loses it.
export const keepOld = (now, old) => !now.list && old?.list && /too slow|did not answer|answered 5\d\d/.test(now.why || "") ? { ...old, why: now.why } : now;

if (process.argv[1]?.endsWith("register/hospitals.mjs")) {
  const dir = new URL("./data/", import.meta.url), today = new Date().toISOString().slice(0, 10);
  const todo = Object.values(JSON.parse(readFileSync(new URL("insurers.json", dir))).insurers).filter(i => i.kind !== "life" && !NO_HEALTH.has(i.slug)), out = {};
  let before = {}; try { before = JSON.parse(readFileSync(new URL("hospitals.json", dir), "utf8")).insurers; } catch { /* first run */ }
  await Promise.all(Array.from({ length: 8 }, async () => { for (let i; (i = todo.shift());) out[i.slug] = keepOld(await findList(i), before[i.slug]); }));
  const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(new URL("hospitals.json", dir), JSON.stringify({ checked: today, insurers: sorted }, null, 1));
  const ok = Object.values(sorted).filter(x => x.list);
  console.log(`${ok.length} of ${Object.keys(sorted).length} insurers have a hospital list we can link to.`);
  for (const [k, x] of Object.entries(sorted)) console.log(`${x.list ? "+" : "-"} ${k}: ${x.list ? `${x.words} | ${x.list}` : x.why}`);
}
