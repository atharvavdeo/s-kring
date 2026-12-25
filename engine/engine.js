// Runs every rule over the confirmed facts. Same facts, same day, same answer, always.
import { FACTS } from "./facts.js";
import { RULES } from "./rules/index.js";
import { allowance, test, factsIn, dueDate } from "./logic.js";
import { workOut } from "./amounts.js";
import { findClashes } from "./checks.js";
import { show } from "./dates.js";

export const ENGINE_VERSION = "1";

// values: confirmed facts. unknowns: facts the person said they do not know.
// `facts` lets a rule pack from another country bring its own questions.
export function runRules({ values, unknowns = [], today, rules = RULES, facts = FACTS }) {
  const clashes = findClashes(values);
  const clashing = new Set(clashes.flatMap(c => c.facts));
  const usable = Object.fromEntries(Object.entries(values).filter(([id]) => !clashing.has(id)));
  const results = rules.map(rule => runRule(rule, usable, new Set(unknowns), clashing, today, facts));
  return { engine: ENGINE_VERSION, today, results, clashes, next: nextQuestion(results, unknowns, clashes, facts) };
}

function runRule(rule, v, unknowns, clashing, today, FACTS) {
  const base = { rule: rule.id, version: rule.version, title: rule.title, payer: rule.payer, event: rule.event, urgent: !!rule.urgent, source: rule.source };
  const done = (state, more) => ({ ...base, state, relevant: true, reasons: [], ask: [], doubts: [], unsure: [], used: [], amount: null, clocks: [], ...more });

  const gate = test(rule.when, v, today);
  if (gate.value === false) return done("ruled_out", { relevant: false });
  if (gate.value === null) return done("need_fact", { ask: gate.missing, gate: true });

  const missing = new Set(), used = new Set(factsIn(rule.when));
  // One known "no" settles the rule, so check them all before asking for anything.
  for (const need of rule.needs) {
    const r = test(need.if, v, today);
    if (r.value === false) return done("ruled_out", { reasons: [need.no || "A condition is not met."], used: r.why });
    if (r.value === null) r.missing.forEach(f => missing.add(f)); else r.why.forEach(f => used.add(f));
  }
  for (const stop of rule.stops) {
    const r = test(stop.if, v, today);
    if (r.value === true) return done("ruled_out", { reasons: [stop.say], used: r.why });
    if (r.value === null) r.missing.forEach(f => missing.add(f)); else r.why.forEach(f => used.add(f));
  }

  const ask = [...missing].filter(f => !unknowns.has(f)), notKnown = [...missing].filter(f => unknowns.has(f));
  // Rules never start from "don't know" plus an unasked question; the question comes first.
  if (ask.length) return done("need_fact", { ask, waiting: ask.filter(f => clashing.has(f)), used: [...used] });

  // unsure: which detail would settle a doubt, so the page can offer to answer it.
  const doubts = [], unsure = [], extra = new Set(), later = new Set(), unknown = f => { const say = `You don't know: ${FACTS[f].label.toLowerCase()}. ${FACTS[f].find || ""}`.trim(); if (!doubts.includes(say)) { doubts.push(say); unsure.push({ fact: f, say }); } };
  notKnown.forEach(unknown);
  for (const doubt of rule.doubts) {
    const r = test(doubt.if, v, today);
    if (r.value === true) { doubts.push(doubt.say); r.why.forEach(f => used.add(f)); }
    if (r.value === null) for (const f of r.missing) {
      if (unknowns.has(f)) unknown(f);
      // `open` says what is missing, so the claim can already show as possible while the question is still to come.
      else if (doubt.open) { later.add(f); if (!doubts.includes(doubt.open)) { doubts.push(doubt.open); unsure.push({ fact: f, say: doubt.open }); } }
      else extra.add(f);
    }
  }
  // `close`: every condition is met, and only a possible catch is left to ask about.
  if (extra.size) return done("need_fact", { close: true, ask: [...extra], waiting: [...extra].filter(f => clashing.has(f)), used: [...used] });

  const money = workOut(rule, v, today);
  // Never leave the amount silently blank when it turns on something the person does not know.
  const blank = money.amount ? [] : money.ask.filter(f => unknowns.has(f));
  const blocked = money.blocked || (blank.length ? `The amount depends on something you don't know yet: ${blank.map(f => `${FACTS[f].label.toLowerCase()}. ${FACTS[f].find || ""}`.trim()).join(" ")}` : undefined);
  const clocks = rule.clocks.filter(c => !(c.unless && v[c.unless]) && (!c.only || test(c.only, v, today).value === true)).map(c => clock(c, v, today, FACTS));
  // How well we know the rule itself. The person cannot change that, so it is marked as a note.
  const known = doubts.length;
  if (rule.status === "partly") doubts.push("We have read only part of the official text for this.");
  if (rule.status === "unverified") doubts.push("We have not read an official text for this.");
  if (rule.status === "draft") doubts.push("A program drafted this from the official page. No person has checked it yet.", ...(rule.flags || []));
  for (const say of doubts.slice(known)) unsure.push({ note: true, say });
  const state = rule.status === "verified" && !doubts.length ? "likely" : "possible";
  return done(state, {
    doubts, unsure, used: [...used], amount: money.amount, amount_blocked: blocked, amount_ask: [...money.ask.filter(f => !unknowns.has(f)), ...later],
    clocks, papers: rule.papers, steps: rule.steps, tip: rule.tip });
}

function clock(c, v, today, FACTS) {
  const from = v[c.from], time = allowance(c, v);
  const base = { who: c.who, say: c.say, soft: !!c.soft, disputed: !!c.disputed, ...(c.ends && { ends: true }) };
  if (!from || !time) return { ...base, date: null, starts: FACTS[from ? c.days.by : c.from].label };
  const date = dueDate(from, time);
  return { ...base, date, show: show(date), passed: today > date };
}

// Ask what happened first, then urgent rules, then the question that settles the most rules.
export function nextQuestion(results, unknowns = [], clashes = [], facts = FACTS) {
  if (clashes.length) return { kind: "clash", ...clashes[0] };
  const score = new Map();
  const add = (f, n) => { if (!unknowns.includes(f)) score.set(f, (score.get(f) || 0) + n); };
  for (const r of results) {
    if (r.gate) r.ask.forEach(f => add(f, 1000));
    else if (r.state === "need_fact") r.ask.forEach((f, i) => add(f, (r.urgent ? 100 : 10) / (r.ask.length + i)));
    else (r.amount_ask || []).forEach(f => add(f, 1));
  }
  const best = [...score].sort((a, b) => b[1] - a[1])[0];
  return best ? { kind: "ask", fact: best[0], ask: facts[best[0]].ask, find: facts[best[0]].find, options: facts[best[0]].options?.map(o => ({ id: o.id, label: o.label })) } : null;
}
