// The sample transport office and bank: right answers, reads only, nothing personal.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { checkVehicle, VEHICLES } from "../sites/transport/js/office.js";
import { claimPapers, claimStatus } from "../sites/bank/js/office.js";
import * as transport from "../sites/transport/bridge/bridge-actions.js";
import * as bank from "../sites/bank/bridge/bridge-actions.js";

test("the insurer is named for a crash inside the policy, and not outside it", () => {
  const a = checkVehicle({ number: "px-01-ab-4821", date: "20 December 2026" }, "2026-12-23");
  assert.equal(a.insured_that_day, true); assert.equal(a.insurer, "Kestrel Motor");
  // The model once filled in today for a crash whose date nobody gave.
  assert.equal(a.check_the_date, undefined);
  assert.match(checkVehicle({ number: "PX01AB4821", date: "23 December 2026" }, "2026-12-23").check_the_date, /another day/);
  assert.equal(checkVehicle({ number: "PX07TK0093", date: "1 December 2026" }, "2026-12-23").insured_that_day, false);
  assert.equal(checkVehicle({ number: "PX07TK0093", date: "9 November 2026" }, "2026-12-23").insured_that_day, true);
  assert.equal(checkVehicle({ number: "PX 11 BU 0256", date: "yesterday" }, "2026-12-23").insured_that_day, false);
});
test("a wrong number, no date and a date with two meanings are not guessed", () => {
  for (const x of [{ number: "PX 99", date: "20 December 2026" }, { number: "PX 01 AB 4821", date: "" }, { number: "PX 01 AB 4821", date: "5/11/2026" }]) { const r = checkVehicle(x, "2026-12-23"); assert.equal(r.ok, false); assert.ok(r.reason); }
});
test("no vehicle uses a real state code, and no owner is stored", () => {
  for (const v of VEHICLES) { assert.match(v.number, /^PX /); assert.equal(v.owner, undefined); }
});
test("the bank's papers and claim dates", () => {
  assert.equal(claimPapers({ nominee: "yes" }).papers.length, 3); assert.equal(claimPapers({ nominee: "unknown" }).ok, false);
  assert.deepEqual([claimStatus({ reference: "nt 1001" }).all_papers_received_on, claimStatus({ reference: "NT-1001" }).paid], ["1 December 2026", false]);
  assert.equal(claimStatus({ reference: "NT-9" }).ok, false);
});
for (const [name, mod] of [["transport", transport], ["bank", bank]]) test(`${name} shares reads only, with named callers`, async () => {
  const shared = []; mod.registerActions({ register: a => shared.push(a) });
  const listed = JSON.parse(await readFile(new URL(`../sites/${name}/agent-manifest.json`, import.meta.url), "utf8")).actions.agentTools;
  assert.deepEqual(shared.map(a => a.name), listed);
  for (const a of shared) { assert.equal(a.effect, "read"); assert.equal(a.availability, "bridge"); assert.deepEqual(a.callerOrigins, mod.CALLERS); assert.ok(!mod.CALLERS.includes("*")); }
});
