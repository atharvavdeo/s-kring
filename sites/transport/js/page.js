import { checkVehicle, VEHICLES } from "./office.js";
const $ = id => document.getElementById(id), p = (t, tag = "p") => Object.assign(document.createElement(tag), { textContent: t });
export function showVehicle(args) {
  const r = checkVehicle(args);
  $("answer").replaceChildren(...(r.ok ? [p(r.say, "h3"), p(`${r.kind} ${r.number}, on ${r.crash_date}.`), ...(r.check_the_date ? [p(r.check_the_date)] : []), ...(r.policy_from ? [p(`Policy: ${r.policy_from} to ${r.policy_to}. It covers ${r.covers}.`)] : []), p(r.next)] : [p([r.reason, ...(r.options || [])].join(" "))]));
  return r;
}
$("check").addEventListener("submit", e => { e.preventDefault(); showVehicle({ number: $("number").value, date: $("date").value }); });
$("samples").append(...VEHICLES.map(v => p(`${v.number}, ${v.kind.toLowerCase()}`, "li")));
