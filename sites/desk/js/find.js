// The page for lost policies: a bank statement, a half-remembered name, an old receipt, and where else to look.
// The statement is read on this device and is not kept. What is found is offered, never taken as true.
import { button, link, make } from "./make.js";
import { guess, readStatement, signsIn } from "./lost.js";
import { LOOK } from "./guides.js";
import { insurerIn, rowsOf, shown } from "./cover.js";

export class Finder {
  constructor(desk, { policies, openPolicy, onNoted }) { Object.assign(this, { desk, policies, openPolicy, onNoted }); this.box = document.getElementById("lost-find"); this.finds = null; this.#build(); }
  #build() {
    const pick = accept => make("input", { type: "file", accept, hidden: true }), sheet = pick("application/pdf,.pdf,image/*"), old = pick("application/pdf,.pdf,image/*");
    this.status = make("p", { role: "status" }); this.said = make("p", { role: "status" }); this.list = make("ul", { className: "finds tiles" }); this.maybe = make("ul", { className: "finds tiles" }); this.places = make("ul", { className: "tiles two look-list" });
    this.input = make("input", { id: "lost-text", autocomplete: "off", placeholder: "For example LIC something Anand" });
    sheet.addEventListener("change", () => { const f = sheet.files[0]; sheet.value = ""; if (f) this.statement(f); }); old.addEventListener("change", () => { const f = old.files[0]; old.value = ""; if (f) this.receipt(f); });
    const form = make("form", { className: "search" }, make("label", { htmlFor: "lost-text", textContent: "What do you remember of the name?" }), make("div", {}, this.input, make("button", { type: "submit", textContent: "Find" }))); form.addEventListener("submit", e => { e.preventDefault(); this.remember(this.input.value); });
    this.lock = make("form", { className: "search", hidden: true }); this.secret = make("input", { id: "lost-lock", type: "password", autocomplete: "off" }); this.lock.append(make("label", { htmlFor: "lost-lock", textContent: "The PDF's password. It stays on this device." }), make("div", {}, this.secret, make("button", { type: "submit", textContent: "Open" }))); this.lock.addEventListener("submit", e => { e.preventDefault(); const p = this.secret.value; this.secret.value = ""; if (p && this.locked) this.statement(this.locked, p); });
    this.box.replaceChildren(
      make("section", { className: "tile" }, make("h2", { textContent: "Search a bank statement" }), make("p", { className: "note", textContent: "Shows insurance, pension and loan payments. It is read on this device and not kept." }), make("p", { className: "row" }, button("Choose a statement", () => sheet.click()), sheet), this.lock, this.status, this.list),
      make("section", { className: "tile" }, make("h2", { textContent: "Remember only part of the name?" }), form, make("p", { className: "row" }, button("Use a photo of an old receipt", () => old.click(), "quiet"), old), this.said, this.maybe),
      make("h2", { textContent: "Where else to look" }), this.places);
    this.draw();
  }
  draw() {
    const had = this.places.contains(document.activeElement) && document.activeElement.value;
    this.places.replaceChildren(...LOOK.map(x => { const id = `look:${x.id}`, box = make("input", { type: "checkbox", value: id, checked: this.desk.ticks.has(id) }); box.addEventListener("change", () => this.desk.tick(id, box.checked)); return make("li", { className: "tile" }, make("label", { className: "check" }, box, make("span", {}, make("b", { textContent: x.title }), make("small", { textContent: x.say }))), x.source ? make("p", { className: "note" }, "Source: ", link(x.source.url, x.source.name)) : null); }));
    if (had) this.places.querySelector(`[value="${had}"]`)?.focus();
    if (this.finds) this.#show();
  }
  async #read(file, tell, more = {}) { const { readFile } = await import("./scan.js"); return readFile(file, { ...more, onPage: (n, all) => { tell.textContent = all ? `Reading page ${n} of ${all}…` : "Reading…"; } }); }

  async statement(file, password) {
    this.finds = null; this.list.replaceChildren(); this.lock.hidden = true; this.status.textContent = "Reading…";
    try {
      const [r, { insurers }] = await Promise.all([this.#read(file, this.status, { password, max: 60 }), this.policies.lists()]);
      if (r.locked) { this.locked = file; this.lock.hidden = false; this.secret.focus(); return void (this.status.textContent = password ? "That password did not open it. Try again." : "This statement is locked. Type its password."); }
      this.locked = null; if (!r.ok) return void (this.status.textContent = r.reason);
      const v = this.desk.case.values, day = v.death_date || v.crash_date || this.desk.today, got = readStatement(r.pages.flatMap((p, n) => rowsOf(p, n + 1)), { insurers, day }); this.finds = got.finds; this.day = day;
      this.status.textContent = got.finds.length ? got.finds.length === 1 ? "1 thing to follow up." : `${got.finds.length} things to follow up.` : got.statement ? "No insurance, pension or loan payments in these pages. Try an older statement, or another account." : "No payments could be read in this file. A PDF from the bank's website works best.";
      if (r.more) this.status.append(" ", make("span", { textContent: "Only the first pages were read. Add the rest as a separate file." })); this.#show();
    } catch { this.status.textContent = "This file could not be read. Try another one."; }
  }
  #show() {
    const { desk } = this; this.list.replaceChildren(...this.finds.map(f => {
      const known = f.fact && desk.case.facts[f.fact], waits = f.fact && desk.case.waiting[f.fact], scheme = f.covers !== undefined, usable = f.fact && desk.started && desk.facts[f.fact] && (!scheme || f.covers) && !known && !waits;
      return make("li", { className: "tile lost-find" }, make("span", {}, make("b", { textContent: f.title }), make("span", { textContent: f.sure ? f.worth : `${f.worth}` }), f.sure ? null : make("small", { textContent: "Not certain. Check this line." }), make("q", { className: "said", dir: "auto", textContent: f.last.quote }), make("small", {}, ...(f.last.date ? [shown("date", f.last.date)] : []), ...(f.times > 1 ? [", ", make("span", { textContent: `${f.times} payments` })] : [])),
        scheme ? make("small", { textContent: f.covers ? "Paid for the year that matters here." : "Paid for another year. Ask the bank if it was renewed." }) : null, make("small", { textContent: f.next })),
      make("span", { className: "row" }, usable ? button("Add to my case", async () => { await desk.note([{ detail: f.fact, said: "yes" }], "document"); this.onNoted(); }) : known || waits ? make("small", { textContent: "In your case" }) : null,
        f.insurer ? button("Save as a policy", () => this.policies.open(null, null, { kind: f.kind, values: { insurer: f.title } }), "quiet") : null));
    }));
  }

  async remember(text) {
    this.input.value = text; this.maybe.replaceChildren(); if (!String(text).trim()) return { ok: false, reason: "Write any part of the name." }; this.said.textContent = "Looking…";
    try {
      const { policies, insurers } = await this.policies.lists(), g = guess(text, { policies, insurers }), schemes = signsIn(text); this.#offer(g, schemes, insurers); if (!g.policies.length && !g.insurers.length && !schemes.length) return { ok: false, reason: this.said.textContent };
      return { ok: true, companies: g.insurers.map(i => i.name), schemes: schemes.map(s => ({ name: s.title, next: s.next })), policies: g.policies.map(p => ({ name: p.name, insurer: insurers[p.insurer]?.name, uin: p.uin })), note: "These are guesses from a half-remembered name. The visitor picks. Old policies may be missing from the list." };
    } catch { this.said.textContent = "The policy list could not be loaded. Please try again."; return { ok: false, reason: this.said.textContent }; }
  }
  #offer(g, schemes, insurers) {
    this.said.textContent = g.policies.length || g.insurers.length || schemes.length ? "These are guesses. Old policies may be missing from the list." : "Nothing close was found. Try the company's name, or one word of the policy.";
    this.maybe.replaceChildren(...schemes.map(s => make("li", { className: "tile" }, make("span", {}, make("b", { textContent: s.title }), make("span", { textContent: s.worth }), make("small", { textContent: s.next })))),
      ...g.insurers.map(i => make("li", { className: "tile" }, make("span", {}, make("b", { textContent: i.name }), make("small", { textContent: "Ask this company for every policy in the person's name, with the name, date of birth and PAN." })), make("span", { className: "row" }, insurers[i.slug]?.website ? link(insurers[i.slug].website, "Its website") : null, button("Save as a policy", () => this.policies.open(null, null, { kind: insurers[i.slug]?.kind === "general" ? "motor" : insurers[i.slug]?.kind, values: { insurer: i.name } }), "quiet")))),
      ...g.policies.map(p => make("li", { className: "tile" }, make("span", {}, make("b", { textContent: p.name }), make("small", { textContent: insurers[p.insurer]?.name || "" })), button("Is it this one?", () => this.openPolicy(p.uin), "quiet"))));
  }
  // An old premium receipt or a calendar with the company's name on it.
  async receipt(file) {
    this.maybe.replaceChildren(); this.said.textContent = "Reading…";
    try {
      const [r, { policies, insurers }] = await Promise.all([this.#read(file, this.said), this.policies.lists()]); if (!r.ok) return void (this.said.textContent = r.reason);
      const text = r.pages.flatMap((p, n) => rowsOf(p, n + 1)).map(x => x.text), who = insurerIn(text.join("\n"), insurers);
      // The line that says "plan" or "policy name" gives the best guess. Otherwise the company alone is shown.
      const named = text.find(t => /plan|policy name|product/i.test(t) && t.length < 120), g = named ? guess(`${who?.name || ""} ${named.replace(/.*?(?:plan(?: name)?|policy name|product(?: name)?)\s*[:-]?/i, "") || named}`, { policies, insurers }, 4) : { insurers: [], policies: [] };
      if (who) { g.insurers = [who]; g.policies = g.policies.filter(p => p.insurer === who.slug); } this.#offer(g, signsIn(text.join(" ")), insurers);
      if (!who && !g.policies.length) this.said.textContent = "No company name could be read. Type any word you can see on it.";
    } catch { this.said.textContent = "This file could not be read. Try another one."; }
  }
}
