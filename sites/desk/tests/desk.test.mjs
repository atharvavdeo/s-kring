// The desk without a page: the same functions the buttons and the assistant call.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Desk, THINGS, AFTER_CLAIM, inMyWords } from "../js/desk.js";
import { insuredIn } from "../js/story.js";
import { PACKS } from "../engine/packs/index.js";

const load = async f => JSON.parse(await readFile(new URL(`../data/${f}`, import.meta.url), "utf8"));
const make = more => new Desk({ today: "2026-12-23", load, ...more });
async function death(desk = make()) {
  await desk.begin(["death"]);
  for (const [f, v] of [["death_date", "12 November 2026"], ["death_cause", "Illness or age"], ["age_at_death", "52"], ["esic", "yes"]]) assert.equal((await desk.answer(f, v)).ok, true, f);
  return desk;
}
const open = d => d.groups().open.map(r => r.rule);

test("a death with ESI shows the funeral payment and its last date", async () => {
  const d = await death();
  assert.ok(open(d).includes("ESIC-FUNERAL"));
  assert.deepEqual(d.known(), { count: 1, total: 20000 });
  assert.equal(d.dates().find(x => x.rule === "ESIC-FUNERAL").date, "2027-02-12");
});

test("details the assistant notes change nothing until the person says yes", async () => {
  const d = make(), before = JSON.stringify(d.told());
  await d.note([{ detail: "death", said: "yes" }, { detail: "death_date", said: "12 November 2026" }, { detail: "death_cause", said: "Illness or age" }, { detail: "esic", said: "yes" }]);
  assert.equal(JSON.stringify(d.told()), before);
  assert.deepEqual(open(d), []);
  assert.equal(d.checkConfirm().ok, true);
  assert.equal((await d.confirmWaiting()).ok, true);
  assert.ok(open(d).includes("ESIC-FUNERAL"));
});

test("a date that can be read two ways is asked about, not picked", async () => {
  const d = make();
  await d.note([{ detail: "death", said: "yes" }, { detail: "death_date", said: "5/12/2026" }]);
  const w = d.waiting().find(x => x.fact === "death_date" || /date of death/i.test(x.label));
  assert.ok(w);
  if (w.status === "choose") assert.equal(w.options.length, 2); else assert.match(w.say, /December 2026/);
});

test("nothing to confirm and unknown details are refused with a reason", async () => {
  const d = make();
  assert.equal(d.checkConfirm().ok, false);
  const r = await d.note([{ detail: "bank_password", said: "1234" }]);
  assert.equal(r.ok, false); assert.equal(r.problems.length, 1);
  assert.ok(d.checkConfirm().reason);
});

test("one missing answer does not hide a result: it shows as one answer away, and is asked first", async () => {
  const d = make(); await d.begin(["death"]);
  for (const [f, v] of [["death_date", "12 November 2026"], ["age_at_death", "52"], ["pf_member", "yes"], ["in_job_at_death", "yes"]]) await d.answer(f, v);
  assert.ok(d.groups().close.some(r => r.rule === "PF-BALANCE"));
  assert.equal(d.step().fact, "death_cause");
});

test("questions about late payment wait until the person says they have claimed", async () => {
  const d = await death(); await d.answer("bank_account", "yes"); await d.answer("life_policy", "yes");
  const late = new Set(Object.values(AFTER_CLAIM).flat()), asked = [];
  for (let i = 0; i < 60; i++) { const q = d.step(); if (!q) break; if (q.kind === "things") { await d.stock([], "unsure"); continue; } asked.push(q.fact); if (!(await d.answer(q.fact, "don't know")).ok) d.skip(q.fact); }
  assert.deepEqual(asked.filter(f => late.has(f)), []);
  assert.ok(d.groups().later.some(r => r.rule === "BANK-LATE"));
  assert.ok(late.has(d.chase("BANK-LATE").ask) || d.chase("BANK-LATE").ask);
  assert.ok(!d.groups().later.some(r => r.rule === "BANK-LATE"));
  assert.equal(d.chase("ESIC-FUNERAL").ok, false);
});

test("a complaint against an insurer is not offered to someone with no insurance", async () => {
  const d = await death();
  assert.ok(!d.groups().later.some(r => r.event === "complaint"));
  await d.answer("life_policy", "yes");
  assert.ok(d.groups().later.some(r => r.rule === "OMBUDSMAN"));
});

test("a changed letter must be approved again before it can be marked as sent", async () => {
  const d = await death(), text = d.letter("ESIC-FUNERAL").text;
  assert.match(text, /12 November 2026/); assert.doesNotMatch(text, /if you are not family/);
  await d.approve("ESIC-FUNERAL", text);
  assert.equal(d.approved("ESIC-FUNERAL", text), true);
  assert.equal(d.approved("ESIC-FUNERAL", `${text} more`), false);
  assert.equal((await d.markSent("ESIC-FUNERAL", `${text} more`)).ok, false);
  assert.equal((await d.markSent("ESIC-FUNERAL", text)).ok, true);
});

test("the assistant never sees names, phone numbers or addresses", async () => {
  const d = await death(); d.setDetails({ name: "Meera Test", phone: "9000000001", address: "12 Test Lane", person: "Ravi Test" });
  const seen = JSON.stringify([d.state(), d.explain("ESIC-FUNERAL"), d.trace?.("ESIC-FUNERAL")]);
  for (const secret of ["Meera", "9000000001", "Test Lane", "Ravi"]) assert.ok(!seen.includes(secret), secret);
  assert.match(d.letter("ESIC-FUNERAL").text, /Meera Test/);
});

test("a reply with an amount or date that is not in the results is marked", async () => {
  const d = await death();
  assert.deepEqual(await d.checkReply("You may get ₹20,000. Claim by 12 February 2027."), []);
  assert.ok((await d.checkReply("You may get ₹75,000.")).length);
  assert.ok((await d.checkReply("Claim by 3 March 2027.")).length);
});

test("a saved case comes back the same, and its record is still whole", async () => {
  let kept = null; const store = { save: async x => { kept = JSON.parse(JSON.stringify(x)); }, load: async () => kept, clear: async () => { kept = null; } };
  const a = await death(make({ store })); await a.setKeep(true);
  const b = make({ store }); assert.equal(await b.restore(), true);
  assert.deepEqual(b.told(), a.told()); assert.deepEqual(open(b), open(a)); assert.equal(await b.recordOk(), null);
  await b.clear(); assert.equal(kept, null); assert.equal(b.started, false);
});

test("a changed line in the record is found", async () => {
  const d = await death(); assert.equal(await d.recordOk(), null);
  d.recorder.events[1] = { ...d.recorder.events[1], outcome: "changed later" };
  assert.notEqual(await d.recordOk(), null);
});

test("a flagged rule is traced to an owner", async () => {
  const d = await death(), r = await d.flag("ESIC-FUNERAL");
  assert.ok(r); assert.ok(!open(d).includes("ESIC-FUNERAL"));
  await d.unflag("ESIC-FUNERAL"); assert.ok(open(d).includes("ESIC-FUNERAL"));
});

test("the state for the assistant stays small", async () => {
  const d = await death(); await d.stock([], "unsure");
  assert.ok(JSON.stringify(d.state()).length < 16000);
});

test("policies and hospital lists: found, opened, never ranked", async () => {
  const d = make(), r = await d.findPolicy("star comprehensive"); assert.equal(r.ok, true);
  assert.equal((await d.openPolicy(r.options[0].uin)).ok, true);
  assert.equal((await d.openPolicy("NOPE")).ok, false);
  const h = await d.findHospitals("Star Health"); assert.equal(h.ok, true);
  assert.doesNotMatch(JSON.stringify(h), /\b(best|top) hospital/i);
  d.setCountry("US"); assert.equal((await d.findPolicy("star")).ok, false);
});

for (const country of ["IN", "US", "CA"]) test(`${country}: every checklist and after-claim detail exists, and every path ends`, async () => {
  const pack = PACKS[country];
  for (const f of Object.values(THINGS[country] || {}).flat()) assert.ok(pack.facts[f], f);
  if (country === "IN") for (const [rule, facts] of Object.entries(AFTER_CLAIM)) { assert.ok(pack.rules.some(r => r.id === rule), rule); facts.forEach(f => assert.ok(pack.facts[f], f)); }
  for (const event of ["death", "hospital", "crash"]) for (const say of ["yes", "no", "don't know"]) {
    const d = make(); d.setCountry(country); await d.begin([event]);
    let n = 0;
    for (; n < 90; n++) {
      const q = d.step(); if (!q) break;
      if (q.kind === "clash") break;
      if (q.kind === "things") { await d.stock(say === "yes" ? q.things.map(t => t.fact) : [], say === "no" ? "none" : "unsure"); continue; }
      const r = await d.answer(q.fact, q.type === "yesno" ? say : "don't know"); if (!r.ok) d.skip(q.fact);
    }
    assert.ok(n < 90, `${country} ${event} ${say} never ends`);
    assert.equal(await d.recordOk(), null);
  }
});

async function crash(desk = make(), more = []) {
  await desk.begin(["crash"]);
  for (const [f, v] of [["crash_date", "22 December 2026"], ["injury", "Serious injury, such as a broken bone"], ["other_vehicle_involved", "yes"], ["other_vehicle_known", "yes"], ["police_told", "yes"], ...more]) assert.equal((await desk.answer(f, v)).ok, true, f);
  return desk;
}
test("after a serious crash the fixed payment, treatment and papers all show, with the warning about settling", async () => {
  const d = await crash(), ids = open(d);
  for (const id of ["RAHAT", "NO-FAULT", "TRIBUNAL", "CRASH-PAPERS"]) assert.ok(ids.includes(id), id);
  assert.match(d.explain("NO-FAULT").steps[0], /ends your tribunal claim/);
  assert.equal(d.canWrite("NO-FAULT"), false); assert.equal(d.canWrite("CRASH-PAPERS"), true);
});
test("the first steps work with no answers, in every country, with the right number", () => {
  for (const [c, n] of [["IN", "112"], ["US", "911"], ["CA", "911"]]) { const d = make(); d.setCountry(c); const r = d.checklist("first_hour"); assert.ok(r.ok && d.nowOpen); assert.ok(r.steps[0].do.some(s => s.includes(n)), c); if (c !== "IN") assert.doesNotMatch(JSON.stringify(r), /₹|112|15100/); }
});
test("the accident note reaches letters and print, and never the assistant", async () => {
  const d = await crash(); d.setDetails({ name: "Asha Rao" }); d.setDetails({ other_vehicle: "MH 12 ZZ 4821", police: "Hadapsar, 512/2026", story: "Line one\nLine two" });
  assert.equal(d.details.name, "Asha Rao");
  assert.match(d.note_text(), /MH 12 ZZ 4821[\s\S]*Line one\nLine two/);
  assert.match(d.letter("CRASH-PAPERS").text, /512\/2026/);
  assert.match(d.caseText(), /WHAT MAY BE OWED[\s\S]*MH 12 ZZ 4821/);
  for (const seen of [d.state(), d.checklist("first_hour"), d.checklist("papers"), d.explain("NO-FAULT")]) assert.doesNotMatch(JSON.stringify(seen), /4821|Asha|512\/2026/);
  d.setDetails({ police: "" }); assert.equal(d.details.police, undefined);
});
test("a paper needed by several claims is listed once, and ticks are kept", async () => {
  const d = await crash(), p = d.papers(), police = p.filter(x => /police report/i.test(x.name));
  assert.equal(police.filter(x => x.name === "Police report").length, 1); assert.ok(p[0].uses.length > 1);
  d.tick("paper:Police report", true); assert.equal(d.papers().find(x => x.name === "Police report").have, true);
  assert.ok(!p.some(x => /^None/.test(x.name)));
});

test("a date the person wrote two ways stays theirs to choose, even when the model rewrites it", async () => {
  const d = make(); d.lastWords = () => "My father died on 5/12/2026.";
  await d.note([{ detail: "death", said: "yes" }, { detail: "death_date", said: "5 December 2026" }]);
  const w = d.waiting().find(x => x.fact === "death_date"); assert.equal(w.status, "choose"); assert.equal(w.options.length, 2);
  d.lastWords = () => "I meant 5 December"; await d.note([{ detail: "death_date", said: "5 December 2026" }]);
  assert.notEqual(d.waiting().find(x => x.fact === "death_date").status, "choose");
});
test("an injured person is not asked for a death certificate, and a family is", async () => {
  const d = make(); await d.begin(["crash"]);
  for (const [f, v] of [["crash_date", "20 December 2026"], ["injury", "Serious injury, such as a broken bone"], ["other_vehicle_involved", "yes"], ["other_vehicle_known", "yes"], ["police_told", "yes"]]) await d.answer(f, v);
  assert.ok(d.papers().length > 2); assert.ok(!d.papers().some(p => /death|post-mortem/i.test(p.name)));
  await d.answer("injury", "The person died"); assert.equal(d.case.values.death, true); assert.ok(d.papers().some(p => p.name === "Death certificate"));
});
test("what the assistant left out of a message is added by code, and still waits for a yes", async () => {
  const d = make(); d.lastWords = () => "My husband died in a hit and run on 20 December 2026. The police know.";
  await d.noteTold([{ detail: "death", said: "yes" }, { detail: "crash", said: "yes" }, { detail: "crash_date", said: "20 December 2026" }]);
  const w = Object.fromEntries(d.waiting().map(x => [x.fact, x.say])); assert.equal(w.other_vehicle_known, "No"); assert.equal(w.other_vehicle_involved, "Yes"); assert.equal(d.started, false);
  await d.confirmWaiting(); assert.ok(open(d).includes("HITRUN-DEATH"), open(d).join());
  const q = make(); q.lastWords = () => "yes"; await q.noteTold([{ detail: "crash", said: "yes" }]); assert.equal(q.waiting().length, 1);
  const b = make(); b.lastWords = () => "My mother died on 1 November 2026. I gave the bank all the papers and it has not paid me."; await b.noteTold([{ detail: "death", said: "yes" }, { detail: "bank_trouble", said: "yes" }]); assert.ok(!b.waiting().some(x => x.fact === "bank_trouble"));
});
test("the transport office's answer waits for a yes, however the office words it", async () => {
  const crash = async known => { const d = make({ today: "2026-12-25" }); await d.begin(["crash"]); for (const [f, v] of [["crash_date", "20 December 2026"], ["injury", "Serious injury, such as a broken bone"], ["other_vehicle_involved", "yes"], ["other_vehicle_known", known], ["police_told", "yes"]]) await d.answer(f, v); return d; };
  const d = await crash("yes"), state = () => d.groups().open.find(r => r.rule === "NO-FAULT").state;
  await d.officeSaid("Shall I check whether it was insured on that day?"); assert.equal(d.waiting().length, 0);
  await d.officeSaid("Kestrel Motor insured PX 01 AB 4821 on 20 December 2026.");
  assert.deepEqual(d.waiting().map(w => [w.fact, w.say]), [["other_insured", "Yes"]]); assert.equal(d.case.values.other_insured, undefined); assert.equal(state(), "possible");
  await d.confirmWaiting(); assert.equal(d.case.values.other_insured, true); assert.equal(state(), "likely");
  await d.officeSaid("No insurance is on record."); assert.equal(d.waiting().length, 0, "the person's own answer stays");
  const u = await crash("no"); await u.officeSaid("Insured by Kestrel Motor that day."); assert.equal(u.waiting().length, 0);
});
test("an office's answer about insurance is read with care", () => {
  for (const t of ["PX 01 AB 4821 (Car). Insured by Kestrel Motor that day.", "Kestrel Motor insured PX 01 AB 4821 on 20 December 2026.", "Policy ran 1 April 2026 to 31 March 2027, so it was active that day.", "The policy had not expired. It was insured by Kestrel Motor."]) assert.equal(insuredIn(t), "yes", t);
  for (const t of ["Kestrel Motor insured it, but not on that day.", "No insurance is on record.", "It wasn't insured on that day.", "The policy had expired.", "There was no active policy."]) assert.equal(insuredIn(t), "no", t);
  for (const t of ["", undefined, "That number is not in this sample register.", "Was it insured on that day?", "If it was insured that day, give the insurer's name to the police."]) assert.equal(insuredIn(t), null, String(t));
});
test("a letter speaks as the person who sends it", async () => {
  const { text } = (await crash()).letter("CRASH-PAPERS");
  assert.match(text, /Subject: Copies of my accident papers/); assert.match(text, /- My identity card/); assert.match(text, /give me a copy/); assert.doesNotMatch(text, /\byou\b|\byour accident|\bYour\b/);
  for (const [a, b] of [["You are paying for the funeral", "I am paying for the funeral"], ["Date you told the bank", "Date I told the bank"], ["The police must give you the sheet of your rights", "The police must give me the sheet of my rights"], ["Who you are to them", "Who I am to them"]]) assert.equal(inMyWords(a), b);
});
