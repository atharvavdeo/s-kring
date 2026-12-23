import { FACTS } from "../engine/facts.js";
import { RULES } from "../engine/rules/index.js";
import { read } from "../engine/parse.js";
import { runRules } from "../engine/engine.js";
export const TODAY = "2026-12-23";

// Types each answer the way a person would, then runs the engine.
export function play(answers, { pick = true, pack = { facts: FACTS, rules: RULES } } = {}) {
  const values = {}, unknowns = [], readings = {};
  for (const [id, raw] of Object.entries(answers)) {
    if (raw === null) continue;
    if (!pack.facts[id]) throw new Error(`Unknown fact ${id}`);
    const r = readings[id] = read(pack.facts[id], raw, { today: TODAY });
    if (r.status === "ok" || r.status === "confirm") values[id] = r.value;
    else if (r.status === "choose" && pick) values[id] = r.options[0].value;
    else if (r.status === "unknown") unknowns.push(id);
  }
  return { readings, values, unknowns, run: runRules({ values, unknowns, today: TODAY, ...pack }) };
}
export const resultOf = (run, id) => run.results.find(r => r.rule === id);
