// How strong a claim looks: fixed rules, no invented percentage, and advice that really helps.
import { test } from "node:test";
import assert from "node:assert/strict";
import { chance, optional } from "../engine/chance.js";
import { Desk } from "../sites/desk/js/desk.js";
import { PACKS } from "../engine/packs/index.js";

const paper = (name, have = false, more = {}) => ({ id: `paper:${name}`, name, have, ...more });
const clock = (passed, soft = false) => ({ who: "you", say: "Apply", date: "2027-01-10", passed, soft });
const sure = { state: "likely", doubts: [], clocks: [] };

test("every paper makes a claim stronger, and nothing makes it certain", () => {
  let last = -1; for (let n = 0; n <= 3; n++) { const c = chance(sure, { papers: ["a", "b", "c"].map((x, i) => paper(x, i < n)) }); assert.ok(c.score > last, `${n} papers`); last = c.score; }
  const full = chance(sure, { papers: [paper("a", true)] }); assert.equal(full.band, "strong"); assert.doesNotMatch(JSON.stringify([full.label, full.good, full.next]), /%|guarantee|certain to|will be paid/i);
});
test("a doubt keeps a claim below strong, however many papers there are", () => {
  const c = chance({ state: "possible", doubts: ["You don't know: x."], unsure: [{ fact: "x", say: "You don't know: x." }], clocks: [clock(false)] }, { papers: [paper("a", true)], days: () => 40 });
  assert.equal(c.band, "good"); assert.equal(c.next[0].fact, "x");
  assert.equal(chance({ state: "possible", doubts: ["a", "b", "c"], clocks: [clock(false)] }, { papers: [paper("p", true)] }).band, "fair");
});
test("a passed last date is said first and is never called good", () => {
  const c = chance({ ...sure, clocks: [clock(true)] }, { papers: [paper("a", true)] }); assert.equal(c.band, "fair"); assert.match(c.next[0].say, /has passed/); assert.equal(c.next[0].late, true);
  const soft = chance({ ...sure, clocks: [clock(true, true)] }, { papers: [paper("a", true)] }); assert.ok(soft.score > c.score); assert.match(soft.next[0].say, /still send it/);
});
test("a near date comes before the papers", () => { const c = chance({ ...sure, clocks: [clock(false)] }, { papers: [paper("a")], days: () => 3 }); assert.match(c.next[0].say, /Only 3 days/); assert.equal(c.next[1].paper, "paper:a"); });
test("a paper that may not apply does not lower the claim", () => {
  assert.ok(optional("Police report, if anyone was hurt")); assert.ok(!optional("Police report"));
  assert.equal(chance(sure, { papers: [paper("a", true), paper("b", false, { optional: true })] }).score, chance(sure, { papers: [paper("a", true)] }).score);
});
test("a policy that did not run that day holds the claim back", () => {
  const on = chance(sure, { policy: "on" }), none = chance(sure, { policy: "missing" }), off = chance(sure, { policy: "off" }); assert.ok(on.score > none.score && none.score > off.score); assert.equal(off.band, "fair"); assert.ok(off.next[0].policy);
});

const desk = async (events, answers, country = "IN") => { const d = new Desk({ today: "2026-12-24" }); if (country !== "IN") d.setCountry(country); await d.begin(events); for (const [f, v] of Object.entries(answers)) assert.ok((await d.answer(f, v)).ok, f); return d; };
const CRASH = { crash_date: "20 December 2026", injury: "grievous", other_vehicle_involved: "yes", other_vehicle_known: "yes", other_insured: "don't know", police_told: "yes", victim_role: "outside" };
test("answering the open question lifts the claim", async () => {
  const d = await desk(["crash"], CRASH), rule = d.groups().open.find(r => r.state === "possible" && r.unsure.some(u => u.fact === "other_insured")).rule, before = d.chance(rule);
  assert.ok(before.next.some(p => p.fact === "other_insured")); await d.answer("other_insured", "yes"); assert.ok(d.chance(rule).score > before.score);
});
test("a file ticks its paper, moves the status, and taking it away undoes both", async () => {
  const d = await desk(["crash"], CRASH), rule = "TRIBUNAL", need = d.papersFor(rule).filter(p => !p.optional), was = d.chance(rule).score; assert.equal(d.status(rule).id, "start");
  need.forEach((p, i) => d.addFile({ id: `f${i}`, paper: p.id, small: "" })); assert.equal(d.status(rule).id, "ready"); assert.ok(d.chance(rule).score > was);
  need.forEach((p, i) => d.dropFile(`f${i}`)); assert.equal(d.status(rule).id, "start"); assert.equal(d.chance(rule).score, was);
});
test("sent, refused and undone are kept in the record, and the record still holds", async () => {
  const d = await desk(["crash"], CRASH); await d.applied("TRIBUNAL"); assert.equal(d.status("TRIBUNAL").id, "sent"); await d.replied("TRIBUNAL", "no"); assert.equal(d.status("TRIBUNAL").say, "They said no"); await d.replied("TRIBUNAL", null); await d.applied("TRIBUNAL", false); assert.equal(d.status("TRIBUNAL").id, "start"); assert.equal(await d.recordOk(), null);
});
test("the case is told in one line, and the assistant gets the word but no file", async () => {
  const d = await desk(["crash"], CRASH); assert.deepEqual(d.story(), [["A road crash", "20 December 2026"]]); d.addFile({ id: "f1", name: "Asha FIR.jpg", paper: "paper:Police report", small: "data:image/jpeg;base64,AAAA" });
  const e = d.explain("TRIBUNAL"); assert.match(e.chances.today, /^(Very good|Good|Some|Low) chance/); assert.ok(e.chances.would_help.length); assert.doesNotMatch(JSON.stringify([d.state(), e]), /Asha|base64/);
});
test("a refusal by the person's own insurer leads to the free complaint", async () => { const d = await desk(["hospital"], {}); const own = d.case.run.results.find(r => /^Health insurer/.test(r.payer)); assert.equal(d.escalate(own.rule), "OMBUDSMAN"); assert.equal((await desk(["crash"], CRASH)).escalate("TRIBUNAL"), null); });
test("every rule in every country can be drawn: a word, a status and advice", async () => {
  for (const [country, pack] of Object.entries(PACKS)) for (const r of pack.rules) { const d = new Desk({ today: "2026-12-24" }); if (country !== "IN") d.setCountry(country); if (!r.example) continue;
    for (const [f, v] of Object.entries(r.example)) await d.answer(f, String(v)); const open = d.groups().open.find(x => x.rule === r.id); if (!open) continue; const c = d.chance(r.id); assert.ok(c.score > 0 && c.score <= 100 && c.label, r.id); assert.equal(new Set(d.papersFor(r.id).map(p => p.id)).size, d.papersFor(r.id).length, r.id); assert.ok(d.status(r.id).say, r.id); }
});
test("a gap in our own reading lowers the claim, but is not given as advice", async () => { const d = await desk(["crash"], CRASH), c = d.chance("TRIBUNAL"); assert.ok(!c.next.some(p => /official text/.test(p.say))); assert.ok(d.groups().open.find(r => r.rule === "TRIBUNAL").unsure.some(u => u.note)); });
test("the day free treatment ends is the family's own next date, and does not weaken a claim once it has passed", async () => {
  const d = new Desk({ today: "2026-12-25" });
  await d.begin(["crash"]);
  for (const [f, v] of [["crash_date", "20 December 2026"], ["injury", "grievous"], ["police_told", "yes"]]) await d.answer(f, v);
  const next = d.dates().find(x => x.who === "you" && !x.passed);
  assert.equal(next.rule, "RAHAT"); assert.equal(next.date, "2026-12-27");
  const score = passed => chance({ ...sure, clocks: [{ who: "you", ends: true, date: "2026-12-27", passed }] }).score;
  assert.equal(score(true), score(false));
});
