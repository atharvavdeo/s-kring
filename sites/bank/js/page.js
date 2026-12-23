import { claimPapers, claimStatus, CLAIMS } from "./office.js";
const $ = id => document.getElementById(id), p = (t, tag = "p") => Object.assign(document.createElement(tag), { textContent: t });
export function showPapers(args) {
  const r = claimPapers(args), ul = document.createElement("ul"); if (r.ok) { ul.append(...r.papers.map(x => p(x, "li"))); $("nominee").value = args.nominee; }
  $("paper-answer").replaceChildren(...(r.ok ? [ul, p(r.note), p(`Rule: ${r.rule}.`)] : [p(r.reason)])); return r;
}
export function showClaim(args) {
  const r = claimStatus(args);
  $("answer").replaceChildren(...(r.ok ? [p(r.say, "h3"), p(`Claim ${r.reference}, asked for on ${r.asked_on}.`)] : [p(r.reason)])); return r;
}
$("papers").addEventListener("submit", e => { e.preventDefault(); showPapers({ nominee: $("nominee").value }); });
$("check").addEventListener("submit", e => { e.preventDefault(); showClaim({ reference: $("reference").value }); });
$("samples").append(...CLAIMS.map(c => p(c.reference, "li")));
