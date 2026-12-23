// Every rule must work on its example, and every human mistake must be caught as described.
import assert from "node:assert/strict";
import test from "node:test";
import { existsSync, readdirSync } from "node:fs";
import { RULES } from "../engine/rules/index.js";
import { FACTS } from "../engine/facts.js";
import { factsIn } from "../engine/logic.js";
import { inWords } from "../engine/explain.js";
import { play, resultOf } from "./helpers.mjs";

for (const rule of RULES) {
  test(`${rule.id}: example`, () => {
    const { run, readings } = play(rule.example);
    for (const [id, r] of Object.entries(readings)) assert.equal(r.status, "ok", `${id}: ${r.say}`);
    const r = resultOf(run, rule.id);
    assert.equal(r.state, rule.expect, inWords(r));
    if (rule.amount_is) assert.deepEqual([r.amount.min, r.amount.max], rule.amount_is);
  });
  for (const m of rule.mistakes) {
    test(`${rule.id}: ${m.did}`, () => {
      const { run, readings } = play({ ...rule.example, ...m.change }, { pick: m.expect.state !== "need_fact" });
      const r = resultOf(run, rule.id), e = m.expect;
      assert.equal(r.state, e.state, inWords(r));
      if (e.ask) assert.ok(r.ask.includes(e.ask), `asks ${r.ask}`);
      if (e.clash) assert.ok(run.clashes.some(c => c.id === e.clash), JSON.stringify(run.clashes));
      if (e.problem) assert.equal(readings[e.problem.fact].status, e.problem.status, JSON.stringify(readings[e.problem.fact]));
      if (e.says) assert.ok(JSON.stringify(r).toLowerCase().includes(e.says.toLowerCase()), `missing "${e.says}"`);
      if (e.amount === null) assert.equal(r.amount, null);
      else if (e.amount) assert.deepEqual([r.amount.min, r.amount.max], e.amount);
      if (e.state === "ruled_out") assert.ok(r.reasons[0]?.length > 10, "a ruled-out result needs a reason");
      for (const key of ["did", "why", "harm", "guard"]) assert.ok(m[key]?.length > 8, `${key} is missing`);
    });
  }
}

test("rules are complete and point at real facts and saved sources", () => {
  assert.equal(new Set(RULES.map(r => r.id)).size, RULES.length);
  const law = new URL("../library/rules/", import.meta.url), have = existsSync(law), saved = have ? readdirSync(law).join("\n") : "";   // not republished, so a copy from GitHub has none
  for (const rule of RULES) {
    for (const c of [rule.when, ...rule.needs.map(n => n.if), ...rule.stops.map(s => s.if), ...rule.doubts.map(d => d.if)])
      for (const f of factsIn(c)) assert.ok(FACTS[f], `${rule.id} uses unknown fact ${f}`);
    for (const c of rule.clocks) assert.ok(FACTS[c.from], `${rule.id} clock ${c.from}`);
    if (rule.status === "unverified") assert.equal(rule.amount.kind, "blocked", `${rule.id} shows an amount without a source`);
    else {
      assert.match(rule.source.url, /^https:\/\//);
      assert.ok(rule.source.para, `${rule.id} needs a paragraph`);
      assert.ok(rule.source.file && (!have || existsSync(new URL(`../library/rules/${rule.source.file}`, import.meta.url))), `${rule.id}: ${rule.source.file} not in\n${saved}`);
    }
    assert.ok(rule.mistakes.length >= 2, `${rule.id} needs more mistakes`);
  }
});

test("removing any one needed fact never leaves a likely result", () => {
  for (const rule of RULES.filter(r => r.expect === "likely")) {
    const needed = new Set([rule.when, ...rule.needs.map(n => n.if), ...rule.stops.map(s => s.if), ...rule.doubts.map(d => d.if)].flatMap(c => [...factsIn(c)]));
    for (const gone of Object.keys(rule.example).filter(f => needed.has(f))) {
      const answers = { ...rule.example }; delete answers[gone];
      const missing = resultOf(play(answers).run, rule.id);
      if (missing.state === "likely") {
        // Only fine when the fact did not matter: every possible answer gives the same state.
        const every = { yesno: ["yes", "no"], choice: FACTS[gone].options?.map(o => o.id), date: ["1 January 2025", "20 December 2026"] }[FACTS[gone].type];
        assert.ok(every, `${rule.id} is likely without ${gone}`);
        for (const a of every)
          assert.notEqual(resultOf(play({ ...answers, [gone]: a }).run, rule.id).state, "ruled_out", `${rule.id} would change with ${gone}=${a}`);
      }
      const unsure = resultOf(play({ ...answers, [gone]: "don't know" }).run, rule.id);
      if (missing.state === "need_fact") assert.notEqual(unsure.state, "likely", `${rule.id} is likely with unknown ${gone}`);
    }
  }
});

test("an empty case asks what happened and promises nothing", () => {
  const { run } = play({});
  assert.ok(run.results.every(r => r.state === "need_fact"));
  assert.ok(["death", "crash", "hospital"].includes(run.next.fact));
});
