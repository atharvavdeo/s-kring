// Writes MISTAKES.md from the rules, so the document can never drift from the tests.
import { writeFileSync } from "node:fs";
import { PACKS } from "../engine/packs/index.js";
const ALL = Object.values(PACKS).flatMap(p => p.rules), count = l => l.reduce((n, r) => n + r.mistakes.length, 0);
const cell = s => String(s).replace(/\|/g, "\\|");
const outcome = m => {
  const words = { likely: "Still likely", possible: "Possible, not promised", need_fact: "Stops and asks", ruled_out: "Ruled out, with the reason" }[m.expect.state];
  const extra = m.expect.clash ? " (clash shown)" : m.expect.problem ? { choose: " (picks a reading)", confirm: " (asks to confirm)", bad: " (asks again)" }[m.expect.problem.status] : "";
  return words + extra;
};
const groups = { death: "After a death", crash: "After a road crash", hospital: "In hospital", complaint: "When an insurer refuses", bank_trouble: "Money stuck with a bank", any: "After any of these" };
let out = `# Human mistakes and what we do about them

This file is made by \`npm run docs\` from the rules. Each row is also a test in \`tests/rules.test.mjs\` or \`tests/packs.test.mjs\`, which types the mistake the way a person would and checks the result.

${ALL.length} rules, ${count(ALL)} mistakes: ${Object.values(PACKS).map(p => `${p.name} ${p.rules.length} rules`).join(", ")}.

## Mistakes that can happen in any answer

These are handled once, for every question, and tested in \`tests/reading.test.mjs\`.

| What someone types | What happens |
| --- | --- |
| \`05/11/2026\` | Both dates are shown and the person picks one. |
| \`11/13/2026\` | Read as month first, then confirmed in words. |
| \`31 November\` or \`29 Feb 2026\` | Refused, with the number of days in that month. |
| \`12 November\` without a year | The latest past date is offered to confirm. |
| \`kal\`, \`parso\`, \`3 din pehle\`, \`Monday\` | Turned into a date and shown to confirm. |
| \`last week\`, \`2 months ago\` | Refused as too rough for a deadline. |
| A date in the future | Refused for anything that has already happened. |
| \`15\` for an amount | Asks whether "thousand" or "lakh" was left out. |
| \`2,OO,OOO\`, \`22,000,00\`, \`about 3 lakh\` | The figure is shown to confirm. |
| \`10-15 lakh\`, \`85.000\`, \`-5000\`, \`$5000\` | Refused, with the reason. |
| \`3 लाख\`, \`dhai lakh\`, \`हाँ\`, \`nahi\` | Read normally. |
| \`5\` for time covered | Asks whether it is months or years. |
| \`yes and no\` | Asked again. |
| \`pata nahi\`, \`not sure\` | Accepted. The result becomes "possible" and says where to look. |
| Two dates in the wrong order | The clash is shown, and results that use those dates wait. |
| Changing an answer after approving a paper | Every approval is cancelled and results are worked out again. |
| Clicking Send twice | Only one is sent. |
`;
for (const pack of Object.values(PACKS)) for (const [event, title] of Object.entries(groups)) {
  const mine = pack.rules.filter(r => r.event === event); if (!mine.length) continue;
  out += `\n## ${pack.name}: ${title[0].toLowerCase()}${title.slice(1)}\n`;
  for (const r of mine) {
    out += `\n### ${r.title}\n\nRule \`${r.id}\`. Source: ${!r.source ? "none yet, so no amount or date is shown" : r.source.url ? `[${r.source.name}](${r.source.url})` : r.source.name}${r.source?.para ? `, ${r.source.para}` : ""}. Status: ${r.status}.\n\n| What they did | Why | What it could cost | What stops it | Result |\n| --- | --- | --- | --- | --- |\n`;
    for (const m of r.mistakes) out += `| ${[m.did, m.why, m.harm, m.guard, outcome(m)].map(cell).join(" | ")} |\n`;
  }
}
writeFileSync(new URL("../MISTAKES.md", import.meta.url), out);
const shown = (out.match(/^Rule `/gm) || []).length; if (shown !== ALL.length) throw new Error(`${ALL.length - shown} rules are missing from the document`);
console.log(`${ALL.length} rules, ${count(ALL)} mistakes`);
