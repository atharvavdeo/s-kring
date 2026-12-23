// Three-valued logic over confirmed facts. A condition is true, false, or "missing";
// a missing fact is never treated as a no.
// Conditions are plain data:
//   {fact, is}  {fact, in:[...]}  {fact, atLeast}  {fact, below}  {fact, onOrAfter}  {fact, before}
//   {fact, above}  {fact, onOrAfterFact}  {fact, onOrBeforeFact}  {known: factId}
//   {all:[...]}  {any:[...]}  {not: ...}
//   {within:{fact, of, days}}            fact falls in the first `days` days, counting `of` as day 0
//   {passed:{from, days|months|workdays, end}}   the time allowed has run out by `end`, or by today
//   {inTime:{fact, of, days|workdays}}   the opposite: `fact` came on or before the last allowed day after `of`
// Where the time allowed depends on another answer: days: {by: factId, of: {answer: days}}
import { addDays, addMonths, addWorkdays, daysBetween } from "./dates.js";

export const dueDate = (from, { days = 0, months = 0, workdays = 0 }) => workdays ? addWorkdays(from, workdays) : addDays(addMonths(from, months), days);
// The same allowance with a plain number of days in it, or null while the answer it depends on is missing.
export const allowance = (spec, values) => typeof spec.days !== "object" ? spec : spec.days.of[values[spec.days.by]] === undefined ? null : { ...spec, days: spec.days.of[values[spec.days.by]] };

const T = why => ({ value: true, missing: [], why });
const F = why => ({ value: false, missing: [], why });
const M = missing => ({ value: null, missing, why: [] });
const known = (values, id) => values[id] !== undefined && values[id] !== null;

export function test(cond, values, today) {
  if (cond.all) {
    const parts = cond.all.map(c => test(c, values, today));
    const no = parts.find(p => p.value === false);
    if (no) return no;
    const missing = [...new Set(parts.flatMap(p => p.missing))];
    return missing.length ? M(missing) : T(parts.flatMap(p => p.why));
  }
  if (cond.any) {
    const parts = cond.any.map(c => test(c, values, today));
    const yes = parts.find(p => p.value === true);
    if (yes) return yes;
    const missing = [...new Set(parts.flatMap(p => p.missing))];
    return missing.length ? M(missing) : F(parts.flatMap(p => p.why));
  }
  if (cond.not) {
    const p = test(cond.not, values, today);
    return p.value === null ? p : { ...p, value: !p.value };
  }
  if (cond.within) {
    const { fact, of, days } = cond.within;
    const missing = [fact, of].filter(f => !known(values, f));
    if (missing.length) return M(missing);
    const gap = daysBetween(values[of], values[fact]);
    return gap >= 0 && gap < days ? T([fact, of]) : F([fact, of]);
  }
  if (cond.passed) {
    const { from, end } = cond.passed;
    const time = allowance(cond.passed, values), missing = [...(time ? [] : [cond.passed.days.by]), ...(known(values, from) ? [] : [from])];
    if (missing.length) return M(missing);
    const upTo = end && known(values, end) ? values[end] : today;
    return upTo > dueDate(values[from], time) ? T([from]) : F([from]);
  }
  if (cond.inTime) {
    const { fact, of } = cond.inTime, missing = [fact, of].filter(f => !known(values, f));
    if (missing.length) return M(missing);
    return values[fact] <= dueDate(values[of], cond.inTime) ? T([fact, of]) : F([fact, of]);
  }
  if (cond.known) return known(values, cond.known) ? T([cond.known]) : M([cond.known]);
  const id = cond.fact;
  if (!known(values, id)) return M([id]);
  const v = values[id];
  let value;
  if ("is" in cond) value = v === cond.is;
  else if ("in" in cond) value = cond.in.includes(v);
  else if ("atLeast" in cond) value = v >= cond.atLeast;
  else if ("below" in cond) value = v < cond.below;
  else if ("above" in cond) value = v > cond.above;
  else if ("onOrAfter" in cond) value = v >= cond.onOrAfter;
  else if ("onOrAfterFact" in cond || "onOrBeforeFact" in cond) {
    const other = cond.onOrAfterFact ?? cond.onOrBeforeFact;
    if (!known(values, other)) return M([other]);
    value = "onOrAfterFact" in cond ? v >= values[other] : v <= values[other];
  }
  else if ("before" in cond) value = v < cond.before;
  else throw new Error(`Unknown condition ${JSON.stringify(cond)}`);
  return value ? T([id]) : F([id]);
}

export function factsIn(cond, found = new Set()) {
  if (!cond || typeof cond !== "object") return found;
  for (const key of ["fact", "known", "onOrAfterFact", "onOrBeforeFact"]) if (cond[key]) found.add(cond[key]);
  if (cond.passed) { found.add(cond.passed.from); if (cond.passed.end) found.add(cond.passed.end); if (cond.passed.days?.by) found.add(cond.passed.days.by); }
  if (cond.inTime) { found.add(cond.inTime.fact); found.add(cond.inTime.of); }
  if (cond.within) { found.add(cond.within.fact); found.add(cond.within.of); }
  for (const c of [...(cond.all || []), ...(cond.any || []), ...(cond.not ? [cond.not] : [])]) factsIn(c, found);
  return found;
}
