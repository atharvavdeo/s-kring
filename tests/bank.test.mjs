// The bank rules that start on 1 January 2027, the words people use for bank trouble, and the answers code gives when no AI does.
import assert from "node:assert/strict";
import test from "node:test";
import { runRules } from "../engine/engine.js";
import { nextStep } from "../proxy/script.mjs";
import { readStory } from "../sites/desk/js/story.js";

const of = (values, today, unknowns = []) => id => runRules({ values, unknowns, today }).results.find(r => r.rule === id);
const fraud = { bank_trouble: true, bank_problem: "fraud", fraud_date: "2027-01-18", fraud_told_date: "2027-01-20", fraud_alert_date: "2027-01-18", fraud_amount: 20000, fraud_shared: false, fraud_back: "none", fraud_police: true, fraud_police_date: "2027-01-19", fraud_before: false };
test("money taken in 2027 follows the new rules, and in 2026 the old ones", () => {
  const now = of(fraud, "2027-01-25"); assert.equal(now("FRAUD-2027").state, "likely", JSON.stringify(now("FRAUD-2027"))); assert.equal(now("FRAUD-2027").amount.max, 20000); assert.equal(now("FRAUD-FULL").state, "ruled_out");
  const before = of({ ...fraud, fraud_date: "2026-12-14", fraud_told_date: "2026-12-15", fraud_alert_date: "2026-12-14", fraud_police_date: "2026-12-15" }, "2026-12-23"); assert.equal(before("FRAUD-2027").state, "ruled_out"); assert.equal(before("FRAUD-FULL").state, "likely");
});
test("a person who was tricked in 2027 gets 85% of a small loss, at most ₹25,000", () => {
  const at = more => of({ ...fraud, fraud_shared: true, ...more }, "2027-01-25")("FRAUD-SMALL");
  assert.equal(at({}).state, "likely", JSON.stringify(at({}))); assert.equal(at({}).amount.max, 17000); assert.equal(at({ fraud_amount: 45000 }).amount.max, 25000); assert.equal(at({ fraud_amount: 60000 }).state, "ruled_out");
});
test("the fixed payment shows as possible at once, and as likely when the insurer is known", () => {
  const crash = { crash: true, crash_date: "2026-12-20", injury: "grievous", other_vehicle_involved: true, other_vehicle_known: true, police_told: true }, at = more => of({ ...crash, ...more }, "2026-12-23")("NO-FAULT");
  assert.equal(at({}).state, "possible"); assert.match(at({}).doubts.join(" "), /who insured the vehicle/); assert.ok(at({}).amount_ask.includes("other_insured"));
  assert.equal(at({ other_insured: true }).state, "likely"); assert.equal(at({ other_insured: false }).state, "possible"); assert.match(at({ other_insured: false }).doubts.join(" "), /owner has to pay/);
});
test("bank trouble is read from ordinary words", () => {
  const read = t => Object.fromEntries(readStory(t).map(d => [d.detail, d.said]));
  for (const [t, what] of [["My UPI payment failed on 1 December 2026 but 2000 was cut", "payment"], ["The bank has not returned my property papers, I repaid the loan on 1 October 2026", "loan"], ["Someone took 20,000 from my account", "fraud"], ["My credit card is still not closed", "card"], ["There is a mistake in my credit report", "report"]]) {
    const r = read(t); assert.match(String(r.bank_trouble), /yes/i, t); assert.ok(r.bank_problem, `${t}: ${JSON.stringify(r)}`); assert.match(JSON.stringify(r), new RegExp(what, "i"), t);
  }
  for (const t of ["My father died, his bank account is frozen", "The hospital took a deposit"]) assert.ok(!read(t).bank_trouble, t);
});

// What the assistant's tools gave back, as the runtime sends it.
const tools = ["website_get_case", "website_note_details", "website_open_form", "website_add_policy", "website_make_pdf", "website_explain_result", "palash_vehicle_desk"].map(name => ({ type: "function", function: { name } }));
const did = (name, args, result) => [{ role: "assistant", tool_calls: [{ id: name, type: "function", function: { name, arguments: JSON.stringify(args) } }] }, { role: "tool", tool_call_id: name, content: typeof result === "string" ? result : JSON.stringify(result) }];
const CASE = { country: "India", confirmed: [{ detail: "crash", value: "Yes" }, { detail: "other_vehicle_known", value: "Yes" }, { detail: "crash_date", value: "20 December 2026" }], waiting_for_visitor: [], results: [{ id: "NO-FAULT", title: "Fixed payment, whoever was at fault", state: "possible", amount: "₹2,50,000" }], details_you_can_note: { crash: "Road crash (yes/no)" } };
const step = (say, ...done) => nextStep({ tools, messages: [{ role: "system", content: "rules" }, { role: "user", content: say }, ...did("website_get_case", {}, CASE), ...done.flat()] });
test("without an AI, code still opens a form and makes the summary", () => {
  assert.equal(step("Give me the hit and run claim form").call.name, "website_open_form"); assert.equal(step("How do I fill in this form?").call.name, "website_open_form"); assert.equal(step("make a pdf for my family").call.name, "website_make_pdf");
  for (const words of ["I have my policy as a PDF", "add my health policy", "I have a scanned copy of the policy"]) assert.equal(step(words).call?.name, "website_add_policy", words); for (const words of ["The insurer refused my claim, I have a policy", "My father died, he had a life policy", "I have a health policy"]) assert.notEqual(step(words).call?.name, "website_add_policy", words);
  assert.match(step("make a pdf for my family", did("website_make_pdf", { what: "summary" }, { ok: true, say: "The PDF is on the card in this chat." })).text, /card in this chat/);
});
test("without an AI, the transport office's answer is offered as a detail, and only a yes counts", () => {
  const say = "Ask Gaadi Bhaiya who insured PX 01 AB 4821 on 20 December 2026", yes = "PX 01 AB 4821 (Car). Insured by Kestrel Motor that day.", no = "PX 07 TK 0093 (Goods truck). Kestrel Motor insured it, but not on that day.";
  assert.equal(step(say).call.name, "palash_vehicle_desk");
  assert.deepEqual(step(say, did("palash_vehicle_desk", {}, yes)).call.args.details, [{ detail: "other_insured", said: "yes" }]); assert.deepEqual(step(say, did("palash_vehicle_desk", {}, no)).call.args.details, [{ detail: "other_insured", said: "no" }]);
  // The AI asked for the date, or asked the office, and then code had to take over.
  const later = (...more) => nextStep({ tools, messages: [{ role: "system", content: "rules" }, { role: "user", content: "Ask Gaadi Bhaiya who insures PX 01 AB 4821" }, { role: "assistant", content: "What date did the crash happen?" }, { role: "user", content: "20 December 2026" }, ...did("website_get_case", {}, CASE), ...more] });
  assert.equal(later().call.name, "palash_vehicle_desk"); assert.match(JSON.stringify(later().call.args), /PX 01 AB 4821 on 20 december 2026/i);
  assert.equal(step("yes", did("palash_vehicle_desk", {}, yes)).call.args.details[0].detail, "other_insured");
  assert.equal(step(say, did("palash_vehicle_desk", {}, "I cannot help with that.")).call, undefined);
});
test("plain code still writes the story down when the model stops after opening a list", () => {
  const list = [did("website_show_checklist", { list: "first_hour" }, { ok: true, steps: [{ do: ["Call 112"] }] })], tools2 = [...tools, tools[0] && JSON.parse(JSON.stringify(tools[0]).replace(/website_get_case/g, "website_show_checklist"))];
  const go = say => nextStep({ tools: tools2, messages: [{ role: "system", content: "rules" }, { role: "user", content: say }, ...did("website_get_case", {}, { ...CASE, confirmed: [], results: [] }), ...list.flat()] });
  assert.match(JSON.stringify(go("कल एक कार ने मेरी स्कूटी को टक्कर मारी। मेरा हाथ टूट गया।")), /website_note_details/);
  assert.doesNotMatch(JSON.stringify(go("My friend had an accident just now, what do I do?")), /website_note_details/);
});
