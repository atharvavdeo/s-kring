// The United States and Canada rules: same tests as India, plus a check that each quote is real.
import assert from "node:assert/strict";
import test from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { PACKS } from "../engine/packs/index.js";
import { factsIn } from "../engine/logic.js";
import { checkExplanation, inWords } from "../engine/explain.js";
import { Case } from "../engine/case.js";
import { play, resultOf, TODAY } from "./helpers.mjs";

const conditions = r => [r.when, ...r.needs.map(n => n.if), ...r.stops.map(s => s.if), ...r.doubts.map(d => d.if)];
const plain = s => s.replace(/[’‘]/g, "'").replace(/\s+/g, " ");
// The saved law texts stay on the maker's computer, because we may not republish them. The daily job on GitHub has none.
const haveLaw = existsSync(new URL("../library/rules/us/", import.meta.url)) ? false : "the saved law texts are not in this copy";

for (const country of ["US", "CA"]) {
  const pack = PACKS[country], { rules, facts } = pack;
  for (const rule of rules) {
    test(`${rule.id}: example`, () => {
      const { run, readings } = play(rule.example, { pack });
      for (const [id, r] of Object.entries(readings)) assert.ok(["ok", "confirm"].includes(r.status), `${id}: ${r.say}`);
      const r = resultOf(run, rule.id);
      assert.equal(r.state, rule.expect, inWords(r, facts));
      if (rule.amount_is) assert.deepEqual([r.amount.min, r.amount.max], rule.amount_is);
      assert.doesNotMatch(JSON.stringify(run.results), /₹/, "a dollar rule must not show rupees");
    });
    for (const m of rule.mistakes) test(`${rule.id}: ${m.did}`, () => {
      const r = resultOf(play({ ...rule.example, ...m.change }, { pack }).run, rule.id), e = m.expect;
      assert.equal(r.state, e.state, inWords(r, facts));
      if (e.ask) assert.ok(r.ask.includes(e.ask), `asks ${r.ask}`);
      if (e.says) assert.ok(JSON.stringify(r).toLowerCase().includes(e.says.toLowerCase()), `missing "${e.says}" in ${JSON.stringify(r)}`);
      if (e.amount) assert.deepEqual([r.amount.min, r.amount.max], e.amount);
      if (e.state === "ruled_out") assert.ok(r.reasons[0]?.length > 10);
      for (const key of ["did", "why", "harm", "guard"]) assert.ok(m[key]?.length > 8, `${key} is missing`);
    });
  }
  test(`${country}: every quote is in the saved official text`, { skip: haveLaw }, () => {
    for (const { id, source, status, amount } of rules) {
      if (status === "unverified") { assert.equal(amount.kind, "blocked"); continue; }
      assert.ok(plain(readFileSync(new URL(`../library/rules/${source.file}`, import.meta.url), "utf8")).includes(plain(source.quote)), `${id}: ${source.quote}`);
      assert.match(source.url, /^https:\/\//); assert.ok(source.para);
    }
  });
  test(`${country}: rules use known facts, and every question is used`, () => {
    const used = new Set(["death_date"]);
    for (const r of rules) {
      assert.ok(r.mistakes.length >= 2, r.id);
      for (const f of [...conditions(r).flatMap(c => [...factsIn(c)]), ...r.clocks.map(c => c.from), ...(r.amount.fact ? [r.amount.fact] : []), ...(r.amount.when ? factsIn(r.amount.when) : [])]) { assert.ok(facts[f], `${r.id}: ${f}`); used.add(f); }
    }
    assert.deepEqual(Object.keys(facts).filter(f => !used.has(f)), []);
    assert.equal(new Set(rules.map(r => r.id)).size, rules.length);
  });
  test(`${country}: a missing or unknown fact never gives a likely result that it could change`, () => {
    for (const rule of rules.filter(r => r.expect === "likely")) for (const gone of Object.keys(rule.example).filter(f => conditions(rule).some(c => factsIn(c).has(f)))) {
      const rest = { ...rule.example }; delete rest[gone];
      if (resultOf(play(rest, { pack }).run, rule.id).state === "likely") {
        const every = { yesno: ["yes", "no"], choice: facts[gone].options?.map(o => o.id), date: ["1 January 2024", "20 December 2026"], int: ["5", "45", "63", "80"] }[facts[gone].type];
        for (const a of every) assert.equal(resultOf(play({ ...rest, [gone]: a }, { pack }).run, rule.id).state, "likely", `${rule.id} changes with ${gone}=${a}`);
      } else assert.notEqual(resultOf(play({ ...rest, [gone]: "don't know" }, { pack }).run, rule.id).state, "likely", `${rule.id}: unknown ${gone}`);
    }
  });
}

test("an invented dollar amount is caught, a real one is not", () => {
  const { run, values } = play({ death: "yes", death_date: "12 November 2026", relation: "spouse_home", paid_in: "yes" }, { pack: PACKS.US }), input = { results: run.results, values, today: TODAY };
  assert.deepEqual(checkExplanation("Social Security may pay $255.", input), []);
  for (const bad of ["You may get $2,550.", "It pays 5,000 dollars.", "About $5k is due.", "Ask for US$1,000."]) assert.equal(checkExplanation(bad, input)[0]?.kind, "amount", bad);
});
test("a whole case runs on another country's rules", async () => {
  const c = new Case({ today: TODAY, pack: PACKS.CA });
  for (const [f, a] of Object.entries(PACKS.CA.rules[0].example)) { await c.propose(f, a, "user"); assert.ok((await c.confirm(f)).ok, f); }
  assert.equal(c.run.results.find(r => r.rule === "CA-CPP-DEATH").amount.max, 5000);
  assert.ok(c.run.results.every(r => r.rule.startsWith("CA-")));
  assert.ok((await c.approve("CA-CPP-DEATH", { to: "Service Canada" })).ok);
});
test("a replaced model answer still works while another country's questions are open", async () => {
  const c = new Case({ today: TODAY, pack: PACKS.US });
  for (const [f, a] of [["death", "yes"], ["death_date", "12 November 2026"]]) { await c.propose(f, a, "user"); await c.confirm(f); }
  const { text, problems } = await c.explained("You will get $90,000.");
  assert.ok(problems.length); assert.doesNotMatch(text, /90,000/); assert.match(text, /relationship|Who are you/);
});
