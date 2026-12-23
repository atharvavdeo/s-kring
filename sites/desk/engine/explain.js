// The engine's own words, and a check on the model's words.
import { readMoney, readDate, rupees } from "./parse.js";
import { FACTS } from "./facts.js";

const STATE_WORDS = { likely: "Likely owed", possible: "Possible", need_fact: "Need one more detail", ruled_out: "Does not apply" };

export function inWords(r, facts = FACTS) {
  const lines = [`${STATE_WORDS[r.state]}: ${r.title} (${r.payer}).`];
  if (r.state === "need_fact") lines.push(facts[r.ask[0]].ask);
  lines.push(...r.reasons, ...r.doubts);
  if (r.amount?.text) lines.push(`Amount: ${r.amount.text}`);
  if (r.amount_blocked) lines.push(r.amount_blocked);
  for (const c of r.clocks) if (c.date) lines.push(`${c.say} by ${c.show}${c.passed ? " (this date has passed)" : ""}.`);
  if (r.source && r.state !== "ruled_out") lines.push(`Source: ${r.source.name}${r.source.para ? `, ${r.source.para}` : ""}.`);
  return lines.join("\n");
}

const DOLLARS = /(?:US|CA|C)?\$\s*\d[\d,]*(?:\.\d+)?(?:\s*(?:thousand|million|k|m)\b)?|\b(?:USD|CAD)\s*\d[\d,]*(?:\.\d+)?|\b\d[\d,]*(?:\.\d+)?\s*(?:dollars|USD|CAD|bucks)\b/gi;
const dollars = t => { const n = Number(t.replace(/[^\d.]/g, "").replace(/\.$/, "")); return n * (/million|\dm\b|\d m\b/i.test(t) ? 1e6 : /thousand|\d ?k\b/i.test(t) ? 1e3 : 1); };
const AMOUNT = /(?:₹|\brs\.?|\binr)\s*\d[\d,]*(?:\.\d+)?(?:\s*(?:lakhs?|lacs?|crores?|thousand|k|l|cr)\b)?|\b\d[\d,]*(?:\.\d+)?\s*(?:lakhs?|lacs?|crores?)\b/gi;
const DATE = /\b\d{1,2}(?:st|nd|rd|th)?\s+(?:of\s+)?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?,?\s+\d{4}\b|\b\d{4}-\d{2}-\d{2}\b/gi;
const PROMISE = /\b(guaranteed?|definitely|certainly|for sure|100%|you will (?:get|receive))\b/i;

const amountsIn = text => [...(text.match(AMOUNT) || []).map(t => ({ text: t, value: readMoney(t, { smallest: 0 }).value })), ...(text.match(DOLLARS) || []).map(t => ({ text: t, value: dollars(t) }))];
const datesIn = (text, today) => (text.match(DATE) || []).map(t => ({ text: t, value: readDate(t, { today, past: false }).value }));

// Every amount and date the model writes must already be in the results or the person's own facts.
export function checkExplanation(text, { results, values = {}, today }) {
  const allowed = JSON.stringify([results.filter(r => r.relevant && r.state !== "ruled_out"), Object.entries(values).map(([, v]) => typeof v === "number" ? rupees(v) : v)]);
  const amounts = new Set(amountsIn(allowed).map(a => a.value));
  for (const r of results) if (r.relevant && r.amount?.max) { amounts.add(r.amount.max); amounts.add(r.amount.min); }
  const dates = new Set([...datesIn(allowed, today).map(d => d.value), today]);
  const problems = [];
  for (const a of amountsIn(text)) if (!amounts.has(a.value)) problems.push({ kind: "amount", text: a.text });
  for (const d of datesIn(text, today)) if (!dates.has(d.value)) problems.push({ kind: "date", text: d.text });
  const promise = text.match(PROMISE);
  if (promise) problems.push({ kind: "promise", text: promise[0] });
  return problems;
}

export const safeText = (text, run) => checkExplanation(text, run).length ? run.results.filter(r => r.relevant && r.state !== "ruled_out").map(r => inWords(r, run.facts)).join("\n\n") : text;
