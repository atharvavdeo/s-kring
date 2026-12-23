// A made-up vehicle register. PX is not a state code in India, so no number here is real.
import { read } from "../engine/parse.js";
import { show, todayInIndia } from "../engine/dates.js";
const v = (number, kind, insurer, start, end, covers) => Object.freeze({ number, kind, insurer, start, end, covers });
const BOTH = "harm to other people, and damage to the vehicle itself", OTHERS = "harm to other people only";
export const VEHICLES = Object.freeze([
  v("PX 01 AB 4821", "Car", "Kestrel Motor", "2026-04-01", "2027-03-31", BOTH),
  v("PX 07 TK 0093", "Goods truck", "Kestrel Motor", "2025-11-10", "2026-11-09", OTHERS),
  v("PX 03 MC 7710", "Motorcycle", "Sample Mutual", "2026-06-15", "2027-06-14", OTHERS),
  v("PX 11 BU 0256", "Bus", null, null, null, null),
]);
const plain = s => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
export function checkVehicle({ number, date }, today = todayInIndia()) {
  const hit = VEHICLES.find(x => plain(x.number) === plain(number));
  if (!hit) return { ok: false, reason: "That number is not in this sample register. Check each letter and digit, or ask the police." };
  const when = read({ type: "date", label: "Date of the crash" }, String(date || ""), { today });
  if (when.status === "choose") return { ok: false, reason: when.say, options: when.options.map(o => o.label) };
  if (!["ok", "confirm"].includes(when.status)) return { ok: false, reason: when.say || "Give the date of the crash." };
  const base = { ok: true, number: hit.number, kind: hit.kind, crash_date: show(when.value), ...(when.value === today && { check_the_date: "Checked for today. If the crash was on another day, ask again with that date." }) }, next = "The vehicle's owner is then the one to answer the claim. Tell the police, and call 15100 for free legal aid.";
  if (!hit.insurer) return { ...base, insured_that_day: false, say: "No insurance is on record.", next };
  const on = when.value >= hit.start && when.value <= hit.end;
  return { ...base, insurer: hit.insurer, policy_from: show(hit.start), policy_to: show(hit.end), insured_that_day: on, covers: hit.covers, say: on ? `Insured by ${hit.insurer} that day.` : `${hit.insurer} insured it, but not on that day.`, next: on ? `Give this insurer's name to the police and in your claim.` : next };
}
