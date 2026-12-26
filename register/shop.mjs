// npm run shop           what a person needs when choosing a new policy, with prices where the insurer publishes them
// npm run shop -- --all  ask about every policy again
// The facts come from our own copy of the register. The prices come from the premium charts in insurers' own brochures.
// A chart is used only when code can read it without guessing: one adult, one year, one row for each age, one column for each amount.
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { load } from "./update.mjs";
import { createSource, CREDIT } from "./source.mjs";
import { backed } from "./trust.mjs";

const SOLD = ["health", "health-indemnity", "health-senior", "health-topup", "critical-illness", "disease-specific", "personal-accident", "term-life", "motor-car", "motor-two-wheeler", "travel", "home", "hospital-cash"];
const TABLES = JSON.parse(readFileSync(new URL("./data/tables.json", import.meta.url))).tables;
const PRICED = ["health", "health-indemnity", "health-senior"];
// Not something one person can buy alone.
const NOT_ALONE = /\b(?:group|riders?|add[- ]?ons?|waiver|booster|surroga\w*|oocyte|endorsement|micro|optional cover|opd care|employer|gramin)\b/i;

// ---- reading a chart
const num = s => Number(String(s).replace(/[,\s]/g, ""));
// "7.5 Lakh", "10L", "1Cr", "Rs.4 lakhs", "5,00,000"
export function sumOf(cell) {
  const m = String(cell).trim().match(/^(?:rs\.?|₹|inr)?\s*(\d[\d,]*(?:\.\d+)?)\s*(lakhs?|lacs?|l|crores?|cr)?\.?(?:\/-)?$/i); if (!m) return null;
  const n = Math.round(num(m[1]) * (!m[2] ? 1 : /^l/i.test(m[2]) ? 1e5 : 1e7)); return n >= 50_000 && n <= 1e9 && n % 25_000 === 0 ? n : null;
}
export function ageOf(cell) {
  const t = String(cell).toLowerCase().replace(/[[\]*]/g, "").replace(/[–—]|\bto\b/g, "-").replace(/\s+/g, " ").trim(), y = "(?:\\s*(?:years?|yrs?|y))?"; let m;
  if (m = t.match(new RegExp(`^(\\d{1,3})\\s*(days?|d|months?|mths?|m)?${y}\\s*-\\s*(\\d{1,3})${y}$`))) return +m[3] <= 120 && (m[2] || +m[1] <= +m[3]) ? { from: m[2] ? 0 : +m[1], to: +m[3] } : null;
  if (m = t.match(new RegExp(`^(?:up ?to|<=?|below|under)\\s*(\\d{1,3})${y}$`))) return { from: 0, to: +m[1] - (/^(?:<(?!=)|below|under)/.test(t) ? 1 : 0) };
  if (m = t.match(new RegExp(`^(?:above|over|>=?)\\s*(\\d{1,3})${y}$`))) return { from: +m[1] + (/^>=/.test(t) ? 0 : 1), to: 120 };
  if (m = t.match(new RegExp(`^(\\d{1,3})${y}\\s*(?:\\+|(?:&|and|or) (?:above|over|more)|onwards)${y}$`))) return { from: +m[1], to: 120 };
  return (m = t.match(new RegExp(`^(\\d{1,3})${y}$`))) && +m[1] <= 120 ? { from: +m[1], to: +m[1] } : null;
}
const ONE = /^(?:1a|1 ?adult|individual|self|per person)$/i, MANY = /^(?:up ?to )?\d ?a(?: ?\+ ?\d ?[cp])?(?: ?\+ ?\d ?c)?$|^\d adults?.*|floater/i;
const LABEL = /^(?:|.*\b(?:age|ages|band|sum insured|si|plan type|family size|category|members?)\b.*)$/i;
// Words near a table that mean it is not the plain price for one adult for one year.
const OTHER = /optional|cancer|add-?on|rider|out-?patient|\bopd\b|maternity|deductible|threshold|hospital cash|illustration|after discount|discounted|secondary|additional|2nd adult|floater|eldest|senior most|loading|\b[23] ?-?years?\b.{0,30}(?:chart|premium|term|policy)|(?:chart|premium|term).{0,30}\b[23] ?-?years?\b|female|waiver|with(?:out)? .{0,8}co-?pay|parent|each child|half|quarter|month/i;
const HARMLESS = /does not include (?:any )?optional covers?|without any co-?pay(?:ment)?/gi;

export function readCharts(text, heading = "") {
  const out = []; let near = [String(heading || "")], zone = null, plan = null, table = null, member = null;
  // A heading speaks for every table under it.
  if (/optional|cancer|rider|discounted|after discount|\b[23] ?-?years?\b/i.test(near[0])) return out;
  let amount = null, labels = ""; const place = said => { const s = said.replace(/\s\+(?=\s*(?:gross|plan))/gi, " plus"); const z = [...s.matchAll(/\b(zone|tier)\s*[-:]?\s*([a-d]|\d[ab]?)\b/gi)].at(-1); if (z) zone = `${z[1][0].toUpperCase()}${z[1].slice(1).toLowerCase()} ${z[2].toUpperCase()}`; const p = s.match(/\b(silver|gold|platinum|diamond|basic|standard|essential|classic|exclusive|premier|signature|elite|value|supreme|advantage|protect|accumulate|optima (?:lite|select|super secure|secure global plus|secure global|secure plus|secure)|plan [a-e1-6])\b(?: gross premium|[^|]{0,12}\bplan\b|$)/i); if (p) plan = p[1].replace(/^\w/, c => c.toUpperCase()); };
  const close = () => { if (table?.bands.length) out.push(table); table = null; }, plain = () => (/premium|zone|tier|chart|adult|\d ?a\b|individual/i.test(near.at(-1) || "") && near.at(-1).length > 40 ? near.slice(-1) : near.slice(-3)).map(s => s.replace(HARMLESS, "").replace(/^.*\(add-?on\)\s*-\s*/i, "").replace(/\b(\d) ([AC])\b/g, "$1$2").slice(-170)).join(" / ");
  place(near[0]);
  for (const line of String(text || "").split("\n")) {
    const cells = line.split("|").map(c => c.trim()); if (!line.trim()) continue;
    if (cells.length > 1 && /\b(?:family size|plan type|category)\b/i.test(line) && cells.every(c => sumOf(c) === null)) labels = line;
    const sums = cells.map(sumOf), first = sums.findIndex(x => x !== null), tail = first < 0 ? [] : sums.slice(first);
    // Some charts have one table for each amount, and a column for each size of family. Only the column for one adult is used.
    const one = line.match(/sum insured\D{0,12}([\d,]{6,})(?:\/-)?\s*$/i); if (one && cells.length <= 2) amount = sumOf(one[1]);
    const sizes = cells.filter((c, i) => i || !/age|family/i.test(c)); if (sizes.length > 2 && sizes.filter(c => ONE.test(c)).length === 1 && sizes.every(c => ONE.test(c) || MANY.test(c) || /additional child/i.test(c))) {
      const titled = plain(); close(); member = "one"; if (amount) table = { zone, plan, sums: [amount], bands: [], rows: 0, column: sizes.findIndex(c => ONE.test(c)), width: sizes.length, skip: OTHER.test(titled.replace(/family size/i, "")), title: titled }; amount = null; near = []; continue;
    }
    // The row of amounts. It must go up, and only words such as "Age" may stand before it.
    if (tail.length >= 2 && tail.every((x, i) => x !== null && (!i || x > tail[i - 1])) && cells.slice(0, first).every(c => LABEL.test(c)) && !cells.slice(0, first).some(c => ageOf(c))) {
      const titled = `${plain()} / ${labels} ${cells.slice(0, first).join(" ")}`, again = table && !table.rows; close();
      member = /\b(?:1a|1 ?adult|individual|per person)\b(?! ?\+)/i.test(titled) ? "one" : /family size|\b[2-9] ?a\b|\b1a ?\+|category|members?\b/i.test(titled) ? null : "one";
      table = again || OTHER.test(titled) ? { bands: [], rows: again ? 0 : 1, skip: true, sums: tail } : { zone, plan, sums: tail, bands: [], rows: 0, title: titled }; near = []; labels = ""; continue;
    }
    if (table?.width && cells.length === table.width + 1 && ageOf(cells[0])) { const c = cells[table.column + 1]; table.rows++; if (!table.skip && /^\d[\d,]{2,}$/.test(c)) table.bands.push({ ...ageOf(cells[0]), pay: [num(c)] }); continue; }
    if (table && !table.width && cells.length > table.sums.length) {
      const pay = cells.slice(-table.sums.length).map(c => /^\d[\d,]{2,}$/.test(c) ? num(c) : /^(?:na|n\.a\.?|-)$/i.test(c) ? null : NaN), lead = cells.slice(0, -table.sums.length), age = ageOf(lead.at(-1));
      if (age && pay.every(x => !Number.isNaN(x)) && lead.length <= 2) {
        table.rows++;
        if (/parent|child/i.test(lead[0])) table.skip = true; if (lead.length === 2 && lead[0]) member = ONE.test(lead[0]) ? "one" : MANY.test(lead[0]) ? "many" : null;
        if (member === "one" && !table.skip) table.bands.push({ ...age, pay });
        continue;
      }
    }
    if (cells.length > 1 && table?.bands.length && cells.length >= table.sums.length) close();
    if (cells.length > 1 && cells.every(c => /^(?:|.*\b(?:age|sum insured|t&c|zone|tier)\b.*)$/i.test(c))) { near.push(line); place(line); continue; }
    if (cells.length > 2 && cells.length < 6 && /\b(?:zone|tier|premium chart)\b/i.test(line) && !cells.some(c => /^[\d,]{4,}$/.test(c))) { if (table?.bands.length) close(); near.push(line); place(line); continue; }
    // A line on its own, such as "2A" or "Zone B", names the next table.
    if (cells.length <= 2) { if (table?.bands.length && /\b(?:zone|tier|plan|premium|chart|adult|\d ?a)\b/i.test(line)) close(); near.push(line); place(line); }
  }
  close(); out.push(...across(text, { zone, plan: null }));
  return out.filter(t => !t.skip && sound(t)).map(({ skip, rows, column, width, ...t }) => t);
}
// Some insurers print ages across the top and amounts down the side, sometimes two zones side by side. Half-yearly
// tables often follow the yearly one, so a table is used only when its own title says that it is per person or for a year.
const YEARLY = /annual|yearly|per annum|per (?:insured|member|person)/i, NOT_ONE = /primary|highest|includ\w* (?:of )?gst|with gst/i;
function across(text, before) {
  const lines = String(text || "").split("\n").map(l => l.split("|").map(c => c.trim())).filter(c => c.some(Boolean)), out = [];
  for (const [i, head] of lines.entries()) {
    const mid = head[0] ? head.indexOf(head[0], 1) : -1, sides = mid > 0 && head.length === mid * 2 ? [[0, mid], [mid, head.length]] : [[0, head.length]];
    for (const [n, [from, to]] of sides.entries()) {
      const cells = head.slice(from, to), ages = (ageOf(cells[0]) ? cells : cells.slice(1)).map(ageOf); if (ages.length < 5 || !ages.every((a, k) => a && (!k || a.from === ages[k - 1].to + 1))) continue;
      const above = []; for (let k = i - 1; k >= 0 && above.length < 3 && !lines[k].some(c => /^\d[\d,]{3,}$/.test(c)); k--) above.unshift(sides.length > 1 && lines[k].length === 2 ? lines[k][n] : lines[k].join(" | "));
      const title = above.map(l => l.slice(-170)).join(" / "); if (!YEARLY.test(title) || OTHER.test(title.replace(HARMLESS, "")) || NOT_ONE.test(title)) continue;
      const rows = []; for (let k = i + 1; k < lines.length; k++) { const r = lines[k].length === head.length ? lines[k].slice(from, to) : lines[k].length === ages.length + 1 && sides.length < 2 ? lines[k] : null, sum = r && sumOf(r[0]), pay = r?.slice(-ages.length); if (!sum || r.length !== ages.length + 1 || !pay.every(c => /^\d[\d,]{2,}$/.test(c)) || (rows.length && sum <= rows.at(-1).sum)) break; rows.push({ sum, pay: pay.map(num) }); }
      if (rows.length < 3) continue; const z = above.join(" ").match(/\b(zone|tier)\s*[-:]?\s*([a-d]|\d)\b/i), plan = title.match(/\b(basic|silver|gold|platinum|standard|premier)\s+plan\b/i);
      out.push({ zone: z ? `${z[1][0].toUpperCase()}${z[1].slice(1).toLowerCase()} ${z[2].toUpperCase()}` : before.zone, plan: plan ? plan[1][0].toUpperCase() + plan[1].slice(1).toLowerCase() : null, sums: rows.map(r => r.sum), bands: ages.map((a, k) => ({ ...a, pay: rows.map(r => r.pay[k]) })), title });
    }
  }
  return out;
}
// A chart that was read wrongly rarely looks like a price list. Ages follow on, and more cover never costs less.
export function sound({ bands, sums }) {
  if (bands.length < 3 || bands.at(-1).to < 50) return false;
  for (const [i, b] of bands.entries()) {
    if (i && b.from !== bands[i - 1].to + 1) return false; const p = b.pay.filter(x => x !== null); if (b.pay.length !== sums.length || !p.length) return false;
    if (p.some((x, j) => x < 500 || x > 3e6 || (j && x < p[j - 1]))) return false;
  }
  // Some insurers price people of 60 and over in a separate table, so the price may step down once there.
  const adult = bands.filter(b => b.from >= 18), firstPay = b => b.pay.find(x => x !== null);
  return adult.length > 1 && adult.every((b, i) => !i || firstPay(b) >= firstPay(adult[i - 1]) * (b.from === 60 || b.from === 61 ? 0.7 : 0.9)) && firstPay(adult.at(-1)) > firstPay(adult[0]) * 1.2;
}
// Two charts for the same place and plan that do not agree cannot both be the price, so neither is used.
export function settle(charts) {
  const by = new Map(), key = c => `${c.zone}|${c.plan}`; for (const c of charts) by.set(key(c), [...(by.get(key(c)) || []), c]);
  return [...by.values()].flatMap(list => {
    const same = list.filter((c, i) => list.findIndex(d => JSON.stringify([d.sums, d.bands]) === JSON.stringify([c.sums, c.bands])) === i);
    return same.length === 1 || same.every((c, i) => same.every((d, j) => i === j || !c.sums.some(s => d.sums.includes(s)))) ? joined(same) : [];
  });
}
// Tables for different amounts, with the same ages, are one chart.
function joined(list) {
  const ages = c => c.bands.map(b => `${b.from}-${b.to}`).join(); if (list.length < 2 || !list.every(c => ages(c) === ages(list[0]))) return list;
  const by = [...list].sort((a, b) => a.sums[0] - b.sums[0]), one = { ...by[0], sums: by.flatMap(c => c.sums), bands: by[0].bands.map((b, i) => ({ ...b, pay: by.flatMap(c => c.bands[i].pay) })) }; return sound(one) ? [one] : [];
}

// ---- one row for each policy
// "18 to 65 years", "91 days onwards; no maximum entry age". Unclear words give nothing.
export function entryAge(say) {
  const t = String(say || "").toLowerCase(), years = [...t.matchAll(/(\d{1,3})\s*(?:-|–|to|years?|yrs?)/g)].map(m => +m[1]).filter(n => n <= 100), none = /no (?:maximum|upper|max|limit)|unlimited|lifelong|life ?time|no (?:entry )?age (?:limit|bar)|without (?:any )?(?:maximum|upper)/.test(t);
  const small = /\b\d{1,3}\s*(?:days?|months?)/.test(t), up = [...t.matchAll(/(\d{1,3})\s*(?:years?|yrs?)/g)].map(m => +m[1]).filter(n => n <= 100); if (!none && !up.length) return null;
  const from = small ? 0 : Math.min(...years, ...up), to = none ? 120 : Math.max(...up); return Number.isFinite(from) && to >= 18 && from < to ? { from, to } : null;
}
const short = (f, most = 170) => f && backed(f) && f.say.length <= most && !/^(?:not applicable|na\b|n\/a|none)\W*$/i.test(f.say) ? { say: f.say, ...(f.clause && { clause: f.clause }) } : null;
// What matters differs by kind: for a car it is the extras and the repair, for a trip it is the cover abroad.
const TERMS = { motor: f => ({ covers: short(f.cover_types), addons: short(f.addons, 420), cashless: short(f.cashless_garages), excess: short(f.compulsory_deductible) || short(f.deductible), wear: short(f.depreciation), pays: short(f.claim_settlement_time) }), travel: f => ({ covers: short(f.medical_cover), trip: short(f.max_trip_days), ped: short(f.ped_cover), pays: short(f.claim_settlement_time) }), accident: f => ({ covers: short(f.accidental_death), jobs: short(f.occupation_classes), pays: short(f.claim_settlement_time) }), life: f => ({ covers: short(f.sum_assured), years: short(f.policy_term), returns: short(f.maturity_benefit) }) };
const termsOf = p => (TERMS[/^motor/.test(p.category) ? "motor" : { travel: "travel", "personal-accident": "accident", "term-life": "life" }[p.category]] || (() => ({})))(p.facts || {});
export function row(p, charts) {
  const f = p.facts || {}, entry = f.eligibility_entry_age && backed(f.eligibility_entry_age) ? entryAge(f.eligibility_entry_age.say) : null, facts = { ped: short(f.ped_waiting), initial: short(f.initial_waiting), copay: short(f.copay), room: short(f.room_rent), ...termsOf(p) };
  return { uin: p.uin, name: p.name, insurer: p.insurer, category: p.category, read: p.read, ...(entry && { entry }), ...Object.fromEntries(Object.entries(facts).filter(([, v]) => v)), ...(charts?.length ? { charts } : TABLES[p.uin] && { table: TABLES[p.uin] }) };
}
// Some insurers print a policy's price list in the brochure of its rider. The table's own title then says which policy it is.
const flat = s => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
export function owner(chart, printedIn, policies) {
  if (!NOT_ALONE.test(printedIn.name)) return printedIn.uin;
  const said = ` ${flat(chart.title)} `, hits = policies.filter(p => p.insurer === printedIn.insurer && flat(p.name).length > 9 && said.includes(` ${flat(p.name)} `)).sort((a, b) => b.name.length - a.name.length); return hits[0]?.uin || null;
}
// "Package Policy with Add-ons" is a whole policy. "Package Policy Addon" is only the extras.
export const forSale = policies => Object.values(policies).filter(p => !p.gone && SOLD.includes(p.category) && !NOT_ALONE.test(/^motor/.test(p.category) ? p.name.replace(/\bwith add[- ]?ons?\b/i, "") : p.name));

// ---- asking for the charts
const LOOKS = c => c?.text && (c.text.match(/^\s*(?:[^|\n]{0,24}\|\s*)?[^|\n]{0,18}\d[^|\n]{0,14}\|(?:\s*[\d,]{4,}\s*\|?){2,}\s*$/gm) || []).length >= 3;
const TELLS = /chart|gross|annual|rate|per person|premium \(/i, NOT_IT = /table \(rate|as per (?:the )?(?:latest )?rate/i;
export async function chartsOf(uin, source, today) {
  const hits = ((await source.charts(uin))?.results || []).filter(h => { const said = `${h.heading || ""} ${h.snippet || ""}`.replace(/\*/g, ""); return h.clause_id && !/wording/i.test(h.document || "") && TELLS.test(said) && !NOT_IT.test(said); }).slice(0, 5), seen = new Map(), get = async id => { if (!seen.has(id)) seen.set(id, await source.clause(id)); return seen.get(id); };
  // A chart often runs over several pages, one for each zone. The pages next to it are read until they stop being a chart.
  for (const h of hits) {
    if (seen.has(h.clause_id)) continue; const c = await get(h.clause_id); if (!LOOKS(c) && !(c?.text?.length < 700)) continue;
    for (const step of [1, -1]) for (let id = h.clause_id + step, far = 0; far < 14 && !seen.has(id); id += step, far++) { const next = await get(id); if (next?.product?.uin !== uin || !LOOKS(next)) break; }
  }
  return fromClauses([...seen.values()].filter(c => c?.product?.uin === uin), today);
}
export const fromClauses = (clauses, today) => settle(clauses.filter(c => !/wording/i.test(c.document || "")).sort((a, b) => a.clause_id - b.clause_id).flatMap(c => readCharts(c.text, c.heading).map(t => ({ ...t, page: c.pages?.[0] ?? null, source: /^https:\/\//.test(c.source_url || "") ? c.source_url : c.url, seen: today }))));

export async function collect({ policies, source, before = { charts: {}, asked: {} }, today, all = false, daily = 60, log = () => {} }) {
  const had = { ...before.charts }, asked = { ...before.asked }, sale = forSale(policies), ask = Object.values(policies).filter(p => !p.gone && PRICED.includes(p.category)).sort((a, b) => (asked[a.uin] || "").localeCompare(asked[b.uin] || "")), failed = [];
  const queue = all ? [...ask] : [...ask.filter(p => !asked[p.uin]), ...ask.filter(p => asked[p.uin]).slice(0, daily)], total = queue.length; let n = 0;
  await Promise.all(Array.from({ length: 8 }, async () => { while (queue.length) { const p = queue.shift(); try { const got = await chartsOf(p.uin, source, today); if (got.length) had[p.uin] = got; else delete had[p.uin]; asked[p.uin] = today; } catch (e) { failed.push(`${p.uin}: ${e.message}`); } if (++n % 50 === 0) log(`${n} of ${total}`); } }));
  return { ...shelf({ policies, charts: had, asked, today }), failed };
}
// What is kept (every chart, under the brochure it came from) and what the page gets (one row for each policy).
export function shelf({ policies, charts, asked, today }) {
  const sale = forSale(policies), mine = {}; for (const [uin, list] of Object.entries(charts)) if (policies[uin] && !policies[uin].gone) for (const c of list) { const to = owner(c, policies[uin], sale); if (!to) continue; const own = c.plan && flat(policies[to].name).includes(flat(c.plan)); (mine[to] ??= []).push(own ? { ...c, plan: null } : c); }
  const rows = sale.map(p => row(p, PRICED.includes(p.category) ? settle(mine[p.uin] || []).map(({ title, ...c }) => c) : null)).sort((a, b) => a.uin.localeCompare(b.uin));
  return { kept: { credit: CREDIT, updated: today, asked, charts }, page: { credit: CREDIT, updated: today, policies: rows } };
}
const priced = d => d.policies.filter(p => p.charts).length, put = (name, x) => { const to = new URL(`./data/${name}`, import.meta.url), next = new URL(`./data/${name}.new`, import.meta.url); writeFileSync(next, JSON.stringify(x)); renameSync(next, to); };
if (process.argv[1]?.endsWith("register/shop.mjs")) {
  const today = new Date().toISOString().slice(0, 10), at = name => new URL(`./data/${name}`, import.meta.url), old = name => existsSync(at(name)) ? JSON.parse(readFileSync(at(name))) : undefined, before = old("shop.json");
  const { page, kept, failed } = await collect({ policies: load().policies, source: createSource(), before: old("charts.json"), today, all: process.argv.includes("--all"), log: console.log });
  // Losing many prices at once means that something went wrong, not that insurers withdrew them.
  if (before && priced(before) > 10 && priced(page) < priced(before) * 0.7) throw new Error(`Only ${priced(page)} policies have a price now, and ${priced(before)} had one. Nothing was changed.`);
  put("charts.json", kept); put("shop.json", page); console.log(`${page.policies.length} policies that one person or family can buy, ${priced(page)} with a published price, ${failed.length} not read.`); if (failed.length) console.log(failed.slice(0, 5).join("\n"));
}
