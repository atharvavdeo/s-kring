// The family: each person's policies and papers, in one place on this device. The assistant never gets a name or a file.
import { button, dialog, make } from "./make.js";
export const RELATIONS = Object.freeze({ wife: "Wife", husband: "Husband", mother: "Mother", father: "Father", daughter: "Daughter", son: "Son", sister: "Sister", brother: "Brother", grandparent: "Grandparent", inlaw: "In-law", other: "Someone else" });

export class Family {
  constructor(desk, { policies, files, share, onPick = () => {} }) { Object.assign(this, { desk, policies, files, share, onPick }); this.who = "all"; }
  // "all", "me" or a person's id.
  get person() { return this.desk.people.find(p => p.id === this.who) || null; }
  fits(x) { if (this.who !== "all" && this.who !== "me" && !this.person) this.who = "all"; return this.who === "all" || (this.who === "me" ? !x.who : x.who === this.who); }
  get adding() { return this.person ? { who: this.who } : {}; }
  pick(id) { this.who = id; this.onPick(); }

  form(p = null) {
    const name = make("input", { id: "person-name", type: "text", autocomplete: "off", maxLength: 60, value: p?.name || "" }), rel = make("select", { id: "person-rel" }, Object.entries(RELATIONS).map(([id, w]) => make("option", { value: id, textContent: w }))), status = make("p", { role: "status" }), keep = make("input", { type: "checkbox", className: "switch", checked: this.desk.keep }); if (p) rel.value = p.relation;
    const save = async () => { if (!name.value.trim()) { status.textContent = "Write a name."; return name.focus(); } const id = this.desk.savePerson({ id: p?.id, name: name.value, relation: rel.value }); if (!id) return void (status.textContent = "This device already holds 12 people."); try { if (keep.checked !== this.desk.keep) await this.desk.setKeep(keep.checked); } catch { this.desk.keep = false; } this.box.close(); this.pick(id); };
    name.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); save(); } });
    this.box = dialog("person", p ? "Change this person" : "Add a family member", "form own", make("p", { className: "note", textContent: "Their policies and papers stay on this device, beside yours. Ask them first." }),
      make("div", { className: "boxes two" }, make("div", { className: "box" }, make("label", { htmlFor: "person-name", textContent: "Name" }), name), make("div", { className: "box" }, make("label", { htmlFor: "person-rel", textContent: "They are my" }), rel)),
      make("label", { className: "check" }, make("span", { textContent: "Keep my case on this device. Anyone who uses this browser could open it." }), keep), status,
      make("p", { className: "row" }, button("Save", save), p ? button("Remove", () => { if (!confirm("Remove this person with their policies and papers from this device? This cannot be undone.")) return; this.desk.dropPerson(p.id); this.box.close(); this.pick("all"); }, "quiet") : null, button("Close", () => this.box.close(), "quiet")));
    name.focus();
  }
  // The pills above the policies, and what can be done for the person picked.
  draw(box) {
    this.fits({}); const { desk } = this, p = this.person, had = box.contains(document.activeElement), pill = (id, inside) => make("button", { type: "button", "aria-pressed": String(this.who === id), "data-who": id, on: () => this.pick(id) }, inside);
    box.replaceChildren(make("div", { className: "seg people", role: "group", "aria-label": "Whose papers" }, desk.people.length ? [pill("all", "Everyone"), pill("me", "Me"), ...desk.people.map(x => pill(x.id, [make("span", { className: "said", textContent: x.name }), make("small", { textContent: RELATIONS[x.relation] })]))] : null, button("Add a family member", () => this.form(), "quiet")),
      ...(p ? [make("p", { className: "row person-row" }, button("Add a policy", () => this.policies.start(this.adding), "quiet"), button("Add a paper", () => this.files.pick(this.adding, t => { document.getElementById("record-status").textContent = t; }), "quiet"), desk.started ? button(desk.about === p.id ? "This case is about them" : "Is this case about them?", () => desk.setAbout(desk.about === p.id ? null : p.id), desk.about === p.id ? "on" : "quiet") : null, button("Share", () => this.share.open({ title: "Policies in the family", text: this.text(p) }), "quiet"), button("Change", () => this.form(p), "quiet"))] : []));
    if (had) box.querySelector('[aria-pressed="true"]')?.focus();
  }
  // What one person's policies say, for a family chat. The person reads it before it goes anywhere.
  text(p) { const mine = this.desk.covers.filter(c => c.who === p.id); return [`${p.name}: ${mine.length ? "policies" : "no policies saved yet"}`, ...mine.map(c => `- ${this.policies.line(c)}`)].join("\n"); }
}
