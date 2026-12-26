// Choosing a new policy: reading insurers' published price charts, reading what was asked for, and the list that comes out.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { ageOf, chartsOf, collect, entryAge, owner, readCharts, settle, shelf, sumOf } from "../register/shop.mjs";
import { priceFor, readShop, shop, setPrice, partOf } from "../sites/desk/js/shop.js";
import { Desk } from "../sites/desk/js/desk.js";
import { wantsNew } from "../sites/desk/js/story.js";
import { nextStep } from "../proxy/script.mjs";

const { insurers } = JSON.parse(readFileSync(new URL("../register/data/insurers.json", import.meta.url)));
const TABLE = `Zone B
Age (in years)/ Sum Insured | 5 Lakh | 7.5 Lakh | 10 Lakh
91 Days - 17 | 4,000 | 4,400 | 4,900
18 - 35 | 6,000 | 6,600 | 7,400
36 - 60 | 9,000 | 9,900 | 11,000
61+ | 20,000 | 22,000 | 25,000`;
const read = q => readShop(q, { insurers });

test("ages and amounts in a chart are read in the ways insurers write them", () => {
  for (const [say, from, to] of [["91 Days – 17", 0, 17], ["18 -34", 18, 34], ["[26-35]", 26, 35], ["<26 years", 0, 25], ["Upto 20 Yrs", 0, 20], ["Above 65", 66, 120], ["96+ Years", 96, 120], ["3m-35", 0, 35], ["80 and above", 80, 120], ["50", 50, 50]]) assert.deepEqual(ageOf(say), { from, to }, say);
  for (const say of ["10 Lakh", "Zone 1", "35-18", "6,752"]) assert.equal(ageOf(say), null, say);
  assert.deepEqual(["7.5 Lakh", "10L", "1Cr", "Rs.4 lakhs", "5,00,000", "50,00,000/-", "6,752"].map(sumOf), [750000, 1000000, 10000000, 400000, 500000, 5000000, null]);
});
test("a clear chart is read with its zone", () => {
  const [c, ...more] = readCharts(TABLE, "Premium Chart"); assert.equal(more.length, 0);
  assert.equal(c.zone, "Zone B"); assert.deepEqual(c.sums, [500000, 750000, 1000000]); assert.deepEqual(c.bands[1], { from: 18, to: 35, pay: [6000, 6600, 7400] });
});
test("a chart that is not the plain price for one adult for one year is left out", () => {
  for (const title of ["2 Year Premium Chart", "Optional Cover – Cancer", "Premium after discount"]) assert.equal(readCharts(TABLE, title).length, 0, title);
  assert.equal(readCharts(TABLE.replace("Zone B", "2A - Zone B")).length, 0, "a family of two adults");
  assert.equal(readCharts(TABLE.replace("Zone B", "Deductible Rs. 3,00,000")).length, 0, "a top-up");
  assert.equal(readCharts(TABLE.replace("Age (in years)/ Sum Insured", "Family Size | Age (in years)").replace(/^(91|18|36|61)/gm, "2A | $1")).length, 0, "rows for a family");
});
test("a chart with a damaged row is left out, not repaired", () => {
  assert.equal(readCharts(TABLE.replace("18 - 35 | 6,000 | 6,600 | 7,400\n", "")).length, 0, "an age is missing");
  assert.equal(readCharts(TABLE.replace("6,600", "5,600")).length, 0, "more cover costs less");
  assert.equal(readCharts(TABLE.replace("20,000 | 22,000 | 25,000", "2,000 | 2,200 | 2,500")).length, 0, "old people pay less");
});
test("a chart with ages across the top is read, two zones side by side, and only its yearly part", () => {
  const ages = "Age Band/SI | 0-17 | 18-30 | 31-45 | 46-60 | >60", half = (z, k) => ages + "\n" + [["5 Lakh", 3000, 5000, 7000, 11000, 20000], ["10 Lakh", 4000, 6000, 8000, 13000, 24000], ["15 Lakh", 5000, 7000, 9000, 15000, 28000]].map(r => r.map((x, i) => i ? x * k : x).join(" | ")).join("\n"), side = (a, b) => a.split("\n").map((l, i) => `${l} | ${b.split("\n")[i]}`).join("\n");
  const text = `Basic Plan- Annual Premium | Basic Plan- Annual Premium\nPremium - Zone 1 - Delhi | Premium - Zone 2 - Rest of India\n${side(half(1, 2), half(2, 1))}\nBasic Plan- Half Yearly Premium | Basic Plan- Half Yearly Premium\nPremium - Zone 1 - Delhi | Premium - Zone 2 - Rest of India\n${side(half(1, 1.1), half(2, 0.6))}`;
  const got = readCharts(text, "Premium"); assert.deepEqual(got.map(c => [c.plan, c.zone, c.sums.length, c.bands[1].pay[0]]), [["Basic", "Zone 1", 3, 10000], ["Basic", "Zone 2", 3, 5000]]);
  assert.equal(readCharts(half(1, 1), "").length, 0, "nothing says that it is for a year"); assert.equal(readCharts(`Primary member, per annum\n${half(1, 1)}`, "").length, 0, "other members pay another price");
});
test("charts that contradict each other are both dropped", () => {
  const [a] = readCharts(TABLE), [b] = readCharts(TABLE.replace("6,000", "6,100")); assert.equal(settle([a, b]).length, 0); assert.equal(settle([a, { ...a }]).length, 1);
});
test("a price list printed in a rider's brochure goes to the policy it names", () => {
  const list = [{ uin: "A", name: "my:Optima Secure", insurer: "h" }, { uin: "B", name: "Easy Health", insurer: "h" }], rider = { uin: "R", name: "Serious Illness Booster", insurer: "h" };
  assert.equal(owner({ title: "my: Optima Secure - Optima Lite Gross Premium - Tier 1" }, rider, list), "A"); assert.equal(owner({ title: "Gross Premium" }, rider, list), null);
});
test("the collector stops at the end of a chart and keeps old prices when a request fails", async () => {
  const uin = "TATHLIP24113V012324", clause = (id, text) => ({ clause_id: id, text, heading: "Premium Chart", pages: [7], document: "brochure", source_url: "https://example.org/b.pdf", product: { uin } }), asked = [];
  const pages = { 10: clause(10, TABLE), 11: clause(11, TABLE.replace("Zone B", "Zone C").replace("6,000", "5,000")), 12: clause(12, "Exclusions") }, source = { charts: async () => ({ results: [{ clause_id: 10, heading: "Premium Chart", snippet: "", document: "brochure" }] }), clause: async id => { asked.push(id); return pages[id] || null; } };
  const got = await chartsOf(uin, source, "2026-12-26"); assert.deepEqual(got.map(c => c.zone), ["Zone B", "Zone C"]); assert.deepEqual(asked, [10, 11, 12, 9]); assert.equal(got[0].source, "https://example.org/b.pdf");
  const policies = { [uin]: { uin, name: "Supercharge", insurer: "tata-aig-general-insurance", category: "health-indemnity", facts: {} } }, r = await collect({ policies, source: { charts: async () => { throw new Error("down"); } }, before: { charts: { [uin]: got }, asked: { [uin]: "2026-12-01" } }, today: "2026-12-26" });
  assert.equal(r.failed.length, 1); assert.equal(r.page.policies[0].charts.length, 2);
});
test("entry ages", () => {
  for (const [say, want] of [["18 to 65 years", [18, 65]], ["91 days onwards; no maximum entry age restriction", [0, 120]], ["18 years to lifetime (adults); 3 months to 30 years (dependent children)", [0, 120]], ["Adults 18 to 65 years; children 91 days to 25 years", [0, 65]], ["As per base plan", null]]) assert.deepEqual(entryAge(say), want && { from: want[0], to: want[1] }, say);
});

test("a request is read from free words, with spelling mistakes and in Hindi", () => {
  const tata = ["tata-aig-general-insurance", "acko-general-insurance"];
  for (const q of ["this is my budged 12k, find me policies in india from tata agi and acko only", "My budget is 12,000 a year. Tata AIG or Acko health policies", "मेरा बजट 12000 रुपये है, टाटा एआईजी और एको की हेल्थ पॉलिसी बताओ"]) { const r = read(q); assert.deepEqual(r.insurers, tata, q); assert.equal(r.budget, 12000, q); assert.equal(r.cover, null, q); }
  const f = read("health cover of 10 lakh for me 34, wife 31 and son 4, under 25k"); assert.deepEqual([f.kind, f.ages, f.budget, f.cover], ["health", [34, 31, 4], 25000, 1000000]);
  const t = read("term plan hdfc and lic 50 lakh cover for 35 year old under 1000 a month"); assert.deepEqual([t.kind, t.insurers, t.ages, t.budget, t.cover], ["term", ["hdfc-life-insurance", "lic"], [35], 12000, 5000000]);
  for (const [q, ages] of [["मेरा बजट 12000 रुपये है, उम्र 34, टाटा एआईजी की हेल्थ पॉलिसी", [34]], ["पिता 62 और माता 58 के लिए हेल्थ बीमा, 10 लाख", [62, 58]], ["34 साल, 10 लाख का हेल्थ बीमा", [34]], ["வயது 40, மருத்துவ காப்பீடு", [40]]]) assert.deepEqual(read(q).ages, ages, q);
  assert.deepEqual(read("term plan from tata").insurers, ["tata-aia-life-insurance"]); assert.deepEqual(read("I care about cost, i want health insurance").insurers, []);
});
test("the words of a claim are not a wish to buy", () => {
  for (const q of ["find me the best health insurance under 15000", "I want to buy a policy", "suggest term insurance", "find insurance for my wife and me", "I want a policy for her, budget 20000"]) assert.equal(wantsNew(q), true, q);
  for (const q of ["My father died and he had a policy with LIC", "the insurer refused my claim", "I lost my policy", "I am looking for an old policy. It was called LIC something Anand.", "I want to add my wife and her policies."]) assert.equal(wantsNew(q), false, q);
});
const chart = (zone, pay, plan = null) => ({ zone, plan, sums: [500000, 1000000], bands: [{ from: 0, to: 17, pay: [pay / 2, pay] }, { from: 18, to: 120, pay: [pay, pay * 2] }], page: 3, source: "https://example.org/a.pdf", seen: "2026-12-26" });
test("prices are added up for each person, by city, for the cover asked for", () => {
  const p = priceFor([chart("Zone A", 8000), chart("Zone B", 6000)], [34, 31, 4], 700000); assert.deepEqual([p.cover, p.from, p.to, p.where, p.people], [1000000, 30000, 40000, null, 3]);
  assert.equal(priceFor([chart("Zone A", 8000)], [34], 500000).where, "Zone A"); assert.equal(priceFor([chart("Zone A", 8000)], [34], 5000000), null); assert.equal(priceFor([chart("Zone A", 8000)], [], 500000), null);
  assert.equal(priceFor([chart("Zone A", 8000, "Gold"), chart("Zone A", 7000, "Silver")], [34], 500000).plan, "Silver");
});
test("the list is filtered and sorted by facts", () => {
  const row = (uin, name, more = {}) => ({ uin, name, insurer: "acko-general-insurance", category: "health-indemnity", ...more }), rows = [row("ACKHLIP22001V012122", "Same"), row("ACKHLIP25001V022425", "Same"), row("X1", "Dear", { charts: [chart("Zone A", 20000)] }), row("X2", "Fits", { charts: [chart("Zone A", 8000)] }), row("X3", "Young only", { entry: { from: 18, to: 30 } }), row("X4", "Specially Abled Cover"), row("X5", "Elders", { category: "health-senior" }), row("X6", "A car", { category: "motor-car" })];
  const r = shop(read("health insurance, I am 34, budget 10000, 5 lakh"), { rows, insurers }); assert.deepEqual(r.list.map(p => p.uin), ["X2", "ACKHLIP25001V022425", "X1"]); assert.deepEqual(r.list.map(p => p.budget), ["within", null, "over"]);
  assert.deepEqual(shop(read("health insurance from lic and acko"), { rows, insurers }).none, []); assert.ok(shop(read("health insurance for a disabled person"), { rows, insurers }).list.some(p => p.uin === "X4"));
});
test("a follow-up narrows the last list, and a new request starts again", async () => {
  const desk = new Desk({ today: "2026-12-26", load: async f => JSON.parse(readFileSync(new URL(`../sites/desk/data/${f}`, import.meta.url))) });
  await desk.shopFor("my budget is 12000, health policies from tata aig and acko only"); assert.equal(desk.shopBrief().ask_next, "How old is each person who should be covered?"); assert.match(desk.shopBrief().policies[0].price, /by age/); assert.ok(desk.shopping.priced > 0);
  await desk.shopFor("34"); assert.deepEqual(desk.shopping.ask.ages, [34]); assert.equal(desk.shopping.ask.budget, 12000); assert.ok(desk.shopping.list.every(p => /^(tata-aig|acko)/.test(p.insurer)));
  await desk.shopFor("only acko"); assert.ok(desk.shopping.list.length && desk.shopping.list.every(p => p.insurer === "acko-general-insurance"));
  await desk.shopFor("health insurance for my parents, 62 and 58"); assert.deepEqual(desk.shopping.ask.insurers, []); assert.equal(desk.shopping.ask.budget, null);
  const said = JSON.stringify(desk.shopBrief().policies); assert.ok(!/\b(best|recommend|you should buy)\b/i.test(said)); assert.equal(desk.state().comparing_new_policies, true);
});
test("the published data holds real, dated prices and no guesses", () => {
  const { policies } = JSON.parse(readFileSync(new URL("../register/data/shop.json", import.meta.url))), priced = policies.filter(p => p.charts); assert.ok(policies.length > 700, `${policies.length} policies`); assert.ok(priced.length >= 12, `${priced.length} with a price`);
  for (const p of priced) for (const c of p.charts) { assert.match(c.source, /^https:\/\//, p.uin); assert.match(c.seen, /^\d{4}-\d\d-\d\d$/); assert.ok(c.page > 0, p.uin); }
  assert.ok(priced.some(p => p.insurer === "tata-aig-general-insurance"));
});
test("the stand-in for the model compares too, and never picks", () => {
  const tools = ["website_get_case", "website_note_details", "website_compare_new_policies"].map(name => ({ function: { name, parameters: { properties: {} } } })), state = { country: "India", details_you_can_note: [{}], confirmed: [], results: [], next_question: null }, done = (name, result, id) => [{ role: "assistant", tool_calls: [{ id, function: { name, arguments: "{}" } }] }, { role: "tool", tool_call_id: id, name, content: JSON.stringify(result) }];
  const ask = [{ role: "user", content: "this is my budged 12k, find me policies in india from tata agi and acko only" }], first = nextStep({ messages: [...ask, ...done("website_get_case", state, "a")], tools }); assert.equal(first.call.name, "website_compare_new_policies");
  const last = nextStep({ messages: [...ask, ...done("website_get_case", state, "a"), ...done("website_compare_new_policies", { ok: true, policies: [{ name: "Plan A", insurer: "Acko", price: "₹5,000 a year for ₹5,00,000 of cover", budget: "Fits the budget" }], with_a_known_price: 1, ask_next: "How old is each person who should be covered?" }, "b")], tools });
  assert.match(last.text, /Plan A[\s\S]*₹5,000[\s\S]*Fits the budget/); assert.match(last.text, /not advice/); assert.ok(!/\bbest\b/i.test(last.text));
  const more = nextStep({ messages: [{ role: "user", content: "34" }, ...done("website_get_case", { ...state, comparing_new_policies: true }, "a")], tools }); assert.equal(more.call.name, "website_compare_new_policies");
});
test("cars and two-wheelers: every insurer once, and the price that the government sets", async () => {
  const load = async f => JSON.parse(readFileSync(new URL(`../sites/desk/data/${f}`, import.meta.url))), desk = new Desk({ today: "2026-12-26", load });
  await desk.shopFor("car insurance"); const s = desk.shopping, names = s.list.map(p => p.insurer); assert.equal(new Set(names).size, names.length); assert.ok(names.length >= 23, `${names.length} insurers`);
  for (const slug of ["zuno-general-insurance", "liberty-general-insurance", "generali-central-insurance", "new-india-assurance"]) assert.ok(names.includes(slug), slug);
  assert.deepEqual(desk.shopBrief().not_in_our_list, ["Kshema General Insurance", "Shriram General Insurance"]); assert.ok(!s.list.some(p => /trade|warranty|^emergency/i.test(p.name)));
  await desk.shopFor("1197 cc, with zero dep"); assert.equal(desk.shopping.kind, "car"); assert.match(desk.shopBrief().third_party_price, /₹3,416 a year/); assert.ok(desk.shopping.list[0].has.includes("wear")); assert.equal(desk.shopping.ask.budget, null);
  await desk.shopFor("only acko"); assert.ok(desk.shopping.list.every(p => p.insurer === "acko-general-insurance")); assert.deepEqual(desk.shopping.ask.vehicle.size, { cc: 1197 });
  assert.ok(!/\b(best|recommend|you should buy)\b/i.test(JSON.stringify(desk.shopBrief())));
});
test("the size of an engine is not a budget, and it tells a car from a bike", () => {
  const f = read("my creta 1497cc, 12k a year"); assert.deepEqual([f.kind, f.vehicle.size, f.budget], ["car", { cc: 1497 }, 12000]); assert.equal(read("150 cc, third party only").kind, "bike"); assert.equal(read("मेरी कार का बीमा 1197 cc").kind, "car"); assert.equal(read("scooter 125cc insurance third party").vehicle.part, "third");
});
test("the set prices are the ones in the rules, at the edges too", () => {
  for (const [kind, size, year, whole] of [["car", { cc: 1000 }, 2094, 6521], ["car", { cc: 1001 }, 3416, 10640], ["car", { cc: 1501 }, 7897, 24596], ["car", { kw: 30 }, 1780, 5543], ["car", { kw: 66 }, 6712, 20907], ["bike", { cc: 75 }, 538, 2901], ["bike", { cc: 350 }, 1366, 7365], ["bike", { cc: 351 }, 2804, 15117], ["bike", { kw: 7 }, 607, 3273]]) { const p = setPrice(kind, size); assert.deepEqual([p.year, p.whole], [year, whole]); }
  assert.equal(partOf("Private Car Package Policy with Addons"), "full"); assert.equal(partOf("Stand-Alone Own Damage Private Car Policy"), "own"); assert.equal(partOf("Private Car Liability Only"), "third"); assert.equal(partOf("Bundled Auto Secure (1 Year term for Own Damage & 3 Years for Third Party)"), "full");
});
test("a published table that is not read is linked, never turned into a price", async () => {
  const desk = new Desk({ today: "2026-12-26", load: async f => JSON.parse(readFileSync(new URL(`../sites/desk/data/${f}`, import.meta.url))) }); await desk.shopFor("accident cover");
  const p = desk.shopping.list[0]; assert.match(p.table.source, /^https:/); assert.ok(p.table.page > 0); assert.equal(p.price, null); assert.match(desk.shopBrief().policies[0].price, /publishes a price table/);
  assert.equal(read("home insurance").kind, "home"); assert.equal(read("daily hospital cash").kind, "cash"); assert.equal(read("stuck in hospital, health insurance").kind, "health");
});
