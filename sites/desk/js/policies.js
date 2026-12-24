// The person's own policies. A PDF, a scan or a photo is read on this device. The person checks every value,
// and only then is it saved, with the file beside it, on this device. The AI is asked only when the person presses the button,
// and then it gets the text with names and long numbers covered.
import { FIELDS, KINDS, askPolicy, checkPolicy, fieldsFor, hide, join, labelOf, looksLikePolicy, readJson, readPolicy, rowsOf, shown, typed, uinIn } from "./cover.js";
import { checkup } from "./guides.js";
import { daysBetween } from "../engine/dates.js";

const make = (tag, props = {}, ...children) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (v === undefined || v === null || v === false) continue; if (k === "on") e.addEventListener("click", v); else if (k in e && k !== "list") e[k] = v; else e.setAttribute(k, v); } e.append(...children.filter(Boolean)); return e; };
const button = (words, on, className = "") => make("button", { type: "button", className, textContent: words, on });
const TYPE = Object.fromEntries(FIELDS.map(f => [f.id, f.type]));
const MAIN = ["insurer", "policy_no", "sum", "start", "end"];

export class Policies {
  constructor(desk, { load, onSaved = () => {} }) { this.desk = desk; this.load = load; this.onSaved = onSaved; }
  async lists() { const [{ policies }, { insurers }] = await Promise.all([this.load("index.json"), this.load("insurers.json")]); return { policies, insurers }; }

  // ---- reading
  async read(file, onPage) {
    const { readFile, rest } = await import("./scan.js"), got = await readFile(file, { onPage }); rest(); if (!got.ok) return got;
    const rows = got.pages.flatMap((p, n) => rowsOf(p, n + 1)), lists = await this.lists(), found = readPolicy(rows, { ...lists, scan: got.scan });
    return { ok: true, file, scan: got.scan, rows, found, policy: looksLikePolicy(rows) };
  }
  // From the chat's paperclip: open the drawer if this is a policy.
  async look(file) {
    const r = await this.read(file), pdf = /\.pdf$/i.test(file.name) || file.type === "application/pdf";
    if (r.ok && r.policy) { this.open(r); return { policy: true }; }
    return { policy: false, pdf, reason: r.ok ? "This photo does not look like a policy. Add a photo of its first page, or type the details under My case." : r.reason };
  }

  // ---- choosing how to add one
  start({ who = null } = {}) {
    this.adding = who; const status = make("p", { role: "status" }), pick = make("input", { type: "file", accept: "application/pdf,.pdf,image/*", hidden: true, tabIndex: -1, "aria-label": "Choose a PDF or a photo" });
    const got = async f => {
      if (!f) return; choose.disabled = true; status.textContent = "Reading it on this device…";
      try { const r = await this.read(f, n => { status.textContent = `Reading page ${n}…`; }); if (!box.open) return; if (r.ok) { box.close(); return void this.open(r); } status.textContent = r.reason; } catch { status.textContent = "This file could not be read. You can type the details instead."; }
      choose.disabled = false;
    };
    const choose = button("Choose a PDF or a photo", () => pick.click()); pick.addEventListener("change", () => { got(pick.files[0]); pick.value = ""; });
    const box = this.#dialog("Add my policy", make("p", { className: "note", textContent: "The first page is enough. It is read on this device and stays on this device." }), pick, status, make("p", { className: "row" }, choose, button("Type it in", () => { box.close(); this.open(); }, "quiet"), button("Close", () => box.close(), "quiet")));
    box.addEventListener("dragover", e => e.preventDefault()); box.addEventListener("drop", e => { e.preventDefault(); got(e.dataTransfer.files[0]); });
  }
  #dialog(title, ...inside) {
    this.box?.remove(); this.box = make("dialog", { className: "letter form own", "aria-labelledby": "own-heading" }, make("h2", { id: "own-heading", tabIndex: -1, textContent: title }), ...inside);
    document.body.append(this.box); this.box.showModal(); this.box.querySelector("h2").focus(); return this.box;
  }

  // ---- the drawer: what was read, for the person to check
  // r is a fresh reading. saved is a policy already on this device. Neither means an empty drawer.
  // from: what is already known, such as an insurer found in a bank statement.
  open(r = null, saved = null, from = null) {
    let who = saved ? saved.who || "" : this.adding || ""; this.adding = null;
    const now = { kind: saved?.kind || from?.kind || r?.found.kind || "health", slug: saved?.slug ?? r?.found.slug ?? null, known: saved?.known ?? r?.found.known ?? false, extra: saved?.extra || r?.found.extra || {}, fields: saved ? Object.fromEntries(Object.entries(saved.values).map(([k, value]) => [k, { value, sure: true }])) : { ...(r?.found.fields || {}), ...Object.fromEntries(Object.entries(from?.values || {}).map(([k, value]) => [k, { value, sure: true }])) } };
    const mine = new Set(), rows = make("div", { className: "boxes two" }), more = make("div", { className: "boxes two" }), fold = make("details", {}, make("summary", { textContent: "Add more" }), more), status = make("p", { role: "status" }), kind = make("select", { id: "own-kind" }, ...Object.entries(KINDS).map(([id, words]) => make("option", { value: id, textContent: words })));
    const inputs = {}, bad = new Set();
    const draw = () => {
      kind.value = now.kind; const had = Object.fromEntries(Object.entries(inputs).filter(([id]) => mine.has(id)).map(([id, i]) => [id, i.value])); for (const k of Object.keys(inputs)) delete inputs[k];
      const line = f => {
        const x = now.fields[f.id], id = `own-${f.id}`, doubt = x && !x.sure && !mine.has(f.id), input = inputs[f.id] = make("input", { id, type: "text", autocomplete: "off", value: had[f.id] ?? shown(f.type, x?.value) });
        const row = make("div", { className: `box${doubt ? " doubt" : ""}` }, make("label", { htmlFor: id, textContent: labelOf(f.id, now.kind) }), input);
        if (doubt) { input.setAttribute("aria-describedby", `${id}-how`); row.append(make("small", { id: `${id}-how` }, make("b", { textContent: "Check this." }), " ", make("span", { textContent: "The paper says:" }), " ", make("q", { className: "said", dir: "auto", textContent: x.quote || "" }))); if (x.other) row.append(button(shown(f.type, x.other), () => { input.value = shown(f.type, x.other); input.dispatchEvent(new Event("input")); }, "quiet pick said")); }
        input.addEventListener("input", () => { mine.add(f.id); bad.delete(f.id); row.classList.remove("doubt", "bad"); row.querySelectorAll("small, .pick").forEach(e => e.remove()); }); return row;
      };
      const all = fieldsFor(now.kind), first = all.filter(f => now.fields[f.id] || mine.has(f.id) || MAIN.includes(f.id)); const look = f => now.fields[f.id] && !now.fields[f.id].sure && !mine.has(f.id); first.sort((a, b) => !!look(b) - !!look(a)); rows.replaceChildren(...first.map(line)); const rest = all.filter(f => !first.includes(f)); more.replaceChildren(...rest.map(line)); fold.hidden = !rest.length;
      const n = first.filter(look).length; lead.textContent = !r ? "Copy these from the first page of the policy." : n ? "Check each line against your paper, the marked ones first." : "Check each line against your paper."; return n;
    };
    const whose = make("select", { id: "own-who", className: "said" }, make("option", { value: "", textContent: "Me" }), ...this.desk.people.map(p => make("option", { value: p.id, textContent: p.name }))); whose.value = who; whose.addEventListener("change", () => { who = whose.value; });
    const lead = make("p", { className: "note" }); kind.addEventListener("change", () => { now.kind = kind.value; draw(); });
    const clean = r && button("Clean up with AI", async () => {
      clean.disabled = true; status.textContent = "The AI is tidying the text…";
      try {
        const covered = hide(r.rows, ["holder", "insured", "nominee"].map(k => now.fields[k]?.value)), before = { kind: now.kind, slug: now.slug, known: now.known, extra: now.extra, fields: now.fields }, ai = checkPolicy(await this.ask(askPolicy(covered.text.slice(0, 9000))), covered); if (!this.box?.open) return;
        const all = join(before, ai, r.scan); for (const id of mine) if (before.fields[id]) all.fields[id] = before.fields[id]; else delete all.fields[id]; now.kind = all.kind; now.fields = all.fields; const n = draw();
        status.textContent = n ? "Done. The marked lines still need your eyes." : "Done. The AI and the plain reader agree."; ai_row.hidden = true;
      } catch (e) { status.textContent = e?.plain || "The AI could not be reached. The lines above were read without it, so you can go on."; clean.disabled = false; }
    }, "quiet");
    const ai_row = clean && make("div", { className: "ai" }, clean, make("small", { textContent: "Sends the text to the free AI. Names and long numbers are covered first. The file stays here." }));
    const keep = make("input", { type: "checkbox", className: "switch", checked: this.desk.keep }), mine_file = saved && this.desk.files.find(f => f.cover === saved.id);
    const go = button("Save", async () => {
      const values = {}; bad.clear(); this.box.querySelectorAll(".bad small").forEach(e => e.remove());
      for (const [id, i] of Object.entries(inputs)) {
        const x = now.fields[id], v = !mine.has(id) && x ? { ok: true, value: x.value } : typed(TYPE[id], i.value), row = i.closest(".box"); row.classList.toggle("bad", !v.ok);
        if (!v.ok) { bad.add(id); row.append(make("small", { textContent: v.say })); } else if (v.value !== undefined) values[id] = v.value;
      }
      if (!bad.size && values.start && values.end && values.end <= values.start) { bad.add("end"); inputs.end.closest(".box").classList.add("bad"); inputs.end.closest(".box").append(make("small", { textContent: "The end must be after the start." })); }
      if (bad.size) { const i = inputs[[...bad][0]]; i.closest("details")?.setAttribute("open", ""); return void i.focus(); }
      if (!Object.keys(values).length) return void (status.textContent = "Fill in at least one line.");
      go.disabled = true; const cover = await this.settle({ id: saved?.id, ...(who && { who }), kind: now.kind, extra: now.kind === "motor" ? now.extra : {}, values });
      try { if (keep.checked !== this.desk.keep) await this.desk.setKeep(keep.checked); } catch { this.desk.keep = false; }
      cover.id ||= `p${Date.now().toString(36)}`; const done = await this.desk.saveCover(cover); if (r?.file) await this.files?.add(r.file, { cover: cover.id, who: who || null }).catch(() => {}); this.box.close(); this.onSaved(done);
    });
    this.#dialog(saved ? "My policy" : "Is this your policy?", lead, make("div", { className: "boxes" }, make("div", { className: "box" }, make("label", { htmlFor: "own-kind", textContent: "Kind" }), kind), this.desk.people.length ? make("div", { className: "box" }, make("label", { htmlFor: "own-who", textContent: "Whose policy" }), whose) : null), saved ? this.ready(saved) : null, rows, fold, ai_row, make("label", { className: "check" }, make("span", { textContent: "Keep my case on this device. Anyone who uses this browser could open it." }), keep), status, make("p", { className: "row" }, go, mine_file && button("See the paper", () => { this.box.close(); this.files.show(mine_file.id); }, "quiet"), saved && this.share && button("Share", () => { this.box.close(); this.shareOne(saved); }, "quiet"), saved && button("Remove", () => { this.desk.dropCover(saved.id); this.box.close(); }, "quiet"), button("Close", () => this.box.close(), "quiet")));
    if (!r && !saved) this.box.querySelector("h2").textContent = "Type in your policy"; draw();
  }
  // Typed or read, the insurer and the product number are matched with the official lists.
  async settle(c) {
    try {
      const { policies, insurers } = await this.lists(), u = c.values.uin && uinIn(c.values.uin, policies), flat = s => String(s || "").toLowerCase().replace(/[^a-z]+/g, " ").trim(), name = flat(c.values.insurer);
      if (u?.policy) { c.known = true; c.slug = u.policy.insurer; Object.assign(c.values, { uin: u.value, plan: u.policy.name, insurer: insurers[u.policy.insurer]?.name || c.values.insurer }); return c; }
      const hit = name.length > 2 && Object.entries(insurers).filter(([, i]) => [i.name, i.short].some(n => flat(n) === name || name.length > 5 && flat(n).startsWith(name))); c.known = false; c.slug = hit?.length === 1 ? hit[0][0] : null; if (c.slug) c.values.insurer = insurers[c.slug].name;
    } catch { c.known = false; c.slug = null; } return c;
  }
  async ask(messages) {
    const say = plain => Object.assign(new Error(plain), { plain }); this.service ||= fetch(new URL("../agent-manifest.json", import.meta.url)).then(r => r.json()).then(m => m.llm_router.base_url.replace(/\/$/, ""));
    const url = await this.service; let r; const { model } = await fetch(`${url}/models`, { signal: AbortSignal.timeout(8000) }).then(x => x.json()).then(x => ({ model: x.data?.[0]?.id }));
    try { r = await fetch(`${url}/chat/completions`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model, messages, temperature: 0, max_tokens: 1800, stream: false, response_format: { type: "json_object" } }), signal: AbortSignal.timeout(45000) }); } catch { throw say("The AI could not be reached. The lines above were read without it, so you can go on."); }
    if (!r.ok) throw say(r.status === 429 ? "Your free AI messages are used up for now. The lines above were read without it, so you can go on." : "The free AI is resting. The lines above were read without it, so you can go on.");
    const data = readJson((await r.json())?.choices?.[0]?.message?.content); if (!data) throw say("The AI's answer could not be read. The lines above were read without it, so you can go on."); return data;
  }

  // ---- how ready a saved policy is, and what would make it stronger
  check(c) { return checkup(c, { today: this.desk.today, paper: this.desk.files.some(f => f.cover === c.id), shared: this.desk.shared.has(c.id), days: daysBetween }); }
  ready(c) {
    const k = this.check(c), row = (x, ok) => make("li", { className: ok ? "ok" : "" }, make("span", { textContent: x.say }));
    return make("details", { className: "ready", open: k.todo.length > 0 }, make("summary", {}, make("i", { className: "dome", "aria-hidden": "true", style: `--v:${k.score}` }), make("span", { textContent: k.todo.length ? "Make it stronger" : "This policy is ready" }), k.todo.length ? make("small", { textContent: k.todo.length === 1 ? "1 thing to do" : `${k.todo.length} things to do` }) : null), make("ul", { className: "ready-list" }, ...k.todo.map(x => row(x)), ...k.done.map(x => row(x, true))), this.howTo && button("How to make a policy stronger", () => { this.box.close(); this.howTo("strengthen"); }, "quiet tiny"));
  }
  // One line about a policy, for a family chat.
  line(c) { const v = c.values; return [KINDS[c.kind], v.insurer, v.plan, v.policy_no && `policy number ${v.policy_no}`, v.sum && `cover ${this.desk.money(v.sum)}`, v.end && `until ${shown("date", v.end)}`, v.helpline && `claims number ${v.helpline}`].filter(Boolean).join(", "); }
  shareOne(c) {
    const f = this.desk.files.find(x => x.cover === c.id);
    this.share.open({ title: "Share this policy", text: `${this.line(c)}\n\nThe paper is with me. Keep this message, in case you ever need to claim.`, file: f ? async () => new File([await this.files.blob(f.id)], `policy.${f.pdf ? "pdf" : "jpg"}`, { type: f.pdf ? "application/pdf" : "image/jpeg" }) : null, onShared: () => { this.desk.shared.add(c.id); this.desk.touch(); } });
  }

  // ---- under My case
  tiles() {
    const ended = c => c.values.end && c.values.end < this.desk.today, small = c => this.desk.files.find(f => f.cover === c.id)?.small;
    return [...this.desk.covers.filter(this.fits || (() => true)).map(c => make("li", {}, make("button", { type: "button", className: `tile answer${small(c) ? " pictured" : ""}`, on: () => this.open(null, c) }, small(c) && make("img", { src: small(c), alt: "" }), make("small", { textContent: KINDS[c.kind] }), make("b", { className: "said", textContent: c.values.insurer || c.values.plan || c.values.policy_no || "My policy" }), make("span", {}, c.values.sum && make("span", { textContent: this.desk.money(c.values.sum) }), c.values.sum && c.values.end && ", ", c.values.end && make("span", { textContent: `${ended(c) ? "ended" : "until"} ${shown("date", c.values.end)}` })), make("i", { textContent: this.check(c).todo.length ? "Make it stronger" : "Ready" })))),
      make("li", {}, make("button", { type: "button", className: "tile answer add", on: () => this.start(this.addingFor?.() || {}) }, make("b", { textContent: "Add a policy" }), make("small", { textContent: "PDF, photo or typed" })))];
  }
}
