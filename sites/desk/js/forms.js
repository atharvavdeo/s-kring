// Reads a PDF form, finds its boxes, says how to fill each one, and fills it. All of it runs in the
// browser: the PDF is never sent anywhere. Code matches a box to an answer. The person checks every box.
import { show } from "../engine/dates.js";

// ---- what we already know, in the words a form wants
const SMALL = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"], TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const under100 = n => n < 20 ? SMALL[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? `-${SMALL[n % 10]}` : ""}`;
export function inWords(n) {
  const out = []; for (const [size, word] of [[1e7, "crore"], [1e5, "lakh"], [1e3, "thousand"], [100, "hundred"]]) { const k = Math.floor(n / size); if (k) out.push(`${k > 99 ? inWords(k) : under100(k)} ${word}`); n %= size; }
  if (n) out.push(under100(n)); return out.join(" ");
}
export function valuesOf(desk) {
  const v = desk.case.values, d = desk.details, day = f => v[f] ? show(v[f]) : "", refund = desk.case.run?.results?.find(r => r.rule === "FRAUD-SMALL")?.amount?.min;
  const c = desk.coverFor?.(), p = c?.values || {};
  return { name: d.name, phone: d.phone, address: d.address, person: d.person, place: d.place, police: d.police, my_vehicle: d.my_vehicle || p.vehicle, other_vehicle: d.other_vehicle, my_policy: d.my_policy || p.policy_no, insurer: p.insurer, plan: p.plan, sum: p.sum ? p.sum.toLocaleString("en-IN") : "", member_no: p.member_no, period: p.start && p.end ? `${show(p.start)} to ${show(p.end)}` : "", today: show(desk.today),
    death_date: day("death_date"), crash_date: day("crash_date"), fraud_date: day("fraud_date"), pay_date: day("pay_date"), age: v.age_at_death ? String(v.age_at_death) : "", cause: v.death_cause ? desk.say("death_cause", v.death_cause) : "", dead: !!v.death, refund: refund ? refund.toLocaleString("en-IN") : "", refund_words: refund ? inWords(refund) : "" };
}

// ---- which box wants what. The first line that fits wins.
const OTHER = /deceased|dead\b|died|insured|member|injured|victim|patient|depositor/i;
const BOXES = [
  [/signature|thumb|^sign\b/i, null, "Leave it empty. Sign by hand after you print it."],
  [/office use|for (?:bank|branch|official) use|seal\b|stamp\b/i, null, "Leave it empty. The office fills this in."],
  [/aadhaar|\bpan\b|pekrn/i, null, "Type it yourself, from the card."],
  [/ifsc|micr/i, null, "Type it yourself. It is on the cheque leaf and the first page of the passbook."],
  [/(?:account|a\/c|card) ?(?:\/ ?card )?(?:no|number)|account.{0,12}card/i, null, "Type it yourself, from the passbook or the card statement."],
  [/customer id|identification code|\bcif\b/i, null, "Type it yourself. It is on the passbook or in the bank's app."],
  [/e-?mail/i, null, "Type your email address."],
  [/date of birth|\bdob\b|birth/i, null, "Use the date on the Aadhaar card or the birth certificate."],
  [/date of (?:the )?death|died on|death.{0,10}date/i, "death_date", "Copy it from the death certificate."],
  [/(?:date|time).{0,24}(?:accident|occurrence|loss)|accident.{0,20}date/i, "crash_date", "Copy it from the police report."],
  [/date of (?:the )?(?:transaction|fraud|debit)/i, "fraud_date", "Copy it from the bank's message."],
  [/(?:reference|complaint|acknowledg\w+|fir|report).{0,14}(?:no|number)/i, null, "Copy the number from the message or the receipt."],
  [/policy.{0,8}(?:no|number)|certificate.{0,8}(?:no|number)/i, "my_policy", "Copy it from the first page of the policy."],
  [/(?:member|health card|card|uhid|customer).{0,6}(?:id\b|no\b|number)/i, "member_no", "Copy it from the health card."],
  [/period of (?:insurance|cover)|policy period/i, "period", "Copy both dates from the first page of the policy."],
  [/sum (?:insured|assured)|\bidv\b/i, "sum", "Copy it from the first page of the policy."],
  [/name of (?:the )?(?:insurer|insurance company)|insurance company|^insurer\b/i, "insurer", "Write the company's full name, as on the policy."],
  [/(?:name of (?:the )?)?(?:policy|plan|product) name|name of (?:the )?(?:policy|plan|product)\b/i, "plan", "Copy it from the first page of the policy."],
  [/(?:vehicle|registration).{0,10}(?:no|number)/i, "my_vehicle", "Copy it from the number plate or the RC."],
  [/police station/i, "police", "The police station where the accident was reported."],
  [/hospital|medical officer|doctor/i, null, "Copy the name and address from the hospital bill."],
  [/place.{0,20}(?:accident|occurrence|death)|where.{0,20}accident/i, "place", "Name the road, the area and the town."],
  [/cause of (?:the )?death/i, "cause", "Use the words of the death certificate or the post-mortem report."],
  [/nature of injur|injuries/i, null, "Use the doctor's own words, from the hospital papers."],
  [/occupation|profession/i, null, "Write the work they did, such as driver or farmer."],
  [/relation/i, null, "Say how you are related, such as wife, son or mother."],
  [/^age\b|\bage\b.{0,12}(?:years|death|$)/i, "age", "The age in full years, on the day it happened."],
  [/^sex\b|gender/i, null, "Copy it from the Aadhaar card."],
  [/in words|rupees/i, "refund_words", "Write the same amount in words."],
  [/amount|₹|\brs\b/i, "refund", "Write the amount in digits, as in the letter you were sent."],
  [/advice|letter dated/i, null, "Use the date on the letter from the bank."],
  [/father|husband|son.{0,3}(?:,|\/| ).{0,14}(?:daughter|widow|wife)/i, null, "Write the full name, as on the Aadhaar card."],
  [/bank name|name of (?:the )?bank|^bank\b/i, null, "Write the bank's full name."], [/branch/i, null, "It is on the first page of the passbook."],
  [/mobile|phone|contact|telephone/i, "phone", "Use a number that you answer."],
  [/address|residing|resident/i, "address", "Write it as on your Aadhaar card."],
  [/name/i, "name", "Write the full name, as on the Aadhaar card."],
  [/^dated?\b/i, "today", "Use the day you sign."], [/^place\b/i, null, "Write the town where you sign."],
];
export function matchBox(label, values = {}) {
  const t = String(label); if (/, next line$/.test(t)) return { key: null, value: "", how: "Use this line if the one above is full." };
  // One box that asks for two or three things.
  const parts = (...keys) => keys.map(k => values[k]).filter(Boolean).join(", "), theirs = OTHER.test(t) && !/claimant|applicant|nominee/i.test(t);
  if (/name and father/i.test(t)) return { key: null, value: "", how: "Write both names in full, as on the Aadhaar card." };
  if (/name.{0,20}address/i.test(t) && !/police|hospital|bank|doctor/i.test(t)) return { key: null, value: theirs ? "" : parts("name", "address"), how: "Write the full name, then the address." };
  if (/accident/i.test(t) && /date|time/i.test(t) && /place/i.test(t)) return { key: null, value: parts("crash_date", "place"), how: "Write the day, the hour, the road and the town." };
  const [, key, how] = BOXES.find(([re]) => re.test(t)) || [, null, "Read the words beside it, and leave it empty if it does not fit you."];
  if (key === "name" && theirs) return { key: "person", value: values.person || "", how };
  if (key === "address" && theirs) return { key: null, value: "", how: "Write their address, as on the Aadhaar card." };
  if (key === "age" && !values.dead) return { key: null, value: "", how };
  return { key, value: key && values[key] || "", how };
}
// The name of a box goes to the assistant, so long numbers are taken out of it first.
export const boxName = s => String(s || "").replace(/[_.…]{3,}/g, " ").replace(/\d[\d\s-]{5,}\d/g, "…").replace(/[<>{}[\]`|]/g, " ").replace(/\s+/g, " ").replace(/^[\s:;,.()*-]+|[\s:;,(*-]+$/g, "").trim().slice(0, 80);

// ---- a form without real boxes: find the dotted lines, the underscores and the labels that end in a colon
const BLANK = /_{3,}|\.{5,}|…{2,}/g;
export function blanksIn(items, width) {
  const lines = [], out = [];
  for (const i of items.filter(i => i.str.trim()).sort((a, b) => b.y - a.y || a.x - b.x)) { const line = lines.find(l => Math.abs(l.y - i.y) < 3); if (line) line.items.push(i); else lines.push({ y: i.y, items: [i] }); }
  for (const l of lines) {
    l.items.sort((a, b) => a.x - b.x); let before = "";
    l.items.forEach((i, n) => {
      const each = i.w / Math.max(1, i.str.length), next = l.items[n + 1]; let at = 0;
      for (const m of i.str.matchAll(BLANK)) { before += i.str.slice(at, m.index); at = m.index + m[0].length; const last = out.at(-1), x = i.x + each * m.index, w = each * m[0].length; if (last && last.y === i.y && x - (last.x + last.w) < 6 && !before.trim()) { last.w = x + w - last.x; continue; } out.push({ label: before, after: i.str.slice(at).replace(BLANK, "").trim() || next?.str || "", x, y: i.y, w, h: i.h }); before = ""; }
      before += ` ${i.str.slice(at)}`;
      const end = i.x + i.w, room = (next ? next.x : width - 40) - end;
      if (/[:：]\s*$/.test(i.str) && room > 60 && !(next && new RegExp(`^\\s*(?:${BLANK.source})`).test(next.str))) { out.push({ label: before, after: "", x: end + 6, y: i.y, w: room - 12, h: i.h }); before = ""; }
    });
  }
  // A blank with no words before it, such as the second line of an address, belongs to the line above.
  return out.map((b, n) => ({ ...b, label: boxName(b.label.split(/[.;]\s+(?=[A-Z])/).at(-1)) || boxName(/^\(.+\)/.test(b.after) ? b.after : "") || (out[n - 1] && boxName(out[n - 1].label) ? `${boxName(out[n - 1].label)}, next line` : "") })).filter(b => b.label);
}

// ---- reading and filling
let libs; const tools = () => libs ||= import("../pdf/pdf-lib.js");
async function textItems(bytes) {
  // The reader runs in the page itself, so it needs no worker and no extra permission.
  globalThis.pdfjsWorker ||= await import("../pdf/read-work.js"); const { getDocument } = await import("../pdf/read.js");
  const doc = await getDocument({ data: bytes.slice(), isEvalSupported: false, useSystemFonts: true, disableFontFace: true, verbosity: 0 }).promise, pages = [];
  for (let n = 1; n <= Math.min(doc.numPages, 12); n++) { const p = await doc.getPage(n), { items } = await p.getTextContent(); pages.push({ width: p.view[2], items: items.filter(i => i.str).map(i => ({ str: i.str, x: i.transform[4], y: i.transform[5], w: i.width, h: i.height || 10 })) }); }
  await doc.loadingTask?.destroy?.(); return pages;
}
const nearby = (items, r) => {
  const left = items.filter(i => Math.abs(i.y - r.y - r.height / 3) < r.height && i.x + i.w <= r.x + 6 && i.str.trim()).sort((a, b) => b.x + b.w - a.x - a.w).slice(0, 4).reverse().map(i => i.str).join(" ");
  return boxName(left) || boxName(items.filter(i => i.y > r.y + r.height && i.y - r.y - r.height < 22 && i.x < r.x + r.width && i.x + i.w > r.x).map(i => i.str).join(" "));
};
const MAX = 15 * 1024 * 1024, POOR = /^(?:text|field|untitled|check ?box|undefined|topmost|form|page|subform)?[\s._\d[\]#-]*$/i;
export async function readForm(bytes, values = {}) {
  if (bytes.length > MAX) return { ok: false, reason: "This file is larger than 15 MB. Please use a smaller PDF." };
  if (!/%PDF-/.test(String.fromCharCode(...bytes.slice(0, 1024)))) return { ok: false, reason: "This is not a PDF. Please choose a PDF file." };
  const { PDFDocument, PDFTextField, PDFCheckBox } = await tools(); let doc, pages;
  try { doc = await PDFDocument.load(bytes); } catch (e) { return { ok: false, reason: /encrypt/i.test(e.message) ? "This PDF is locked, so it cannot be filled here. Ask the office for an open copy." : "This PDF could not be read. It may be damaged." }; }
  try { pages = await textItems(bytes); } catch { pages = []; }
  let fields = []; try { fields = doc.getForm().getFields(); } catch { /* a form this reader does not know: go by its text */ }
  const boxes = [], add = b => { if (boxes.length < 120) boxes.push({ id: boxes.length, type: "text", ...matchBox(b.label, values), ...b }); };
  for (const f of fields) {
    const text = f instanceof PDFTextField, tick = f instanceof PDFCheckBox; if ((!text && !tick) || f.isReadOnly()) continue;
    const w = f.acroField.getWidgets()[0], r = w?.getRectangle(), at = Math.max(0, doc.getPages().findIndex(p => p.ref === w?.P())), own = f.getName().split(".").at(-1);
    const label = (POOR.test(own) ? r && nearby(pages[at]?.items || [], r) : "") || boxName(own.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ")), had = text ? f.getText() || "" : "";
    add(tick ? { label, type: "tick", field: f.getName(), key: null, value: "", how: "Tick it only if it is true for you." } : { label, field: f.getName(), page: at, ...(had && { value: had }) });
  }
  if (!boxes.length) pages.forEach((p, page) => { for (const b of blanksIn(p.items, p.width)) add({ label: b.label, page, x: b.x, y: b.y, w: b.w, h: b.h }); });
  if (!boxes.length) return { ok: false, reason: pages.some(p => p.items.length) ? "I found no empty boxes in this PDF." : "This PDF is a picture of a page, so its boxes cannot be found. Ask the office for the original PDF." };
  return { ok: true, pages: doc.getPageCount(), boxes };
}

// Letters of every script. The PDF's own font has only Latin letters, so other scripts are drawn as a picture.
const plain = s => String(s).replace(/₹\s?/g, "Rs. ").replace(/[\u2010\u2011]/g, "-").replace(/[\u00a0\u202f]/g, " ");
class Pen {
  constructor(doc, font, bold) { Object.assign(this, { doc, font, bold }); }
  static async on(doc) { const { StandardFonts } = await tools(); return new Pen(doc, await doc.embedFont(StandardFonts.Helvetica), await doc.embedFont(StandardFonts.HelveticaBold)); }
  can(s) { try { this.font.encodeText(plain(s)); return true; } catch { return false; } }
  #sheet(size, bold) { const c = this.canvas ||= document.createElement("canvas"), x = c.getContext("2d"); x.font = `${bold ? "600 " : ""}${size}px system-ui, sans-serif`; return x; }
  width(s, size, bold) { return this.can(s) ? (bold ? this.bold : this.font).widthOfTextAtSize(plain(s), size) : this.#sheet(size, bold).measureText(s).width; }
  async put(page, s, x, y, size, { bold = false, max = Infinity } = {}) {
    const w = this.width(s, size, bold); if (w > max) size = Math.max(5, size * max / w);
    if (this.can(s)) return void page.drawText(plain(s), { x, y, size, font: bold ? this.bold : this.font });
    const k = 4, m = this.#sheet(size, bold).measureText(s), c = this.canvas; c.width = Math.ceil(m.width * k) + 8; c.height = Math.ceil(size * 1.9 * k); const pen = this.#sheet(size * k, bold); pen.fillStyle = "#000"; pen.fillText(s, 0, size * 1.35 * k);
    page.drawImage(await this.doc.embedPng(c.toDataURL("image/png")), { x, y: y - size * .55, width: c.width / k, height: c.height / k });
  }
  lines(s, size, max, bold) { const out = []; for (const row of String(s).split("\n")) { let now = ""; for (const w of row.split(" ")) { const next = now ? `${now} ${w}` : w; if (now && this.width(next, size, bold) > max) { out.push(now); now = w; } else now = next; } out.push(now); } return out; }
}
export async function fillForm(bytes, boxes) {
  const { PDFDocument, PDFName, PDFNumber } = await tools(), doc = await PDFDocument.load(bytes), pen = await Pen.on(doc), form = boxes.some(b => b.field) ? doc.getForm() : null;
  for (const b of boxes) {
    const value = b.type === "tick" ? b.value === true : String(b.value || "").trim(); if (!value) { if (b.type !== "tick" && b.field) form.getTextField(b.field).setText(""); continue; }
    if (b.type === "tick") { form.getCheckBox(b.field).check(); continue; }
    if (b.field && pen.can(value)) { const f = form.getTextField(b.field), most = f.getMaxLength(); f.setText(most ? plain(value).slice(0, most) : plain(value)); continue; }
    const page = doc.getPage(b.page || 0);
    if (b.field) { const [w] = form.getTextField(b.field).acroField.getWidgets(), r = w.getRectangle(); w.dict.set(PDFName.of("F"), PDFNumber.of(2)); await pen.put(page, value, r.x + 2, r.y + r.height * .3, Math.min(11, r.height * .7), { max: r.width - 4 }); }
    else await pen.put(page, value, b.x + 2, b.y + 1.5, Math.min(10.5, Math.max(8, b.h || 10)), { max: b.w - 4 });
  }
  return doc.save();
}
// A letter or a summary as a PDF. Each part starts on a new page.
export async function textPdf(parts, title) {
  const { PDFDocument } = await tools(), doc = await PDFDocument.create(), pen = await Pen.on(doc); doc.setTitle(title); doc.setCreator("säkring");
  for (const text of parts) { let page = doc.addPage([595, 842]), y = 780; for (const [n, line] of pen.lines(text, 11, 475).entries()) { if (y < 60) { page = doc.addPage([595, 842]); y = 780; } if (line) await pen.put(page, line, 60, y, 11, { bold: n === 0 && parts.length > 1 }); y -= 17; } }
  return doc.save();
}

// ---- forms we can hand over ready. The words are those of the official text, and each blank is a real box.
const SW = "[[Son, daughter or widow of|150]]";
export const READY = [
  { id: "hit_and_run", rules: ["HITRUN-DEATH", "HITRUN-HURT"], about: /hit.{0,5}run|form i\b|form 1\b/i, name: "Hit and run claim, Form I", source: "Compensation to Victims of Hit and Run Motor Accidents Scheme, 2022", to: "Take it to the Claims Enquiry Officer: the sub-divisional officer or tehsildar where the accident happened.",
    body: v => [["mid", "FORM I"], ["mid", "[Paragraph 20 (1)]"], ["mid", "FORM OF APPLICATION FOR COMPENSATION FROM HIT AND RUN COMPENSATION FUND"], ["gap"],
      v.dead ? `I, [[Name of the claimant|170]] son of/daughter of/widow of* Shri ${SW} residing at [[Address of the claimant|300]] hereby apply as a legal representative for the grant of compensation on account of death/injuries sustained by Shri/Shrimati/Kumari [[Name of the person injured/dead|170]] son of/daughter of/widow* of Shri [[Father or husband of the person injured/dead|150]] who died/had sustained injuries in a motor vehicle accident on [[Date of the accident|100]] at [[Place of the accident|180]]. Particulars in respect of accident and other information are given below:`
        : `I, [[Name of the claimant|170]] son*/daughter*/widow* of Shri ${SW} residing at [[Address of the claimant|300]] having been grievously injured in motor vehicle accident hereby apply for grant of compensation for the grievous injuries sustained. Necessary particulars in respect of the injury sustained by me are given below:`, ["gap"],
      ["1. Name and father's name of person injured/dead (husband's name in case of married woman or widow):", "Name and father's name of the person injured/dead"], ["2. Address of the person injured/dead:", "Address of the person injured/dead"], "3. Age [[Age|50]] Date of Birth [[Date of birth|100]]", ["4. Sex of the person injured/dead:", "Sex of the person injured/dead"], ["5. Aadhaar Number of the claimant in case of grievous hurt or Aadhaar Number of legal representative:", "Aadhaar number of the claimant"], "6. Copy of Passbook of the bank account of person injured/legal representative of the deceased (attach).", ["7. Place, date and time of the accident:", "Date, time and place of the accident"], ["8. Occupation of the person injured/dead:", "Occupation of the person injured/dead"], ["9. Nature of injuries sustained:", "Nature of injuries"], ["10. Name and address of Police Station in whose jurisdiction accident took place or was registered:", "Police station"], ["11. Name and address of the Hospital/Medical Officer/Practitioner who attended on the injured/dead:", "Hospital or doctor"], ["12. Name and address of the claimant/claimants:", "Claimant's name and address"], ["13. Relationship with the deceased:", "Relationship with the deceased"], "14. Copy of bill given by the Hospital which has provided cashless treatment as per Scheme framed under section 162 of the Act (attach).", ["15. Any other information that may be considered necessary or helpful in the disposal of the claim:", "Any other information"], ["gap"], "I hereby swear and affirm that all the facts noted above are true to the best of my knowledge and belief.", ["gap"], ["gap"], ["right", "SIGNATURE OF THE CLAIMANT"]] },
  { id: "small_fraud", rules: ["FRAUD-SMALL"], about: /small.{0,8}fraud|fraud.{0,24}(?:form|application)|annex ii/i, name: "Small fraud payment, Annex II(1)", source: "Reserve Bank of India directions of 24 June 2026", to: "Give it to your bank branch after the bank writes that the loss is genuine.",
    body: () => [["mid", "Application Form for Compensation for Small Value Fraudulent Electronic Banking Transactions"], ["gap"], "The Branch Manager,", "[[Bank name|200]] Bank", "[[Branch|200]] Branch", "Date: [[Date|120]]", ["gap"], "Madam/ Dear Sir,", ["mid", "Application for Compensation for Small Value Fraudulent Electronic Banking Transactions"],
      "Please refer to my complaint lodged with National Cyber Crime Reporting Portal (https://cybercrime.gov.in/Default.aspx) / National Cyber Crime Helpline (1930) with reference / complaint no. [[Complaint number from 1930 or the cybercrime site|150]] (copy enclosed) regarding the fraudulent electronic banking transaction(s) in my bank account / credit card no. [[Account number or card number|170]].", "2. I understand that compensation for small value fraudulent electronic banking transactions is available to an individual only once and declare that I have not previously availed such a compensation from any bank.", "3. As per the advice dated [[Bank's advice dated|110]] received from the bank, an amount of Rs. [[Amount|90]] (Rupees [[Amount in words|240]] only) may please be credited to my aforesaid bank account / credit card.", "4. I understand that in case of my claim being established as 'false' or 'repeated claims' in future, I will be liable to refund the compensation received.", "5. I authorise the bank to debit the additional amount received by me over and above the amount lost in the fraudulent electronic banking transaction(s) if any subsequent recovery is credited to my account.", ["gap"], ["gap"], "Signature of the applicant:", ["gap"], "Name of applicant: [[Name of applicant|260]]", "Unique Customer Identification Code: [[Customer identification code|200]]", "Address: [[Address|400]]", "Contact No.: [[Contact number|180]]", "Email Address: [[Email address|240]]"] },
];
export async function readyPdf(form, values = {}) {
  const { PDFDocument, rgb } = await tools(), doc = await PDFDocument.create(), pen = await Pen.on(doc), fields = doc.getForm(), L = 55, R = 540, size = 10.5; doc.setTitle(form.name); doc.setCreator("säkring");
  let page = doc.addPage([595, 842]), y = 790, n = 0; const names = new Set();
  const room = h => { if (y - h < 60) { page = doc.addPage([595, 842]); y = 790; } }, box = (label, x, at, width) => { let name = label.replace(/\./g, ""); while (names.has(name)) name = `${label} ${++n}`; names.add(name); fields.createTextField(name).addToPage(page, { x, y: at - 4, width, height: 15, borderWidth: 0, backgroundColor: rgb(.95, .96, .94) }); fields.getTextField(name).setFontSize(9.5); page.drawLine({ start: { x, y: at - 4 }, end: { x: x + width, y: at - 4 }, thickness: .6 }); };
  const flow = async text => { let x = L; for (const part of text.split(/(\[\[.+?\]\])/)) { const slot = part.match(/^\[\[(.+)\|(\d+)\]\]$/); if (slot) { const w = Number(slot[2]); if (x + w > R) { x = L; y -= 19; room(0); } box(slot[1], x, y, w); x += w + 5; continue; } for (const w of part.split(" ").filter(Boolean)) { const wide = pen.width(w, size); if (x + wide > R) { x = L; y -= 19; room(0); } await pen.put(page, w, x, y, size); x += wide + pen.width(" ", size); } } y -= 21; };
  for (const b of form.body(values)) {
    room(30); if (typeof b === "string") { await flow(b); continue; } if (b[0] === "gap") { y -= 10; continue; }
    if (b[0] === "mid" || b[0] === "right") { for (const line of pen.lines(b[1], 11, 440, true)) { const w = pen.width(line, 11, true); await pen.put(page, line, b[0] === "mid" ? (595 - w) / 2 : R - w, y, 11, { bold: true }); y -= 17; } y -= 3; continue; }
    room(48); await flow(b[0]); y += 2; box(b[1], L + 14, y, R - L - 14); y -= 23;
  }
  room(20); await pen.put(page, `Set by säkring from the official text: ${form.source}.`, L, Math.max(40, y - 8), 8);
  return doc.save({ updateFieldAppearances: true });
}

// ---- an email draft with the PDF in it. It opens in a mail app. Nothing is sent from here.
const b64 = bytes => { let s = ""; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768)); return btoa(s).replace(/.{76}/g, "$&\r\n"); };
const head = s => /^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${b64(new TextEncoder().encode(s)).replace(/\r\n/g, "")}?=`;
export function mailDraft({ subject, text, name, bytes }) {
  const cut = `sakring-${bytes.length.toString(36)}-part`, file = name.replace(/[^\w.-]+/g, "-"), line = s => String(s).replace(/[\r\n]+/g, " ");
  return ["To: ", `Subject: ${head(line(subject))}`, "X-Unsent: 1", "MIME-Version: 1.0", `Content-Type: multipart/mixed; boundary="${cut}"`, "", `--${cut}`, "Content-Type: text/plain; charset=utf-8", "Content-Transfer-Encoding: base64", "", b64(new TextEncoder().encode(text)), `--${cut}`, `Content-Type: application/pdf; name="${file}"`, "Content-Transfer-Encoding: base64", `Content-Disposition: attachment; filename="${file}"`, "", b64(bytes), `--${cut}--`, ""].join("\r\n");
}
