// The only place where money is worked out.
import { addDays, daysBetween } from "./dates.js";
import { rupees } from "./parse.js";
import { allowance, dueDate, test } from "./logic.js";

const SIGN = { USD: "$", CAD: "CA$" };
export const cash = (n, currency = "INR") => currency === "INR" ? rupees(n) : `${SIGN[currency]}${n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
const one = (value, say = "", currency) => ({ min: value, max: value, text: say ? `${say}: ${cash(value, currency)}.` : cash(value, currency) });
const said = (row, currency) => row.say.replaceAll("{amount}", cash(row.value, currency));
const CEILING_CHANGE = "2026-09-17"; // S.O. 5109(E): ₹15,000 before, ₹25,000 from this day

// EDLI Scheme 2026, paragraph 21. Returns null when a needed fact is missing.
export function edli2026(v) {
  if (v.pf_balance === undefined) return null;
  const b = v.pf_balance;
  // 21(1), 21(2): average balance, or ₹50,000 plus 40% of the excess, from ₹50,000 to ₹1 lakh. 21(5) adds 20%.
  const small = Math.min(100000, Math.max(50000, b <= 50000 ? b : 50000 + 0.4 * (b - 50000)));
  if (v.pf_12_months === false) return { min: small * 1.2, max: small * 1.2 };
  if (v.pf_12_months !== true || v.pf_wage === undefined) return null;
  // 21(4): 35 times the capped average wage plus half the average balance (up to ₹1.75 lakh), from ₹2.5 to ₹7 lakh.
  const at = ceiling => Math.max(small, Math.min(700000, Math.max(250000, 35 * Math.min(v.pf_wage, ceiling) + Math.min(175000, b / 2))));
  // The 12 months before a death soon after the change use both ceilings. The text does not
  // say how to average them, so both ends are shown instead of one guess.
  const low = v.death_date >= "2027-10-01" ? 25000 : 15000, high = v.death_date >= CEILING_CHANGE ? 25000 : 15000;
  return { min: Math.round(at(low)), max: Math.round(at(high)) };
}
// Code on Social Security, section 53(2) and Explanation 3: 15 days' wages at a 26-day month for each year.
// For someone who died, part years count in proportion. Whether that is by the day or the month is not said, so this is a floor to the rupee.
export const GRATUITY_LIMIT = 2000000;
export const gratuity = v => Math.floor(v.last_wage / 26 * 15 * v.job_time / 12);

// Section 76(1)(a): half the monthly wage times the Sixth Schedule factor for the completed age.
export const FACTORS = [228.54, 227.49, 226.38, 225.22, 224, 222.71, 221.37, 219.95, 218.47, 216.91, 215.28, 213.57, 211.79, 209.92, 207.98, 205.95, 203.85, 201.66, 199.4, 197.06, 194.64, 192.14, 189.56, 186.9, 184.17, 181.37, 178.49, 175.54, 172.52, 169.44, 166.29, 163.07, 159.8, 156.47, 153.09, 149.67, 146.2, 142.68, 139.13, 135.56, 131.95, 128.33, 124.7, 121.05, 117.41, 113.77, 110.14, 106.52, 102.93, 99.37];
export const factorFor = age => FACTORS[Math.min(65, Math.max(16, age)) - 16];
const OLD_WAGE_LIMIT = 15000; // the older law's limit; no new one was found, so both ends are shown

const EDLI_FACTS = v => v.pf_12_months === false ? ["pf_balance"] : ["pf_12_months", "pf_wage", "pf_balance"];

export function workOut(rule, v, today) {
  const a = rule.amount;
  if (rule.status === "unverified" || a.kind === "blocked") {
    return { amount: null, blocked: "We have not read an official source for this amount, so we do not show one.", ask: [] };
  }
  switch (a.kind) {
    case "text": return { amount: { text: a.say }, ask: [] };
    case "fixed": return { amount: one(a.value, a.say, a.currency), ask: [] };
    case "upto": return { amount: { min: 0, max: a.value, text: `Up to ${a.say ? said(a, a.currency) : cash(a.value, a.currency)}` }, ask: [] };
    // A rate that depends on a date and on one yes-or-no test. The newest rate that had started is used.
    case "dated": {
      const which = test(a.when, v, today), missing = [...(v[a.fact] ? [] : [a.fact]), ...which.missing];
      if (missing.length) return { amount: null, ask: missing };
      const row = a[which.value ? "yes" : "no"].filter(r => r.from <= v[a.fact]).at(-1);
      return row ? { amount: { min: row.value, max: row.value, text: said(row, a.currency) }, ask: [] } : { amount: { text: "The rate for that date is not in our list. Ask them." }, ask: [] };
    }
    case "by_age": {
      if (v[a.fact] === undefined) return { amount: null, ask: [a.fact] };
      const row = v[a.fact] < a.at ? a.below : a.above;
      return { amount: { min: 0, max: row.value, text: said(row, a.currency) }, ask: [] };
    }
    case "by_choice_text": return a.values[v[a.fact]] ? { amount: { text: a.values[v[a.fact]] }, ask: [] } : { amount: null, ask: [a.fact] };
    case "fact": return v[a.fact] === undefined ? { amount: null, ask: [a.fact] } : { amount: one(v[a.fact], a.say), ask: [] };
    case "by_choice": return a.values[v[a.fact]] ? { amount: one(a.values[v[a.fact]]), ask: [] } : { amount: null, ask: [a.fact] };
    case "per_day": {
      if (!v[a.from]) return { amount: null, ask: [a.from] };
      const time = allowance(a, v); if (!time) return { amount: null, ask: [a.days.by] };
      const last = dueDate(v[a.from], time), end = (a.end && v[a.end]) || today;
      const late = Math.max(0, daysBetween(last, end)), paid = a.paid && v[a.paid] || 0, rest = Math.max(0, late * a.rate - paid);
      const sum = `${rupees(late * a.rate)} so far: ${late} ${late === 1 ? "day" : "days"} late at ${rupees(a.rate)} a day.`;
      return { amount: { ...one(rest), text: !paid ? sum : rest ? `${rupees(rest)} still due. ${late} days late at ${rupees(a.rate)} a day is ${rupees(late * a.rate)}, and ${rupees(paid)} was paid.` : `Nothing more so far. ${late} days late at ${rupees(a.rate)} a day is ${rupees(late * a.rate)}, and ${rupees(paid)} was paid.` }, ask: a.paid && v[a.paid] === undefined ? [a.paid] : [], late_from: addDays(last, 1) };
    }
    // A share of a loss, up to a top figure.
    case "share": {
      if (v[a.fact] === undefined) return { amount: null, ask: [a.fact] };
      const back = v[a.less] || 0, n = Math.min(a.max, Math.floor(Math.max(0, v[a.fact] - back) * a.share));
      return { amount: { ...one(n), text: `${rupees(n)}: ${Math.round(a.share * 100)}% of the money still lost, and never more than ${rupees(a.max)}.` }, ask: v[a.less] === undefined ? [a.less] : [] };
    }
    case "less_cap": {
      const ask = [a.fact, a.by].filter(f => v[f] === undefined); if (ask.length) return { amount: null, ask };
      const cap = a.caps[v[a.by]], n = Math.max(0, v[a.fact] - cap);
      return { amount: { ...one(n), text: `${rupees(n)}. Your own share is at most ${rupees(Math.min(cap, v[a.fact]))} for this kind of account.` }, ask: [] };
    }
    case "edli2026": {
      const r = edli2026(v);
      if (!r) return { amount: null, ask: EDLI_FACTS(v).filter(f => v[f] === undefined) };
      const text = r.min === r.max ? rupees(r.min) : `${rupees(r.min)} to ${rupees(r.max)}. The wage limit changed on 17 September 2026, inside the 12 months that count.`;
      return { amount: { ...r, text }, ask: [] };
    }
    case "by_yesno_text": return v[a.fact] === undefined ? { amount: null, ask: [a.fact] } : { amount: { text: v[a.fact] ? a.yes : a.no }, ask: [] };
    // Which papers are needed often turns on the size of the sum. The last tier has no top.
    case "tiers": {
      const ask = [a.fact, a.by].filter(f => f && v[f] === undefined);
      if (ask.length) return { amount: null, ask };
      const list = a.by ? a.tiers[v[a.by]] : a.tiers;
      return { amount: { text: list.find(t => t.upTo === undefined || v[a.fact] <= t.upTo).say }, ask: [] };
    }
    case "gratuity": {
      const ask = ["last_wage", "job_time"].filter(f => v[f] === undefined);
      if (ask.length) return { amount: null, ask };
      const n = gratuity(v), most = Math.min(n, GRATUITY_LIMIT);
      return { amount: { min: most, max: most, text: `About ${rupees(most)}: 15 days' wages for each year of work, with part years counted in proportion.${n > GRATUITY_LIMIT ? " This is the widely reported limit of ₹20 lakh. We have not read the notice that sets it under the new law." : ""}` }, ask: [] };
    }
    case "work_death": {
      const ask = ["last_wage", "age_at_death"].filter(f => v[f] === undefined);
      if (ask.length) return { amount: null, ask };
      const at = wage => Math.round(0.5 * wage * factorFor(v.age_at_death)), min = at(Math.min(v.last_wage, OLD_WAGE_LIMIT)), max = at(v.last_wage);
      return { amount: { min, max, text: min === max ? `${rupees(max)} by the formula in the law, or a higher amount if the government has notified one.` : `${rupees(min)} to ${rupees(max)}. The law lets the government limit the wage that counts. The lower figure uses the older limit of ₹15,000 a month; we found no new one.` }, ask: [] };
    }
    default: throw new Error(`Unknown amount ${a.kind}`);
  }
}
