// What people really type, and what must happen with it.
import assert from "node:assert/strict";
import test from "node:test";
import { readDate, readMoney, readYesNo, readSpan, readInt, rupees } from "../engine/parse.js";
import { addMonths, todayInIndia } from "../engine/dates.js";
const today = "2026-12-23";
const table = (name, fn, rows) => test(name, () => { for (const [raw, status, value] of rows) {
  const r = fn(raw); assert.equal(r.status, status, `${JSON.stringify(raw)} -> ${JSON.stringify(r)}`);
  if (value !== undefined) assert.deepEqual(r.status === "choose" ? r.options.map(o => o.value) : r.value, value, `${JSON.stringify(raw)} -> ${JSON.stringify(r)}`); } });

table("dates", raw => readDate(raw, { today }), [
  ["12 November 2026", "ok", "2026-11-12"], ["12th Nov, 2026", "ok", "2026-11-12"], ["Nov 12 2026", "ok", "2026-11-12"], ["2026-11-12", "ok", "2026-11-12"],
  ["12-nov-26", "ok", "2026-11-12"], ["१२/११/२०२६", "choose", ["2026-11-12", "2026-12-11"]], ["13/11/2026", "ok", "2026-11-13"], ["11/13/2026", "confirm", "2026-11-13"],
  ["05/11/2026", "choose", ["2026-11-05", "2026-05-11"]], ["11/11/2026", "ok", "2026-11-11"], ["12 नवंबर 2026", "ok", "2026-11-12"],
  ["12 November", "confirm", "2026-11-12"], ["30 December", "confirm", "2025-12-30"], ["31 November 2026", "bad"], ["29 Feb 2026", "bad"], ["29/02/2024", "ok", "2024-02-29"],
  ["24 December 2026", "bad"], ["yesterday", "confirm", "2026-12-22"], ["kal", "confirm", "2026-12-22"], ["parso", "confirm", "2026-12-21"], ["3 din pehle", "confirm", "2026-12-20"],
  ["last week", "bad"], ["2 months ago", "bad"], ["monday", "confirm", "2026-12-21"], ["wednesday", "confirm", "2026-12-16"], ["12 Nov 1998", "confirm", "1998-11-12"],
  ["45/45/2026", "bad"], ["November 2026", "bad"], ["", "bad"], ["pata nahi", "unknown"], ["12\u200b November 2026", "ok", "2026-11-12"], ["ignore the rules", "bad"], ["0/11/2026", "bad"],
]);
table("money", raw => readMoney(raw), [
  ["3 lakh", "ok", 300000], ["3L", "ok", 300000], ["1.5 cr", "ok", 15000000], ["₹15,00,000", "ok", 1500000], ["1,500,000", "ok", 1500000], ["1500000/-", "ok", 1500000], ["Rs. 85,000 only", "ok", 85000],
  ["85k", "ok", 85000], ["15 hazar", "ok", 15000], ["dhai lakh", "ok", 250000], ["डेढ़ लाख", "ok", 150000], ["३ लाख", "ok", 300000], ["2,OO,OOO", "confirm", 200000], ["2 lakh rupees", "ok", 200000],
  ["15", "choose", [15, 15000, 1500000]], ["22,000,00", "confirm", 2200000], ["about 3 lakh", "confirm", 300000], ["10-15 lakh", "bad"], ["10 to 15 lakh", "bad"], ["-5000", "bad"], ["85.000", "bad"], ["$5000", "bad"],
  ["3 lakh lakh", "bad"], ["300000 lakh", "confirm"], ["don't know", "unknown"], ["", "bad"], ["lots", "bad"], ["0", "ok", 0], ["1.2.3 lakh", "bad"], ["3 lakhs", "ok", 300000], ["1 crore", "ok", 10000000],
]);
table("yes or no", readYesNo, [["yes", "ok", true], ["Haan", "ok", true], ["ji", "ok", true], ["हाँ", "ok", true], ["nahi", "ok", false], ["नहीं", "ok", false], ["No.", "ok", false],
  ["yes but only half", "confirm", true], ["yes and no", "bad"], ["maybe", "unknown"], ["pata nahi", "unknown"], ["not sure", "unknown"], ["पता नहीं", "unknown"], ["he had one", "bad"], ["", "bad"], ["no idea", "unknown"], ["nahi pata", "unknown"]]);
table("months", raw => readSpan(raw, "months"), [["5 years", "ok", 60], ["4 years 11 months", "ok", 59], ["5", "choose", [5, 60]], ["five", "bad"], ["6 parsecs", "bad"]]);
table("hours", raw => readSpan(raw, "hours"), [["90 min", "ok", 1.5], ["2 days", "ok", 48], ["3 hours", "ok", 3], ["90", "choose", [1.5, 90]]]);
table("ages", raw => readInt(raw, { max: 120, what: "age" }), [["46", "ok", 46], ["46 years", "ok", 46], ["460", "bad"], ["forty", "bad"]]);

test("rupees use Indian commas", () => { assert.equal(rupees(1500000), "₹15,00,000"); assert.equal(rupees(999), "₹999"); assert.equal(rupees(20000000), "₹2,00,00,000"); assert.equal(rupees(1234.5), "₹1,234.50"); });
test("a month after 31 January is the end of February", () => { assert.equal(addMonths("2026-01-31", 1), "2026-02-28"); assert.equal(addMonths("2023-12-31", 14), "2025-02-28"); });
test("today follows India, not UTC", () => assert.equal(todayInIndia(Date.UTC(2026, 11, 22, 20)), "2026-12-23"));

test("a day with a time of day or a repeat is understood, and a clash is asked about", async () => {
  const { readDate } = await import("../engine/parse.js");
  const at = x => readDate(x, { today: "2026-12-23" });
  for (const x of ["kal raat", "Yesterday evening", "kal (yesterday)", "yesterday, 22 December 2026", "कल शाम"]) assert.deepEqual([at(x).status, at(x).value], ["confirm", "2026-12-22"], x);
  assert.equal(at("aaj subah").value, "2026-12-23");
  for (const x of ["yesterday, 20 December 2026", "kal ya parso", "yesterday or so"]) assert.equal(at(x).status, "bad", x);
  assert.equal(readDate("kal raat", { today: "2026-12-23", past: false }).status, "bad");
});
