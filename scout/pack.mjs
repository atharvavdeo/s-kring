// Turns checked claims into rules that our engine can run, and tests every rule before it is kept.
import { runRules } from "../engine/engine.js";
import { addDays } from "../engine/dates.js";
import { dueDate } from "../engine/logic.js";
import { hash } from "./net.mjs";
import { groupsOf } from "./check.mjs";

export const EVENTS = { death: "Has someone died?", crash: "Was there a road crash?", hospital: "Is or was someone ill, hurt or in hospital?" };
const DATES = {
  death: ["death_date", "Date of death", "What date is on the death certificate?"], accident: ["accident_date", "Date of the accident", "What date did the accident happen?"],
  injury: ["accident_date", "Date of the accident", "What date did the accident happen?"], treatment: ["treatment_date", "Date of treatment", "On what date did treatment start?"],
  discharge: ["discharge_date", "Date of discharge", "On what date did the person leave hospital?"], refusal: ["refusal_date", "Date of refusal", "What date is on the refusal letter?"],
};
const KIND = { fixed: "", upto: "up to ", from: "from ", per_month: " a month", per_week: " a week", per_day: " a day", per_year: " a year" };
export const cash = (value, currency) => { try { return new Intl.NumberFormat("en", { style: "currency", currency, currencyDisplay: "code", maximumFractionDigits: value % 1 ? 2 : 0 }).format(value).replace(/\u00a0/g, " "); } catch { return `${currency} ${value}`; } };
const amountText = a => a.kind === "percent" ? `${a.for}: ${a.value}%` : `${a.for ? `${a.for}: ` : ""}${["upto", "from"].includes(a.kind) ? KIND[a.kind] : ""}${cash(a.value, a.currency)}${a.kind.startsWith("per_") ? KIND[a.kind] : ""}`;
const span = d => d.unit === "weeks" ? { days: d.number * 7 } : d.unit === "years" ? { months: d.number * 12 } : { [d.unit]: d.number };

export function toRule(s, { page, cc, flags, readOn, sure = s.conditions.map(() => true), timed = s.deadlines.map(() => true) }) {
  const facts = { [s.event]: { type: "yesno", label: s.event, ask: EVENTS[s.event] } };
  const id = `${cc}-${hash(`${page.url}|${s.title}`).slice(0, 8)}`;
  const needs = [], doubts = [];
  for (const group of groupsOf(s.conditions)) {
    const parts = group.map(i => {
      const c = s.conditions[i], f = `${id}_${i + 1}`;
      facts[f] = { type: "yesno", label: c.ask.replace(/\?$/, ""), ask: c.ask, find: `The official page says: "${c.quote}"` };
      return { fact: f, is: c.must_be === "yes" };
    });
    const met = parts.length > 1 ? { any: parts } : parts[0], quotes = group.map(i => s.conditions[i].quote), say = `The official page says: "${quotes.join('" or "')}"`;
    if (group.every(i => sure[i])) needs.push({ if: met, no: say, quotes }); else doubts.push({ if: { not: met }, say, quotes });
  }
  const clocks = s.deadlines.filter((d, i) => DATES[d.from] && timed[i]).map(d => {
    const [f, label, ask] = DATES[d.from];
    facts[f] = { type: "date", label, ask };
    return { who: "you", say: d.what || "Claim", from: f, ...span(d), quote: d.quote };
  });
  const other = s.deadlines.filter((d, i) => !DATES[d.from] || !timed[i]).map(d => `A time limit applies: "${d.quote}"`);
  const rule = {
    id, version: 1, event: s.event, payer: s.payer, title: s.title, status: "draft", flags: [...flags, ...other],
    when: { fact: s.event, is: true }, needs, stops: [], doubts,
    amount: s.amounts.length ? { kind: "text", say: s.amounts.map(amountText).join("; "), parts: s.amounts } : { kind: "text", say: "The page gives no amount that we could confirm." },
    clocks, papers: s.papers.map(p => p.quote), steps: s.steps.map(p => p.quote),
    source: { name: page.title || s.payer, url: page.url, para: s.what_quote, site: page.kind, parts: page.parts || [{ url: page.url, hash: page.hash }], page_date: page.dated, read_on: readOn, page_hash: page.hash },
  };
  return { rule, facts };
}

export const quotesIn = r => [r.source.para, ...[...r.needs, ...r.doubts].flatMap(n => n.quotes), ...r.clocks.map(c => c.quote), ...(r.amount.parts || []).map(a => a.quote), ...r.papers, ...r.steps];
// A person's approval covers exactly this text. Any change to the rule cancels it.
export const seal = ({ status, approved, ...rule }) => hash(JSON.stringify(rule));

// Runs the rule on cases made from its own conditions. This proves the rule does what the
// draft says; it cannot prove that the draft reads the law correctly.
export function selfTest(rule, facts, today) {
  const good = { [rule.event]: true }, wrong = [];
  const partsOf = n => { const c = n.if.not || n.if; return c.any || [c]; }, flip = n => Object.fromEntries(partsOf(n).map(p => [p.fact, !p.is]));
  for (const n of [...rule.needs, ...rule.doubts]) for (const p of partsOf(n)) good[p.fact] = p.is;
  for (const c of rule.clocks) good[c.from] = addDays(today, -1);
  const run = (values, day = today) => runRules({ values, today: day, rules: [rule], facts }).results[0];
  const expect = (what, got, want) => { if (got !== want) wrong.push(`${what}: ${got}, expected ${want}`); };
  let count = 3;
  const base = run(good);
  expect("all conditions met", base.state, rule.status === "verified" ? "likely" : "possible");
  expect("nothing known", run({}).state, "need_fact");
  expect("another event", run({ [rule.event]: false }).state, "ruled_out");
  for (const n of rule.needs) {
    count += 2;
    expect("a condition not met", run({ ...good, ...flip(n) }).state, "ruled_out");
    const rest = { ...good }; for (const p of partsOf(n)) delete rest[p.fact];
    expect("a condition not answered", run(rest).state, "need_fact");
    // With alternatives, any single one must be enough.
    if (n.if.any) for (const p of n.if.any) { count++; expect("one alternative met", run({ ...good, ...flip(n), [p.fact]: p.is }).state, base.state); }
  }
  for (const n of rule.doubts) { count++; expect("a doubtful condition not met", run({ ...good, ...flip(n) }).state, "possible"); }
  for (const [i, c] of rule.clocks.entries()) {
    count += 2;
    const due = dueDate(good[c.from], c);
    expect("last day", run(good, due).clocks[i].passed, false);
    expect("day after the last day", run(good, addDays(due, 1)).clocks[i].passed, true);
  }
  return { count, wrong };
}

// The rules a visitor may be shown: nothing switched off, and no approval that no longer fits its rule.
export const usable = pack => pack.rules.filter(r => r.status !== "off").map(r => r.status === "verified" && r.approved?.seal !== seal(r) ? { ...r, status: "draft" } : r);
