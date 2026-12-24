// The talk without a model: what it understands, what it refuses to guess, and what it remembers.
import test from "node:test"; import assert from "node:assert/strict";
import { Desk } from "../js/desk.js"; import { Guide } from "../js/guide.js"; import { dateIn, numbersIn, pieceFor, plainYesNo, readStory, thingsIn } from "../js/story.js";

const make = (country = "IN") => { const d = new Desk({ today: "2026-12-24", load: async () => ({}) }); if (country !== "IN") d.setCountry(country); const g = new Guide(d); g.open(); return { d, g, say: async (...all) => { let r; for (const s of all) r = await g.send(s); return r; } }; };
const story = (s, o) => Object.fromEntries(readStory(s, o).map(x => [x.detail, x.said]));

test("a number said aloud picks from the list, in many ways", () => {
  for (const s of ["one", "1", "I choose one", "I said chose 1", "option 1", "number one", "the first one", "first", "एक", "पहला", "un", "uno", "won"]) assert.deepEqual(numbersIn(s, 3), [1], s);
  for (const s of ["two", "to", "the second one", "दो"]) assert.deepEqual(numbersIn(s, 3), [2], s);
  assert.deepEqual(numbersIn("one and three", 3), [1, 3]); assert.deepEqual(numbersIn("the last one", 3), [3]);
  for (const s of ["four", "one car hit me", "banana", "", "12 November"]) assert.deepEqual(numbersIn(s, 3), [], s);
});
test("yes and no as people say them, and nothing doubtful", () => {
  for (const s of ["yes", "yes that's right", "haan ji", "हाँ", "correct", "yes please", "yes they did"]) assert.equal(plainYesNo(s), true, s);
  for (const s of ["no", "no they didn't", "nahi", "नहीं", "that's wrong"]) assert.equal(plainYesNo(s), false, s);
  for (const s of ["yes but the date is wrong", "maybe", "banana", "I don't know", "yes not really"]) assert.equal(plainYesNo(s), null, s);
});
test("a story gives its details, and only those", () => {
  assert.deepEqual(story("My husband died in a road crash yesterday"), { death: "yes", crash: "yes", injury: "death", death_cause: "accident", crash_date: "yesterday", spouse_alive: "yes", left_widow: "yes" });
  assert.deepEqual(story("my mother passed away on 3 December 2026 of cancer"), { death: "yes", death_cause: "natural", death_date: "3 december 2026" });
  const hit = story("a truck hit my car on 14 December and ran away, my leg is broken"); assert.equal(hit.other_vehicle_known, "no"); assert.equal(hit.injury, "grievous"); assert.equal(hit.death, undefined);
  assert.equal(story("the insurer refused my hospital claim").insurer_refused, "yes"); assert.equal(story("he fell from a machine at work and was hurt").crash, undefined);
  for (const s of ["मेरे पिता की कल सड़क दुर्घटना में मौत हो गई", "என் அப்பா சாலை விபத்தில் இறந்துவிட்டார்", "আমার বাবা সড়ক দুর্ঘটনায় মারা গেছেন", "నా భర్త రోడ్డు ప్రమాదంలో చనిపోయారు", "میرے شوہر کا سڑک حادثے میں انتقال ہو گیا", "ನನ್ನ ತಂದೆ ರಸ್ತೆ ಅಪಘಾತದಲ್ಲಿ ಸತ್ತರು", "എന്റെ അച്ഛൻ റോഡപകടത്തിൽ മരിച്ചു", "ਮੇਰੇ ਪਿਤਾ ਦੀ ਸੜਕ ਹਾਦਸੇ ਵਿੱਚ ਮੌਤ ਹੋ ਗਈ", "મારા પિતાનું અકસ્માતમાં મૃત્યુ થયું", "माझे वडील रस्ते अपघातात वारले", "ମୋ ବାପା ସଡ଼କ ଦୁର୍ଘଟଣାରେ ମରିଗଲେ"]) { const r = story(s); assert.equal(r.death, "yes", s); assert.equal(r.crash, "yes", s); }
});
test("what was denied is never noted as true", () => { for (const s of ["nobody died", "no one died in it", "he did not die", "there was no crash", "कोई दुर्घटना नहीं हुई"]) { const r = story(s); assert.notEqual(r.death, "yes", s); assert.notEqual(r.crash, "yes", s); } assert.equal(story("no FIR yet", { known: { crash: true } }).police_told, "no"); });
test("the answer is found inside a sentence", () => { assert.equal(dateIn("it was on the 14th of December 2026"), "14th december 2026"); assert.equal(dateIn("two days ago I think"), "2 days ago"); assert.equal(pieceFor("money", "it was about 3 lakh"), "3 lakh"); assert.equal(pieceFor("money", "between 2 lakh and 3 lakh"), null); assert.equal(pieceFor("int", "he was 52"), "52"); });
test("things they had are heard by their everyday names", () => { const all = make().d; const things = ["bank_account", "life_policy", "pf_member"].map(fact => ({ fact })); assert.ok(all); assert.deepEqual(thingsIn("he had an SBI account and LIC, no PF", things), { yes: ["bank_account", "life_policy"], no: ["pf_member"] }); });

test("nothing counts before the yes", async () => {
  const { d, say } = make(), r = await say("My husband died in a road crash yesterday"); assert.match(r.ask, /right/); assert.equal(d.started, false);
  await say("yes"); assert.equal(d.case.values.death, true); assert.equal(d.case.values.crash_date, "2026-12-23"); assert.equal(d.case.values.hospital, false);
});
test("a correction changes that detail and is read back", async () => { const { d, say } = make(); const r = await say("My husband died in a road crash yesterday", "no it was on 20 December 2026"); assert.ok(r.list.some(x => x[1] === "20 December 2026")); assert.equal(d.started, false); await say("yes"); assert.equal(d.case.values.crash_date, "2026-12-20"); });
test("a date with two readings is always asked", async () => { const { d, say } = make(); const r = await say("there was a car crash on 5/11/2026"); assert.deepEqual(r.options.map(o => o.label), ["5 November 2026", "11 May 2026"]); await say("two", "yes"); assert.equal(d.case.values.crash_date, "2026-05-11"); });
test("it never repeats itself, and moves on after three misses", async () => { const { g, say } = make(); await say("one"); const seen = [g.now.speech]; for (const s of ["banana", "banana", "banana"]) seen.push((await say(s)).speech); assert.equal(new Set(seen).size, 4); assert.match(seen[3], /later/); });
test("it remembers, corrects and starts again", async () => {
  const { d, say } = make(); await say("a death", "what have I told you"); assert.equal((await say("what do you remember")).list[0][0], "Someone died");
  const back = await say("go back"); assert.match(back.ask, /change/); await say("skip"); await say("start again", "yes"); assert.equal(d.started, false); assert.equal(d.told().length, 0);
});
test("a loose match is read back before it counts", async () => { const { d, say } = make(); await say("one"); const r = await say("a broken bone I think"); assert.match(r.ask, /right|\?$/); assert.equal(d.case.values.injury, undefined); await say("yes"); assert.equal(d.case.values.injury, "grievous"); });
test("an answer by touch meanwhile moves the talk along", async () => { const { d, say } = make(); await say("one"); await d.answer("injury", "none"); const r = await say("yes"); assert.match(r.lines[0], /on the page/); assert.equal(d.case.values.own_damage_cover, undefined); });
test("notes from the guide are marked as the guide's, never the model's", async () => { const { d, say } = make(); await say("my father died yesterday"); const by = d.recorder.events.filter(e => e.action === "fact_proposed").map(e => e.owner); assert.ok(by.length && by.every(b => b === "guide")); });
for (const country of ["IN", "US", "CA"]) for (const event of ["one", "two", "three"]) test(`${country}, choice ${event}: every question can be answered in words, to the end`, async () => {
  const { d, g, say } = make(country), says = { date: "12 November 2026", int: "52", money: "3 lakh", months: "4 years", hours: "3 hours" }; if (country !== "IN") says.money = "30000"; await say(event);
  let n = 0; for (; n < 140 && !g.finished; n++) { const q = g.q; await say(g.checking ? "yes" : q?.kind === "things" ? "all of them" : g.yesno ? "yes" : g.menu.length ? "one" : says[q?.type] || "skip"); }
  assert.ok(g.finished || d.case.run.clashes.length, `stuck at ${JSON.stringify(g.q)} after ${n}`); assert.ok(d.told().length > 4);
});

test("to share a paper is not to own shares", () => {
  const get = t => readStory(t, { has: () => true, known: {} }).filter(d => /^shares/.test(d.detail)).map(d => d.detail);
  assert.deepEqual(get("How do I share my father's death certificate?"), []); assert.deepEqual(get("He shares it with my mother."), []); assert.ok(get("My father died and had shares in demat.").includes("shares"));
});
