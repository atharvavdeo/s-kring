// Look up a policy from the terminal: npm run policy -- "star comprehensive" --event 2026-12-10
import { load } from "./update.mjs";
import { find, insurerRecord, policyCard } from "./lookup.mjs";

const args = process.argv.slice(2), dates = {}, words = [];
for (let i = 0; i < args.length; i++) { const k = args[i].match(/^--(death|event|admission|discharge)$/)?.[1]; if (k) { const d = args[++i]; if (!/^\d{4}-\d\d-\d\d$/.test(d || "")) { console.error("Write dates as 2026-12-10."); process.exit(1); } dates[k] = d; } else words.push(args[i]); }
const { insurers, policies } = load(), got = find(Object.values(policies), words.join(" "));
const p = got.exact || (got.options.length === 1 ? got.options[0] : null);
if (!p) { console.log(got.options.length ? `Which one?\n${got.options.map(o => `- ${o.name} (${o.uin})${o.gone ? ", no longer sold" : ""}`).join("\n")}` : "No policy with that name."); process.exit(0); }
const c = policyCard(p, { dates, today: new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10) }), r = insurerRecord(insurers, p.insurer);
console.log([`${c.name} (${c.uin})${c.withdrawn ? `\nNo longer sold, seen ${c.withdrawn}. It still counts if you hold it.` : ""}`, c.reading,
  c.tell_by ? `\nTELL THEM BY ${c.tell_by.show}${c.tell_by.passed ? ". That date has passed. " + c.tell_by.late : ""} (${c.tell_by.text})` : c.tell ? `\n${c.tell}` : "",
  ...c.facts.map(f => `\n${f.label}: ${f.text}\n  Policy says: "${f.quote}"${f.clause ? ` (${f.clause})` : ""}${f.note ? `\n  Note: ${f.note}` : ""}${f.warning ? `\n  ${f.warning}` : ""}`),
  r?.settled || r?.refused ? `\n${r.name}: ${[r.settled && `settled ${r.settled.value}% of claims in ${r.settled.year}${r.settled.middle != null ? ` (middle of ${r.settled.compared_with} similar insurers: ${r.settled.middle}%)` : ""}`, r.refused && `refused ${r.refused.value}% in ${r.refused.year}${r.refused.middle != null ? ` (middle: ${r.refused.middle}%)` : ""}`].filter(Boolean).join("; ")}. ${r.note}` : "",
  `\nSource: ${c.credit.name}, ${c.credit.url}`].filter(Boolean).join("\n"));
