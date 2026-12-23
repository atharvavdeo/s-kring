// The page in Indian languages: numbers survive, nothing is half made, unknown text stays English.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PAGE_LANGUAGES, key, lift, say, showValue } from "../sites/desk/js/languages.js";
import { problem } from "../tools/translate-page.mjs";
import { pageStrings } from "../tools/page-strings.mjs";

test("amounts, dates and counts are lifted out and put back unchanged", () => {
  assert.deepEqual(lift("Up to ₹2,00,000 by 22 December 2026, in 3 steps"), { key: "Up to {0} by {1}, in {2} steps", values: ["₹2,00,000", "22 December 2026", "3"] });
  assert.equal(say("Results (4)", { "Results ({0})": "नतीजे ({0})" }, "hi"), "नतीजे (4)");
  assert.equal(say("Pay ₹5 lakh by 2 March 2027", { "Pay {0} by {1}": "{1} तक {0} दें" }, "hi"), "2 मार्च 2027 तक ₹5 लाख दें");
  assert.equal(say("Never seen", {}, "hi"), null);
});
test("lines that hold a number are collected too", async () => {
  const all = await pageStrings(); assert.ok(all.filter(k => /\{0\}/.test(k)).length > 150);
  for (const s of ["Results (4)", "For 3 claims", "57 days left", "Up to ₹1,50,000", "Call 15100, the free legal aid helpline. Women and children qualify whatever their income."]) assert.ok(all.includes(key(s)), `${s} -> ${key(s)}`);
  assert.equal(key("Call 15100, now by 4 June"), "Call {0}, now by {1}");
});
test("dates keep the digits 0-9 and the same day in every language", () => { for (const l of Object.keys(PAGE_LANGUAGES)) { const d = showValue("5 November 2026", l); assert.match(d, /5/, l); assert.match(d, /2026/, l); assert.doesNotMatch(d, /November/, l); } });
test("a bad translation is caught", () => {
  assert.ok(problem("Pay {0}", "दें", "hi")); assert.ok(problem("Tell the police first", "पहले 5 पुलिस को बताएँ", "hi"));
  assert.ok(problem("Tell the police first", "Tell the police first", "hi")); assert.equal(problem("Pay {0}", "{0} दें", "hi"), null);
});
for (const l of Object.keys(PAGE_LANGUAGES)) test(`${l}: nearly every line is translated, and every line passes the checks`, async () => {
  const all = await pageStrings(), { text } = JSON.parse(await readFile(new URL(`../sites/desk/languages/${l}.json`, import.meta.url), "utf8"));
  const done = all.filter(k => text[k]); assert.ok(done.length / all.length > 0.95, `${done.length} of ${all.length}`);
  for (const [k, t] of Object.entries(text)) assert.equal(problem(k, t, l), null, `${k} -> ${t}`);
  assert.equal(key("Results (4)"), "Results ({0})");
});
