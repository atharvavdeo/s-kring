// The details the panel can fill, and how to recognise a box that asks for one.
// Code decides first. The model is asked only about boxes that code cannot place, and it
// sees the box's label, never a value.
const d = (id, label, find, more = {}) => Object.freeze({ id, label, find, ...more });
export const DETAILS = Object.freeze([
  d("name", "Your name", /^(your |full |applicant'?s? |claimant'?s? |insured'?s? |policy ?holder'?s? |proposer'?s? |customer )*(full )?name\b(?!.*(hospital|bank|nominee|father|mother|driver|insurer|company|branch|garage|user))/i, { auto: ["name"] }),
  d("phone", "Phone", /^(?!.*(nominee|hospital|garage|bank|driver|witness)).*\b(phone|mobile|contact (no|number)|telephone|whatsapp)\b/i, { auto: ["tel", "tel-national"] }),
  d("email", "Email", /\be-?mail\b/i, { auto: ["email"] }),
  d("address", "Address", /^(?!.*(e-?mail|hospital|garage|accident|office|nominee|bank|branch|ip address)).*\b(address|residence)\b/i, { auto: ["street-address", "address-line1"] }),
  d("pincode", "PIN code", /\b(pin ?code|postal code|zip)\b/i, { auto: ["postal-code"] }),
  d("person", "Name of the person who died or was hurt", /\b(deceased|patient|injured|victim|life assured)('?s)?\b.*\bname\b|\bname\b.*\b(deceased|patient|injured|victim|life assured)\b/i),
  d("my_policy", "Policy number", /\bpolicy\b.*\b(no|number|id)\b|\bcertificate (no|number)\b/i),
  d("my_vehicle", "Your vehicle's number", /^(?!.*\b(other|third|opposite|offending)\b).*\b(vehicle|car|registration)\b.*\b(no|number|plate)\b|^(?!.*\b(other|third|opposite|offending)\b).*\bnumber\b.*\b(vehicle|car)\b/i),
  d("driver", "Who was driving", /\bdriver'?s?\b.*\bname\b|\bname\b.*\bdriver\b|\bwho was driving\b/i),
  d("licence", "Driving licence number", /\b(licen[cs]e|dl)\b.*\b(no|number)\b/i),
  d("other_vehicle", "Other vehicle's number", /\b(other|third party|opposite|offending)\b.*\bvehicle\b/i),
  d("police", "Police station and report number", /\b(fir|police)\b/i),
  d("place", "Where it happened", /\b(place|location|spot|where)\b.*\b(accident|crash|incident|loss|occurr|happen)|\b(accident|crash|incident|loss)\b.*\b(place|location|spot)\b/i),
  d("crash_date", "Date of the crash", /\bdate\b.*\b(accident|crash|incident|loss|occurr|happen)|\b(accident|crash|incident|loss)\b.*\bdate\b/i, { type: "date" }),
  d("death_date", "Date of death", /\bdate\b.*\bdeath\b|\bdeath\b.*\bdate\b/i, { type: "date" }),
  d("repair_cost", "Repair cost", /\b(estimate|repair)\w*\b.*\b(cost|amount|rs|inr|₹)|\bestimated (loss|cost)\b/i, { type: "money" }),
  d("story", "What happened", /\b(describe|description|details|how did|how (?:it|this|the (?:accident|crash|incident|loss)) (?:happened|occurred)|narrat\w*|circumstances?|what happened|brief)\b(?!.*\b(bank|contact|policy|vehicle|nominee)\b)/i, { long: true }),
]);
export const DETAIL = Object.fromEntries(DETAILS.map(x => [x.id, x]));
// Never filled, whatever the page or the model says.
export const NEVER = /\b(pass ?word|passcode|otp|one[- ]time|captcha|cvv|cvc|card|atm|upi|aadh?aar|uid(ai)?|pan\b(?! ?card holder)|passport|account (no|number)|a\/c|iban|ifsc|security (question|code)|secret|mpin|signature|username|user ?id|login)\b/i;
const CONSENT = new Set(["checkbox", "radio", "file", "password", "hidden", "submit", "button", "image", "reset", "range", "color"]);
export const blocked = f => CONSENT.has(f.type) || NEVER.test(`${f.label} ${f.name || ""}`.replace(/[_-]+/g, " ")) || /^(cc-|current-password|new-password|one-time-code)/.test(f.autocomplete || "");
export function place(f) {
  if (blocked(f)) return null;
  const auto = DETAILS.find(x => x.auto?.includes(f.autocomplete)); if (auto) return auto.id;
  const words = f.label.replace(/[*:_]+/g, " ").replace(/\s+/g, " ").trim();
  // Longer names first: "Driver's name" is not "Name".
  return DETAILS.filter(x => x.id !== "name" && x.id !== "story").concat(DETAIL.story, DETAIL.name).find(x => x.find.test(words))?.id || null;
}
const two = n => String(n).padStart(2, "0");
// Dates are kept as 2026-12-20. A date box needs that form, and a text box gets the Indian order unless it shows another.
export function shape(id, value, f) {
  const def = DETAIL[id], v = String(value ?? "").trim(); if (!v || !def) return "";
  if (def.type === "date") { const m = v.match(/^(\d{4})-(\d\d)-(\d\d)$/); if (!m) return ""; if (f.type === "date") return v; if (["number", "tel"].includes(f.type)) return ""; return /mm\W?dd\W?yy/i.test(f.hint || "") ? `${m[2]}/${m[3]}/${m[1]}` : /yyyy\W?mm/i.test(f.hint || "") ? v : `${two(m[3])}/${two(m[2])}/${m[1]}`; }
  if (f.type === "date") return "";
  if (f.type === "number" || def.type === "money") return v.replace(/[^\d.]/g, "");
  if (f.options) { const c = s => s.toLowerCase().replace(/[^\p{L}\d]+/gu, " ").trim(); return f.options.find(o => c(o) === c(v)) || ""; }
  return f.max > 0 ? v.slice(0, f.max) : v;
}
// guesses: {box number: detail id} from the model. A guess is shown, but not ticked.
export function plan(fields, mine, guesses = {}) {
  const rows = [], yours = [], used = new Set();
  for (const f of fields) {
    if (blocked(f)) { if (f.label && f.type !== "hidden") yours.push(f.label); continue; }
    const sure = place(f), id = sure || (DETAIL[guesses[f.at]] ? guesses[f.at] : null), value = id ? shape(id, mine[id], f) : "";
    if (value && !f.value) { rows.push({ at: f.at, label: f.label || DETAIL[id].label, detail: id, value, sure: !!sure && (!used.has(id) || DETAIL[id].type === "date" || /^your\b/i.test(f.label)) }); used.add(id); }
    else if (f.label && !f.value) yours.push(f.label);
  }
  return { rows, yours: [...new Set(yours)] };
}
