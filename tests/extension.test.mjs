// The extension's decisions, without a browser. tools/test-extension.mjs runs it in Chrome.
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { DETAILS, blocked, place, plan, shape } from "../extension/lib/details.js";
import { checked, choose, cover, readJson } from "../extension/lib/read.js";
const box = (label, more = {}) => ({ at: 0, label, name: "", type: "text", autocomplete: "", hint: "", max: -1, value: "", ...more });

test("common labels find the right detail", () => {
  for (const [label, id] of [["Full name", "name"], ["Name of Insured", "name"], ["Mobile number*", "phone"], ["E-mail ID", "email"], ["Policy No.", "my_policy"], ["Vehicle Registration Number", "my_vehicle"], ["Driver's name", "driver"], ["Name of the deceased", "person"], ["Patient Name", "person"], ["Date of accident", "crash_date"], ["Date of Death", "death_date"], ["Place of accident", "place"], ["Other vehicle number", "other_vehicle"], ["FIR number", "police"], ["How did the accident happen?", "story"], ["Narrate the circumstances", "story"], ["Driving Licence Number", "licence"], ["Estimated repair cost", "repair_cost"]]) assert.equal(place(box(label)), id, label);
});
test("other people's names and bank details are never taken for yours", () => { for (const l of ["Nominee name", "Bank name", "Hospital name", "Father's name", "Insurance company name", "Branch name", "User name"]) assert.notEqual(place(box(l)), "name", l); for (const l of ["Nominee mobile", "Hospital address", "Third party vehicle number", "Garage phone"]) assert.ok(!["phone", "address", "my_vehicle"].includes(place(box(l))), l); });
test("secrets, ID numbers and consent boxes are blocked, even when the model or the page asks", () => {
  for (const [l, more] of [["Password", { type: "password" }], ["Enter OTP"], ["Aadhaar number"], ["PAN"], ["Card number"], ["CVV"], ["Bank account number"], ["IFSC"], ["UPI ID"], ["I agree", { type: "checkbox" }], ["Captcha"], ["Upload FIR", { type: "file" }], ["Name on card", { autocomplete: "cc-name" }]]) { assert.ok(blocked(box(l, more)), l); assert.equal(plan([box(l, more)], { name: "A" }, { 0: "name" }).rows.length, 0, l); }
});
test("values take the shape the box needs", () => {
  assert.equal(shape("crash_date", "2026-12-20", box("", { type: "date" })), "2026-12-20"); assert.equal(shape("crash_date", "2026-12-20", box("")), "20/12/2026");
  assert.equal(shape("crash_date", "2026-12-20", box("", { hint: "MM/DD/YYYY" })), "12/20/2026"); assert.equal(shape("crash_date", "yesterday", box("")), "");
  assert.equal(shape("repair_cost", "₹85,000", box("", { type: "number" })), "85000"); assert.equal(shape("address", "Pune", box("", { type: "select", options: ["Mumbai"] })), "");
});
test("a guess is not ticked, a filled box is left alone, and one detail is ticked once", () => {
  const p = plan([box("Station informed", { at: 0 }), box("Full name", { at: 1, value: "filled" }), box("Mobile", { at: 2 }), box("Alternate mobile", { at: 3 })], { police: "Hadapsar", name: "A", phone: "1" }, { 0: "police" });
  assert.deepEqual(p.rows.map(r => [r.at, r.sure]), [[0, false], [2, true], [3, false]]);
});
test("a claim form's plain words are understood, and a second box that says your is ticked too", () => {
  for (const [label, id] of [["Date it happened Needed", "crash_date"], ["How it happened Needed", "story"], ["Where it happened Needed", "place"], ["How the accident occurred", "story"]]) assert.equal(place(box(label)), id, label);
  const p = plan([box("Mobile number", { at: 0 }), box("Your mobile number Needed", { at: 1 }), box("Another mobile", { at: 2 })], { phone: "1" });
  assert.deepEqual(p.rows.map(r => r.sure), [true, true, false]);
});
test("numbers that identify a person are covered", () => {
  const t = cover("Call 98765 43210 or +91 9876543210, a.b@c.in, PAN ABCDE1234F, Aadhaar 1234 5678 9012, a/c 123456789012, MH 12 AB 4821. Limit ₹7,50,000 within 48 hours.");
  assert.doesNotMatch(t, /98765|a\.b@|ABCDE1234F|5678|4821/); assert.match(t, /₹7,50,000 within 48 hours/);
});
test("a point without its words on the page, or with a changed number, is dropped", () => {
  const page = "You must tell us within 48 hours of the accident.\nWe do not pay for tyres.";
  const r = checked([{ say: "Tell them within 48 hours.", quote: "tell us within 48  hours of the accident" }, { say: "You have 72 hours.", quote: "You must tell us within 48 hours" }, { say: "Your claim is approved.", quote: "Your claim is approved for you" }, { say: "x" }, null], page);
  assert.deepEqual([r.ok.length, r.left_out], [1, 4]);
});
test("a long page keeps the parts about claims", () => { const t = choose(`${"Nice weather and a photo of a car.\n".repeat(3000)}Claims must reach us within 30 days.\n${"More filler text here.\n".repeat(3000)}`, 5000); assert.ok(t.length <= 5000); assert.match(t, /within 30 days/); });
test("a reply with words around its JSON is read, and rubbish is not", () => { assert.deepEqual(readJson('Sure: {"a":1} ok'), { a: 1 }); assert.equal(readJson("no"), null); });
test("permissions stay narrow, and the fixed id is the one the service allows", async () => {
  const m = JSON.parse(await readFile(new URL("../extension/manifest.json", import.meta.url), "utf8"));
  assert.deepEqual(m.permissions, ["activeTab", "scripting", "sidePanel", "storage"]); assert.equal(m.content_scripts, undefined); assert.ok(m.host_permissions.every(h => !/\*:\/\/\*|<all_urls>|https?:\/\/\*/.test(h)));
  const id = [...createHash("sha256").update(Buffer.from(m.key, "base64")).digest("hex").slice(0, 32)].map(c => String.fromCharCode(97 + parseInt(c, 16))).join("");
  assert.match(await readFile(new URL("../proxy/dev.mjs", import.meta.url), "utf8"), new RegExp(id)); assert.equal(new Set(DETAILS.map(d => d.id)).size, DETAILS.length);
});
