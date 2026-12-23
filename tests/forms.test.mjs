// The form reader and filler. Reading the text of a flat PDF needs a browser, so that part is checked in
// Chrome by tools/test-forms.mjs. Everything else runs here.
import test from "node:test";
import assert from "node:assert/strict";
import { READY, blanksIn, boxName, fillForm, inWords, mailDraft, matchBox, readForm, readyPdf, textPdf } from "../sites/desk/js/forms.js";
import { PDFDocument } from "../sites/desk/pdf/pdf-lib.js";
import { PACKS } from "../engine/packs/index.js";

const V = { name: "Asha Rao", phone: "0000000000", address: "12 Lake Road, Pune", person: "Mohan Rao", crash_date: "20 December 2026", death_date: "21 December 2026", place: "Karve Road", police: "Deccan Police Station", dead: true, age: "52", today: "24 December 2026", refund: "17,000", refund_words: "seventeen thousand" };

test("each box gets the right answer, and nobody's name goes in the wrong place", () => {
  for (const [label, want] of [["Name of the claimant", "Asha Rao"], ["Name of the deceased member", "Mohan Rao"], ["Name of insured", "Mohan Rao"], ["Name of nominee / claimant", "Asha Rao"], ["Date of death", "21 December 2026"], ["Date of accident", "20 December 2026"], ["Mobile No.", "0000000000"], ["Address of the deceased", ""], ["Address", "12 Lake Road, Pune"], ["Address, next line", ""], ["Date", "24 December 2026"], ["Age", "52"], ["Claimant's name and address", "Asha Rao, 12 Lake Road, Pune"], ["Police station", "Deccan Police Station"]]) assert.equal(matchBox(label, V).value, want, label);
});
test("numbers that open an account and signatures are never filled in", () => {
  const all = { ...V, my_policy: "P1" };
  for (const label of ["Account number", "Savings A/c No.", "Aadhaar number of nominee", "PAN", "IFSC code", "Card number", "Signature of the claimant", "Thumb impression", "Customer ID", "For office use only"]) { const b = matchBox(label, all); assert.equal(b.value, "", label); assert.ok(b.how.length > 10, label); }
});
test("a box name sent to the assistant carries no long number and no markup", () => {
  assert.equal(boxName("Savings account 1234 5678 9012 ______"), "Savings account …"); assert.ok(!/[<>{}`]/.test(boxName("<b>{{Name}}</b> `x`"))); assert.ok(boxName("x".repeat(400)).length <= 80);
});
test("blanks in a flat form are found from dots, underscores and colons", () => {
  const at = (str, x, y) => ({ str, x, y, w: str.length * 5, h: 10 });
  const got = blanksIn([at("Name: ________________", 50, 700), at("Date of death ............ Age ........", 50, 670), at("Cause of death:", 50, 640), at("Address: __________________", 50, 610), at("____________________", 50, 590), at("Read this page with care.", 50, 560)], 595);
  assert.deepEqual(got.map(b => b.label), ["Name", "Date of death", "Age", "Cause of death", "Address", "Address, next line"]);
  assert.ok(got.every(b => b.w > 20 && b.x >= 50 && b.x + b.w <= 595));
});
test("amounts in words use lakh and crore", () => { assert.equal(inWords(25000), "twenty-five thousand"); assert.equal(inWords(250000), "two lakh fifty thousand"); assert.equal(inWords(12345678), "one crore twenty-three lakh forty-five thousand six hundred seventy-eight"); });

for (const form of READY) test(`the ready form "${form.name}" has real boxes, and what goes in comes out`, async () => {
  for (const rule of form.rules) assert.ok(PACKS.IN.rules.some(r => r.id === rule), rule);
  const blank = await readyPdf(form, V), r = await readForm(blank, V); assert.ok(r.ok, r.reason); assert.ok(r.boxes.length > 8 && r.boxes.every(b => b.field && b.label && b.how));
  for (const b of r.boxes) if (!b.value) b.value = `t${b.id}`;
  const back = (await PDFDocument.load(await fillForm(blank, r.boxes))).getForm(); for (const b of r.boxes) assert.equal(back.getTextField(b.field).getText(), b.value, b.label);
});
test("a file that is not a usable form is refused with a plain reason", async () => {
  assert.match((await readForm(new TextEncoder().encode("hello"))).reason, /not a PDF/); assert.match((await readForm(new TextEncoder().encode("%PDF-1.7 broken"))).reason, /could not be read|no empty boxes|picture/); assert.match((await readForm(new Uint8Array(16 * 1024 * 1024))).reason, /15 MB/);
});
test("a letter becomes a PDF, and the email draft carries it without an address", async () => {
  const pdf = await textPdf(["Dear Sir or Madam,\n₹5,000 is due.\n" + "A long line of words. ".repeat(300)], "Letter"); assert.ok((await PDFDocument.load(pdf)).getPageCount() > 1);
  const draft = mailDraft({ subject: "Claim\r\nBcc: x@example.com", text: "Hello", name: "a b.pdf", bytes: pdf }), top = draft.split("\r\n\r\n")[0];
  assert.match(top, /^To: \r\n/); assert.match(top, /X-Unsent: 1/); assert.ok(!/^Bcc:/m.test(top), "a line break cannot add a header");
  const body = draft.split('filename="a-b.pdf"\r\n\r\n')[1].split("\r\n--")[0]; assert.deepEqual(new Uint8Array(Buffer.from(body, "base64")), new Uint8Array(pdf));
});
