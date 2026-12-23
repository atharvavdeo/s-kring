// Draws the page from the desk, and passes what the visitor does back to it.
import { PolicyDesk, FIELDS, shown } from "./policy-desk.js";
import { POLICY } from "./policy-data.js";
import { rupees } from "../engine/parse.js";
import { show } from "../engine/dates.js";

const $ = id => document.getElementById(id);
const make = (tag, props = {}, ...children) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (["className", "textContent", "type", "id", "value", "htmlFor", "rows", "hidden"].includes(k)) e[k] = v; else e.setAttribute(k, v);
  e.append(...children);
  return e;
};

const KEY = "kestrel-my-details";
const saved = {
  get() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } },
  set(v) { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch { /* storage is off: nothing is kept */ } },
};
export const desk = new PolicyDesk({ saved, onChange: () => draw() });

// ---- claim form boxes
const boxes = new Map();
for (const f of FIELDS) {
  const id = `f-${f.id}`, help = `${id}-help`;
  const options = f.kind === "yesno" ? [{ id: "yes", label: "Yes" }, { id: "no", label: "No" }] : f.options;
  const input = options ? make("select", { id }, make("option", { value: "", textContent: "Choose" }), ...options.map(o => make("option", { value: o.id, textContent: o.label })))
    : f.kind === "long" ? make("textarea", { id, rows: 3 }) : make("input", { id });
  input.setAttribute("aria-describedby", help);
  const mark = make("span", { className: "by", textContent: "", hidden: true });
  const need = make("span", { className: "need", textContent: "" });
  const message = make("span", { className: "message", id: help, textContent: f.hint || "" });
  const picks = make("span", { className: "picks" });
  const row = make("p", { className: f.kind === "long" ? "wide" : "" }, make("label", { htmlFor: id, textContent: f.label }), need, mark, input, message, picks);
  const box = { f, input, mark, need, message, picks, row };
  boxes.set(f.id, box);
  input.addEventListener("change", () => tell(box, desk.type(f.id, input.value)));
  $("fields").append(row);
}
function tell(box, result) {
  box.picks.replaceChildren();
  box.message.textContent = result.ok ? box.f.hint || "" : result.reason;
  box.input.setAttribute("aria-invalid", String(!result.ok));
  for (const o of result.options || []) {
    const b = make("button", { type: "button", className: "pick", textContent: o.label });
    b.addEventListener("click", () => { desk.choose(box.f.id, o.value); tell(box, { ok: true }); });
    box.picks.append(b);
  }
}

// ---- drawing
let drawnClauses = null, clauseRows = new Map(), drawnVersion = -1;
function drawPolicy() {
  const own = !!desk.own;
  $("policy-lead").textContent = own ? `You are reading text you pasted, split into ${desk.clauses.length} parts.` : `${POLICY.car}. Policy ${POLICY.number}, held by ${POLICY.holder}.`;
  $("policy-facts").hidden = own; $("policy-bought").hidden = own;
  if (!own) {
    $("policy-facts").replaceChildren(...[["Covers", `${show(POLICY.start)} to ${show(POLICY.end)}`], ["Most we pay for your car", rupees(POLICY.carValue)], ["You pay on each claim", rupees(desk.share)]].map(([k, v]) => make("div", {}, make("dt", { textContent: k }), make("dd", { textContent: v }))));
    $("policy-bought").replaceChildren(...[["In this policy", POLICY.bought, "yes"], ["Not in this policy", POLICY.notBought, "no"]].map(([title, list, cls]) => make("div", { className: cls }, make("h3", { textContent: title }), make("ul", {}, ...list.map(t => make("li", { textContent: t }))))));
  }
  clauseRows = new Map();
  const groups = new Map();
  for (const c of desk.clauses) groups.set(c.group, [...(groups.get(c.group) || []), c]);
  $("clauses").replaceChildren(...[...groups].map(([name, list]) => make("div", { className: "group" }, make("h3", { textContent: name }), ...list.map(c => {
    const row = make("article", { className: "clause", tabindex: "-1" }, make("span", { className: "num", textContent: c.id }), make("div", {}, ...(c.text.startsWith(c.title) ? [] : [make("h4", { textContent: c.title })]), make("p", { textContent: c.text })));
    clauseRows.set(c.id, row);
    return row;
  }))));
  drawnClauses = desk.clauses;
}
function goTo(id) { const row = clauseRows.get(id); row?.scrollIntoView({ block: "center" }); row?.focus(); }
function draw() {
  if (drawnClauses !== desk.clauses) drawPolicy();
  for (const [id, row] of clauseRows) row.className = desk.marked.includes(id) ? "clause marked" : "clause";
  const review = desk.review(), missing = new Set(review.missing.map(m => m.field));
  if (drawnVersion !== desk.version) for (const [id, box] of boxes) {
    const v = desk.form[id];
    // Text the visitor is still being asked about stays as typed.
    if (v || box.input.getAttribute("aria-invalid") !== "true") {
      const next = !v ? "" : box.f.kind === "yesno" ? (v.value ? "yes" : "no") : id === "what" ? v.value : shown(box.f, v.value);
      if (box.input.value !== next) box.input.value = next;
      if (v) tell(box, { ok: true });
    }
    box.mark.hidden = v?.by !== "assistant";
    box.mark.textContent = v?.by === "assistant" ? "Filled by the assistant" : "";
    box.row.className = [box.f.kind === "long" ? "wide" : "", v?.by === "assistant" ? "filled" : ""].join(" ").trim();
  }
  drawnVersion = desk.version;
  for (const [id, box] of boxes) box.need.textContent = missing.has(id) ? "Needed" : "";
  $("warnings").replaceChildren(...review.warnings.map(w => make("li", { textContent: w.clause ? `${w.say} (clause ${w.clause})` : w.say })));
  $("claim-undo").disabled = !desk.undoStack.length;
  $("trail").replaceChildren(...[...desk.trail].reverse().map(t => make("li", { className: t.kind }, make("span", { textContent: t.say }), ...t.clauses.slice(0, 12).map(id => {
    const b = make("button", { type: "button", className: "chip", textContent: id, "aria-label": `Go to clause ${id}` });
    b.addEventListener("click", () => goTo(id));
    return b;
  }))));
}

// ---- buttons
$("own-read").addEventListener("click", () => {
  const r = desk.usePolicyText($("own-text").value);
  $("own-status").textContent = !r.ok ? r.reason : `Read ${r.parts} parts.${r.cut ? " The text was very long, so only the first 400 parts were kept." : ""}${r.removed ? ` Removed ${r.removed} that tried to give the assistant orders.` : ""}`;
});
$("own-sample").addEventListener("click", () => { desk.useSample(); $("own-status").textContent = "Showing the sample policy."; });

const mine = { name: $("my-name"), phone: $("my-phone"), email: $("my-email") };
const showMine = () => { for (const k of Object.keys(mine)) mine[k].value = desk.details[k] || ""; };
$("my-save").addEventListener("click", () => {
  const r = desk.saveDetails({ name: mine.name.value, phone: mine.phone.value, email: mine.email.value });
  $("my-status").textContent = !r.ok ? r.reason : r.saved.length ? "Saved in this browser." : "Nothing to save.";
});
$("my-sample").addEventListener("click", () => { desk.saveDetails({ name: "Asha Rao", phone: "9876500000", email: "asha@example.com" }); showMine(); $("my-status").textContent = "Sample details saved."; });
$("my-remove").addEventListener("click", () => { desk.saveDetails({}); showMine(); $("my-status").textContent = "Removed from this browser."; });

$("claim-undo").addEventListener("click", () => { for (const b of boxes.values()) b.input.setAttribute("aria-invalid", "false"); drawnVersion = -1; desk.undo(); });
$("claim-form").addEventListener("submit", event => {
  event.preventDefault();
  const unsure = [...boxes.values()].find(b => b.input.getAttribute("aria-invalid") === "true");
  if (unsure) { $("claim-status").textContent = `Please finish "${unsure.f.label}" first.`; unsure.input.focus(); return; }
  const r = desk.submit({ expected_version: desk.version });
  $("claim-status").textContent = r.ok ? `Sample claim ${r.number} saved. ${r.note}` : r.reason;
  if (!r.ok && r.field) boxes.get(r.field)?.input.focus();
});

showMine();
draw();
