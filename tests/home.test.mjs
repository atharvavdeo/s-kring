// The landing page shows invented stories with real results. These tests run the engine again, so a changed rule cannot leave an old result on the page.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { Desk } from "../sites/desk/js/desk.js";
import { PACKS } from "../engine/packs/index.js";
import { DAY, STORIES } from "../sites/desk/home/stories.js";
import { TONGUES } from "../sites/desk/home/wheel-names.js";
import { GLYPHS } from "../sites/desk/home/shapes.js";

const root = new URL("../sites/desk/", import.meta.url), page = readFileSync(new URL("index.html", root), "utf8");
const numbers = text => (text.match(/₹[\d,]+/g) || []).map(x => Number(x.replace(/\D/g, "")));

for (const story of STORIES) test(`the example "${story.tab}" matches the rules engine`, async () => {
  const desk = new Desk({ today: DAY, load: async () => ({}) }); await desk.begin(story.events);
  for (const [fact, value] of Object.entries(story.answers)) { assert.ok(PACKS.IN.facts[fact], fact); await desk.answer(fact, value); }
  const open = new Map(desk.groups().open.map(r => [r.rule, r])); let sum = 0;
  for (const [rule, amount, , by] of story.tiles) {
    const r = open.get(rule); assert.ok(r, `${rule} is open`);
    const dates = r.clocks.filter(c => c.who === "you" && c.date).map(c => c.show);
    if (by) assert.ok(r.clocks.some(c => c.show === by), `${rule}: ${by} is not in ${JSON.stringify(r.clocks.map(c => c.show))}`); else assert.deepEqual(dates, [], `${rule} has a last date`);
    for (const n of numbers(amount)) assert.ok(numbers(r.amount?.text || "").includes(n), `${rule}: ${amount} is not in "${r.amount?.text}"`);
    if (/^₹/.test(amount)) sum += numbers(amount)[0];
  }
  assert.equal(sum, story.total, "the total is the sum of the fixed amounts shown");
});

test("the counts on the landing page are right", () => {
  const rules = Object.values(PACKS).map(p => p.rules.length);
  assert.ok(page.includes(`${rules.reduce((a, b) => a + b)} rules, each`)); assert.ok(page.includes(`with ${PACKS.IN.rules.length} rules`));
  assert.ok(page.includes(`United States has ${PACKS.US.rules.length} and Canada has ${PACKS.CA.rules.length}`));
  assert.equal(TONGUES.length, 25); assert.equal(new Set(TONGUES.map(t => t[2])).size, 25); for (const [ch, own] of TONGUES) assert.ok(GLYPHS[ch], `${own}: no shape for ${ch}`);
});

test("the landing page keeps to the site's safety rules and has every file it names", () => {
  assert.ok(!/<script(?![^>]*\bsrc=)/.test(page), "no script inside the page"); assert.ok(!/\son\w+=/.test(page), "no handlers inside the page");
  for (const [, file] of page.matchAll(/(?:src|href)="((?:home|icons|fonts)\/[^"#]+|app\.webmanifest)"/g)) assert.ok(existsSync(new URL(file, root)), file);
  for (const [, voice] of page.matchAll(/value="([\w-]+)" data-tongue/g)) assert.ok(existsSync(new URL(`home/voice/${voice}.mp3`, root)), voice);
  assert.ok(existsSync(new URL("app.html", root)));
});
