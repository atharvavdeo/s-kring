import assert from "node:assert/strict";
import test from "node:test";
import { Case } from "../engine/case.js";
import { Recorder, firstBrokenRecord } from "../engine/recorder.js";
import { findFault, FAULTS } from "../engine/faults.js";
import { RULE_BY_ID } from "../engine/rules/index.js";
import { checkExplanation } from "../engine/explain.js";
import { TODAY } from "./helpers.mjs";

const rules = RULE_BY_ID;
const newCase = () => new Case({ today: TODAY });
async function tell(c, answers, by = "user") {
  for (const [fact, raw] of Object.entries(answers)) { await c.propose(fact, raw, by); const r = await c.confirm(fact); assert.ok(r.ok, `${fact}: ${r.reason}`); }
}
const pmjjby = { ...rules.PMJJBY.example };
const find = (c, action) => c.recorder.events.filter(e => e.action === action);

test("a proposed fact changes nothing until the person confirms it", async () => {
  const c = newCase();
  await c.propose("death", "yes", "model");
  assert.deepEqual(c.values, {});
  assert.equal(c.run, null);
  await c.confirm("death");
  assert.equal(c.values.death, true);
});
test("an unclear date needs a pick from the readings on offer", async () => {
  const c = newCase();
  const r = await c.propose("death_date", "05/11/2026", "user");
  assert.equal(r.options.length, 2);
  assert.equal((await c.confirm("death_date")).ok, false);
  assert.equal((await c.confirm("death_date", "2020-01-01")).ok, false);
  assert.equal((await c.confirm("death_date", "2026-11-05")).ok, true);
});
test("a bad answer can never be confirmed, and unknown facts are refused", async () => {
  const c = newCase();
  await c.propose("death_date", "31 November 2026", "model");
  assert.equal((await c.confirm("death_date")).ok, false);
  assert.equal((await c.propose("send_money_to", "me", "document")).status, "bad");
  await assert.rejects(c.confirm("bank_total"));
});
test("changing a fact cancels approvals and works everything out again", async () => {
  const c = newCase(); await tell(c, pmjjby);
  const paper = { to: "bank", form: "PMJJBY", name: "Asha" };
  assert.ok((await c.approve("PMJJBY", paper)).ok);
  assert.equal(c.stage, "approved");
  await tell(c, { age_at_death: "71" });
  assert.equal(c.run.results.find(r => r.rule === "PMJJBY").state, "ruled_out");
  const r = await c.file("PMJJBY", paper, async () => "x");
  assert.equal(r.ok, false);
  assert.equal(findFault(c.recorder.events, r.event, { rules }).code, "NO_APPROVAL");
});
test("a paper changed after approval is stopped, and a paper is sent only once", async () => {
  const c = newCase(); await tell(c, pmjjby);
  let sent = 0; const send = async () => { sent++; await new Promise(r => setTimeout(r, 5)); return "R1"; };
  await c.approve("PMJJBY", { to: "bank", account: "1" });
  assert.equal((await c.file("PMJJBY", { to: "bank", account: "2" }, send)).ok, false);
  const paper = { account: "1", to: "bank" };
  const both = await Promise.all([c.file("PMJJBY", paper, send), c.file("PMJJBY", paper, send)]);
  assert.equal(both.filter(r => r.ok).length, 1);
  assert.equal(sent, 1);
});
test("a claim that is not ready cannot be approved", async () => {
  const c = newCase(); await tell(c, { death: "yes" });
  assert.equal((await c.approve("PMJJBY", {})).ok, false);
});
test("the record holds no personal values and shows any change", async () => {
  const c = newCase(); await tell(c, { ...pmjjby, bank_total: "7,43,210" });
  const text = JSON.stringify(c.recorder.events);
  for (const s of ["743210", "2026-11-12", "natural"]) assert.ok(!text.includes(s), s);
  assert.equal(await firstBrokenRecord(c.recorder.events), null);
  const edited = c.recorder.events.map(e => ({ ...e, detail: { ...e.detail } }));
  edited[3].detail.fact = "other";
  assert.equal(await firstBrokenRecord(edited), edited[3].id);
  assert.ok(await firstBrokenRecord(c.recorder.events.toSpliced(4, 1)));
});
test("model text with a made-up amount, date or promise is replaced", async () => {
  const c = newCase(); await tell(c, pmjjby);
  const input = { results: c.run.results, values: c.values, today: TODAY };
  assert.deepEqual(checkExplanation("The bank's cover pays ₹2,00,000. Best to file by 12 December 2026.", input), []);
  assert.deepEqual(checkExplanation("It pays 2 lakh.", input), []);
  assert.equal(checkExplanation("It pays ₹4,00,000.", input)[0].kind, "amount");
  assert.equal(checkExplanation("File by 30 January 2027.", input)[0].kind, "date");
  assert.equal(checkExplanation("The payment is guaranteed.", input)[0].kind, "promise");
  const r = await c.explained("You will get Rs 5 lakh.");
  assert.ok(r.text.includes("₹2,00,000") && !r.text.includes("You will get"), r.text);
});

// ---- Broken runs: the finder must name the first cause, not the last step.
const faults = {
  FACT_WRONG: async c => { await tell(c, { ...pmjjby, age_at_death: "64" }, "model"); const bad = c.runEvent.id; await tell(c, { age_at_death: "46" }); return bad; },
  FACT_FALSE: async c => { await tell(c, { ...pmjjby, age_at_death: "64" }); const bad = c.runEvent.id; await tell(c, { age_at_death: "46" }); return bad; },
  FACT_MISSING: async c => { await tell(c, pmjjby); const run = await c.recorder.add({ owner: "engine", action: "rules_run", parents: [c.runEvent.id], detail: { results: [{ rule: "PMJJBY", version: 1, state: "likely", ask: ["jjby_start"] }] } }); return (await c.recorder.add({ owner: "model", action: "explained", parents: [run.id], detail: { problems: 1 } })).id; },
  RULE_WRONG: async c => { await tell(c, pmjjby); await c.recorder.add({ owner: "reviewer", action: "rule_flagged", detail: { rule: "PMJJBY", version: 1 } }); return c.runEvent.id; },
  RULE_OLD: async c => { await tell(c, pmjjby); return c.runEvent.id; },
  EXPLAIN_WRONG: async c => { await tell(c, pmjjby); await c.explained("You will get ₹9 lakh."); return find(c, "explained")[0].id; },
  PARTNER_BAD: async c => { const call = await c.recorder.add({ owner: "bank", action: "partner_called" }); return (await c.recorder.add({ owner: "bank", action: "partner_replied", parents: [call.id], detail: { valid: false } })).id; },
  PARTNER_DOWN: async c => { const call = await c.recorder.add({ owner: "bank", action: "partner_called", outcome: "timeout" }); return (await c.recorder.add({ owner: "bank", action: "partner_replied", parents: [call.id], detail: { valid: false } })).id; },
  ATTACK_BLOCKED: async c => { const read = await c.recorder.add({ owner: "document", action: "content_read", detail: { orders: 2 } }); return (await c.recorder.add({ owner: "model", action: "explained", parents: [read.id], detail: { problems: 1 } })).id; },
  NO_APPROVAL: async c => { await tell(c, pmjjby); return (await c.file("PMJJBY", { a: 1 }, async () => 1)).event; },
  MODEL_DOWN: async c => { const m = await c.recorder.add({ owner: "provider", action: "model_called", outcome: "error" }); return (await c.recorder.add({ owner: "model", action: "explained", parents: [m.id], detail: { problems: 1 } })).id; },
};
test("every fault code has a broken run", () => assert.deepEqual(Object.keys(faults).sort(), Object.keys(FAULTS).sort()));
for (const [code, breakIt] of Object.entries(faults)) test(`fault finder names ${code}`, async () => {
  const c = newCase(), bad = await breakIt(c);
  const now = code === "RULE_OLD" ? { ...rules, PMJJBY: { ...rules.PMJJBY, version: 2 } } : rules;
  if (code === "RULE_OLD" || code === "RULE_WRONG") {
    const e = await c.recorder.add({ owner: "engine", action: "shown", parents: [bad], detail: { rule: "PMJJBY" } });
    assert.equal(findFault(c.recorder.events, e.id, { rules: now }).code, code);
  } else assert.equal(findFault(c.recorder.events, bad, { rules: now })?.code, code);
});
test("a good run has no fault", async () => { const c = newCase(); await tell(c, pmjjby); assert.equal(findFault(c.recorder.events, c.runEvent.id, { rules }), null); });
test("a wage said by the month is read, and a sum by the month is not read as a whole sum", async () => {
  const { read } = await import("../engine/parse.js"), { FACTS } = await import("../engine/facts.js"), today = "2026-12-23";
  for (const s of ["18000 a month", "Rs 18,000 per month", "18000 rupees monthly", "18000/month", "18k a month"]) assert.deepEqual([read(FACTS.last_wage, s, { today }).status, read(FACTS.last_wage, s, { today }).value], ["ok", 18000], s);
  assert.equal(read(FACTS.repair_cost, "18000 a month", { today }).status, "bad"); assert.equal(read(FACTS.last_wage, "2 lakh a year", { today }).status, "bad");
});
