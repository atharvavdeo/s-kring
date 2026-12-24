// The how-to guides, the search for lost policies, and the check that a policy is ready.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { GUIDES, LOOK, SHOTS, checkup, guideAbout, guideForPaper, guideText, guidesIn } from "../sites/desk/js/guides.js";
import { PAPER_KINDS } from "../sites/desk/js/now.js";
import { guess, inYear, readStatement, signsIn } from "../sites/desk/js/lost.js";
import { hands } from "../sites/desk/js/hands.js";
import { looksOf } from "../sites/desk/js/files.js";
const json = async p => JSON.parse(await readFile(new URL(`../sites/desk/data/${p}`, import.meta.url), "utf8"));
const { policies } = await json("index.json"), { insurers } = await json("insurers.json");

test("every guide has steps, and every official step names an https source", () => {
  for (const g of GUIDES) { assert.ok(g.title && g.short && g.steps.length >= 3, g.id); for (const s of g.steps) if (s.source) assert.match(s.source.url, /^https:\/\//, g.id); }
  assert.equal(new Set(GUIDES.map(g => g.id)).size, GUIDES.length); assert.equal(new Set(SHOTS.map(s => s.id)).size, 8); assert.ok(LOOK.length >= 8);
});
test("questions find the right guide", () => {
  for (const [q, id] of [["how do I take pictures of the car after a crash", "car-photos"], ["how to share my father's death certificate", "death-proof"], ["how do I strengthen my policy", "strengthen"], ["how should I scan a paper", "paper-photo"], ["how to get the FIR copy", "police"], ["what do I attach before I send the claim", "claim-ready"]]) assert.equal(guideAbout(q, "IN")?.id, id, q);
  assert.equal(guideAbout("what is the weather", "IN"), null);
});
test("no guide for India is shown in another country when its rules are Indian", () => { for (const c of ["US", "CA"]) for (const g of guidesIn(c)) assert.ok(!/Aadhaar|FIR\b|IRDAI/.test(guideText(g)), `${c} ${g.id}`); });
test("the usual papers have a guide", () => { for (const p of ["Death certificate", "Photos of the damage"]) assert.ok(PAPER_KINDS.some(([n]) => n === p) && guideForPaper(p, "IN"), p); });

const day = "2026-12-20", rows = lines => lines.map((text, n) => ({ page: 1, text, n }));
test("a statement gives up its insurance, and nothing else", () => {
  const { finds, statement } = readStatement(rows(["Statement of account 01/04/2026 to 20/12/2026", "26/05/2026 PMJJBY RENEWAL 2026-27 436.00 41,200.00", "26/05/2026 PMSBY RENEWAL 20.00 41,180.00", "02/06/2026 ACH D- LIC OF INDIA-0091 12,450.00 28,730.00", "03/06/2026 UPI/SWIGGY/99213 340.00 28,390.00", "05/06/2026 SALARY 52,000.00 80,390.00", "Get life insurance from our bank today. Call 1800 000 000."]), { insurers, day });
  assert.equal(statement, true); assert.deepEqual(finds.map(f => f.key).sort(), ["insurer:lic", "jjby", "sby"]); assert.equal(finds.find(f => f.key === "jjby").covers, true); assert.equal(finds.find(f => f.key === "insurer:lic").fact, "life_policy");
});
test("a sum of 436 with no name is a maybe", () => { const { finds } = readStatement(rows(["25/05/2026 AUTO DEBIT 436.00 9,000.00"]), { insurers, day }); assert.equal(finds[0].key, "jjby"); assert.equal(finds[0].sure, false); });
test("the year of cover runs from June to May", () => { assert.equal(inYear("2026-05-26", "2026-12-20"), true); assert.equal(inYear("2025-05-26", "2026-12-20"), false); assert.equal(inYear("2026-05-26", "2026-05-28"), false); assert.equal(inYear("2027-01-05", "2026-12-20"), false); });
test("half a name is enough", () => {
  for (const [said, company, name] of [["LIC something Anand", "lic", /Jeevan Anand/i], ["एलआईसी जीवन आनंद", "lic", /Jeevan Anand/i]]) { const g = guess(said, { policies, insurers }); assert.equal(g.insurers[0]?.slug, company, said); assert.ok(g.policies.some(p => name.test(p.name)), said); }
  assert.deepEqual(guess("the policy my father had", { policies, insurers }), { insurers: [], policies: [] }); assert.equal(signsIn("the 436 rupees Jeevan Jyoti one")[0].key, "jjby");
});
test("a ready policy says what is missing, and never invents", () => {
  const gap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5), empty = checkup({ kind: "health", values: {} }, { today: day, days: gap }), full = checkup({ kind: "health", values: { policy_no: "1", end: "2027-06-01", helpline: "1800" } }, { today: day, paper: true, shared: true, days: gap });
  assert.ok(empty.todo.length > full.todo.length); assert.ok(empty.score < full.score && full.score === 1); assert.ok(checkup({ kind: "life", values: {} }, { today: day, days: gap }).todo.some(x => /nominee/.test(x.say)));
});
test("a dark or blurred picture is noticed", () => {
  const w = 64, h = 64, draw = f => { const d = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < w * h; i++) d.set([f(i % w, i / w | 0), f(i % w, i / w | 0), f(i % w, i / w | 0), 255], i * 4); return d; };
  assert.equal(looksOf(draw(() => 12), w, h), "dark"); assert.equal(looksOf(draw(() => 150), w, h), "blurred"); assert.ok(!looksOf(draw((x, y) => (x >> 2) + (y >> 2) & 1 ? 230 : 40), w, h));
});
test("the assistant opens windows only, and hears no names", async () => {
  const opened = [], desk = { country: "IN", started: false }, h = hands({ desk, card: (...a) => opened.push(a[0]), showGuide() {}, search: async () => ({ ok: false, reason: "none" }), open: { lost() {}, share: () => opened.push("share"), family_member: () => opened.push("family"), reminders: () => opened.push("remind") } });
  assert.equal(h.guide("photos of the damaged car").pictures_to_take.length, 8); assert.equal(h.guide("weather").ok, false); assert.equal(h.box("share").ok, false); desk.started = true; assert.equal(h.box("share").ok, true);
  assert.equal(h.box("constructor").ok, false); assert.equal((await h.lost("x")).found, false); desk.country = "US"; assert.equal(h.box("family_member").ok, false);
});
