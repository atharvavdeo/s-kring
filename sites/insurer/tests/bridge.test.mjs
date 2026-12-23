// What other sites get from this one: reads only, for named callers only, and nothing personal.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { registerActions, CALLERS } from "../bridge/bridge-actions.js";

const shared = []; registerActions({ register: a => shared.push(a) });
const by = Object.fromEntries(shared.map(a => [a.name, a]));

test("only reads are shared, through the bridge, with exact callers", async () => {
  const listed = JSON.parse(await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8")).actions.agentTools;
  assert.ok(CALLERS.length && !CALLERS.includes("*"));
  for (const a of shared) { assert.equal(a.effect, "read", a.name); assert.equal(a.availability, "bridge", a.name); assert.deepEqual(a.callerOrigins, CALLERS); assert.ok(listed.includes(a.name), a.name); }
  for (const never of ["fill_claim_form", "fill_my_details", "undo_form_change", "submit_claim"]) assert.ok(!by[never], never);
});

test("the shared state has the policy and no claim form", () => {
  const s = by.get_policy_state.execute({});
  assert.ok(s.policy && s.clauses.length); assert.equal(s.form, undefined);
});

test("a caller gets a cover answer with its clause", () => {
  assert.match(JSON.stringify(by.check_cover.execute({ situation: "flood" })), /4\.4/);
});
