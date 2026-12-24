// One claim on one page: the papers, the summary, where it stands, how strong it looks and what would help.
// desk.js and the engine work everything out. This file only draws it.
const LETTER = "Write it down. A letter gives you proof of the day you asked.";

export class Claim {
  constructor(desk, files, policies, { make, button, list, fold, link, change, openLetter, openView, daysLeft, load, howTo, shareClaim, fits = () => true, adding = () => ({}) }) { Object.assign(this, { howTo, shareClaim, fits, adding, desk, files, policies, make, button, list, fold, link, change, openLetter, openView, daysLeft, load }); this.record = {}; this.words = ""; this.rule = null; }

  // The umbrella opens further as the claim gets stronger. The word beside it says the same.
  dome(c, className = "") { return this.make("i", { className: `dome ${className}`, "aria-hidden": "true", style: `--v:${c.score / 100}` }); }

  // One line for a list: what it is, who pays, how strong it looks and where it stands.
  card(r, { brief, when }) {
    const { make, desk } = this, c = desk.chance(r.rule), s = desk.status(r.rule);
    return make("a", { className: `claim tile ${r.state}`, href: `#claim-${r.rule}` },
      make("span", { className: "what" }, make("b", { textContent: r.title }), make("small", { textContent: r.payer })),
      brief ? make("b", { className: "sum", textContent: brief }) : null,
      make("span", { className: "much" }, s.step === 4 ? null : make("span", { className: "odds" }, this.dome(c), make("span", { className: "sr", textContent: "Our estimate" }), " ", make("span", { textContent: c.label })), s.id === "start" ? when : make("small", { className: `st ${s.id}`, textContent: s.say })));
  }
  // The same in one row, for My case.
  row(r) {
    const { make, desk } = this, c = desk.chance(r.rule), s = desk.status(r.rule);
    return make("li", {}, make("a", { className: "tile stand", href: `#claim-${r.rule}` }, this.dome(c), make("span", {}, make("b", { textContent: r.title }), make("small", { textContent: r.payer })), make("span", { className: "ends" }, s.step === 4 ? null : make("span", { textContent: c.label }), make("small", { className: `st ${s.id}`, textContent: s.say }))));
  }

  // A picture of the paper, or an empty place that asks for it.
  slot(p) {
    const { make, desk, files } = this, first = p.files[0], tell = t => this.tell(t), tick = make("input", { type: "checkbox", "data-k": `have-${p.id}` }); tick.checked = p.have; tick.addEventListener("change", () => desk.tick(p.id, tick.checked));
    return make("li", { className: `slot${first ? " full" : ""}` },
      first ? make("button", { type: "button", className: "thumb", "data-k": `see-${p.id}`, on: () => files.show(first.id) }, make("img", { src: first.small, alt: "" }), p.files.length > 1 ? make("small", { textContent: `${p.files.length} files` }) : null, make("span", { className: "sr", textContent: "Open" }), " ", make("span", { className: "sr", textContent: p.name }))
        : make("button", { type: "button", className: "thumb empty", "data-k": `add-${p.id}`, on: () => files.pick({ paper: p.id }, tell) }, make("span", { textContent: "Add a photo or PDF" }), make("span", { className: "sr", textContent: p.name })),
      make("label", { className: "check" }, tick, make("span", {}, make("b", { textContent: p.name }), p.optional ? make("small", { textContent: "Only if it applies" }) : null)),
      make("span", { className: "duo" }, first ? this.button("Add another", () => files.pick({ paper: p.id }, tell), "quiet tiny") : null, this.button("How?", () => this.howTo(p.name), "quiet tiny")));
  }
  // Every picture and PDF in the case, for My case.
  gallery() {
    const { make, desk, files } = this, name = f => f.cover ? "My policy" : f.paper?.replace(/^paper:/, "") || null;
    return [...desk.files.filter(this.fits).map(f => make("li", { className: "slot full" }, make("button", { type: "button", className: "thumb", "data-k": `see-${f.id}`, on: () => files.show(f.id) }, make("img", { src: f.small, alt: "" }), f.pages > 1 ? make("small", { textContent: `${f.pages} pages` }) : null, make("span", { className: "sr", textContent: "Open" })), make("b", { className: name(f) ? "" : "said", textContent: name(f) || f.name || "Photo" }))),
      make("li", { className: "slot" }, make("button", { type: "button", className: "thumb empty", "data-k": "add-any", on: () => files.pick(this.adding(), t => { document.getElementById("record-status").textContent = t; }) }, make("span", { textContent: "Add a photo or PDF" })))];
  }
  tell(t) { this.words = t; const s = document.getElementById("one-status"); if (s) s.textContent = t; }

  // How often this insurer paid, from the regulator's own yearly table. Only when the person saved a policy from that insurer.
  insurer(r) {
    const slug = desk => desk.coverFor(r.payer)?.slug, id = /^(life|car|health) insurer/i.test(r.payer) && this.desk.country === "IN" && slug(this.desk); if (!id) return null;
    if (this.record[id] === undefined) { this.record[id] = null; Promise.all([this.load("insurers.json"), import("../register/lookup.mjs")]).then(([{ insurers }, m]) => { this.record[id] = m.insurerRecord(insurers, id)?.settled || null; this.desk.onChange(); }).catch(() => { delete this.record[id]; }); }
    return this.record[id];
  }

  // What to press for each piece of advice.
  act(p, r) {
    const { button, files, policies, change } = this;
    if (p.paper) return button("Add it", () => files.pick({ paper: p.paper }, t => this.tell(t)), "quiet");
    if (p.policy) return button("Add my policy", () => policies.start(), "quiet");
    if (p.fact) return button(this.desk.case.facts[p.fact] ? "I found out" : "Answer", () => change(p.fact, r.rule), "quiet");
    if (p.late && this.desk.canWrite(r.rule)) return button("Write the letter", () => this.openLetter(r.rule), "quiet");
    return null;
  }
  advice(r, c, s) {
    const { make, desk } = this, li = (words, act, more) => ({ words, act, more });
    if (s.id === "yes") return [li("Check that the money, or the paper, really arrived."), li("Keep every paper for this claim. You may need it for another one.")];
    const up = desk.escalate(r.rule), further = up && { act: this.button("See the free complaint", () => { const f = desk.chase(up).ask; if (f) this.change(f); else this.openView("claim", up); }, "quiet") };
    if (s.id === "no") return [li("Ask for the reason in writing, with the rule or the clause they used."), li("Send anything they say is missing, and ask them to look again."), ...(up ? [li("A free official complaint is open to you if they do not change their answer.", further.act)] : []), ...c.next.filter(p => p.gain).slice(0, 2).map(p => li(p.say, this.act(p, r), p.paper && "They may ask for it."))];
    if (s.id === "sent") {
      const due = r.clocks.filter(x => x.who === "payer" && x.date).sort((a, b) => a.date < b.date ? -1 : 1), next = due.find(x => !x.passed);
      return [next ? li(`Their answer is due by ${next.show}.`) : due.length ? li("They are late. Write again and ask for the reason.", further?.act) : null, li("Keep the proof that you sent it: a stamp, a receipt or an email."), li("Write down who you spoke to, and when.")].filter(Boolean);
    }
    const rows = c.next.map(p => li(p.say, this.act(p, r), p.paper && "Without it, they can send your claim back."));
    if (desk.canWrite(r.rule)) rows.push(li(LETTER)); if (r.tip) rows.push(li(r.tip)); return rows;
  }

  draw(box, rule) {
    const { make, button, list, fold, desk } = this, r = desk.groups().open.find(x => x.rule === rule); if (!r) return false;
    if (this.rule !== rule) { this.rule = rule; this.words = ""; }
    const focus = box.contains(document.activeElement) ? document.activeElement.dataset.k || document.activeElement.id : null;
    const c = desk.chance(rule), s = desk.status(rule), why = desk.why(rule), papers = desk.papersFor(rule), clocks = desk.dates().filter(d => d.rule === rule), mine = clocks.find(x => x.who === "you" && !x.passed), own = this.insurer(r), amount = r.amount?.text || "", brief = amount && amount.length < 34, doubts = r.doubts.length;
    const sum = [r.state === "likely" ? "Your answers fit the official rule, so this is likely owed to you." : doubts > 1 ? `This may be owed to you. ${doubts} things are not certain yet.` : "This may be owed to you. One thing is not certain yet.", !brief && amount, r.amount_blocked, mine && s.step < 3 && `Send it by ${mine.show}.`].filter(Boolean);
    const rows = this.advice(r, c, s).map(x => make("li", {}, make("span", {}, make("b", { textContent: x.words }), x.more ? make("small", { textContent: x.more }) : null), x.act)), three = rows.slice(0, 3), rest = rows.slice(3), done = s.step >= 3;
    const move = done ? [s.step === 3 ? button("They said yes", () => desk.replied(rule, "yes")) : null, s.step === 3 ? button("They said no", () => desk.replied(rule, "no"), "quiet") : null, button("Undo", () => s.step === 4 ? desk.replied(rule, null) : desk.applied(rule, false), "quiet tiny")]
      : [desk.canWrite(rule) ? button("Write the letter", () => this.openLetter(rule)) : null, button("I have sent it", () => desk.applied(rule), "quiet")];
    box.replaceChildren(...[
      make("p", { className: "back" }, make("a", { href: "#results" }, "All claims"), button("Share", () => this.shareClaim(rule), "quiet tiny")),
      make("h1", { id: "one-heading", tabindex: "-1", textContent: r.title }), make("p", { className: "lead", textContent: r.payer }),
      make("p", { className: "sums" }, ...sum.flatMap(x => [make("span", { textContent: x }), " "])),
      make("div", { className: "vitals" }, ...[
        s.step === 4 ? null : make("div", { className: `tile vital odds-tile ${c.band}` }, make("small", { textContent: "Our estimate" }), make("div", {}, this.dome(c, "big"), make("b", { textContent: c.label })), make("span", { textContent: "The office decides." }), own ? make("span", { textContent: `This insurer settled ${Math.round(own.value)} of every 100 claims in the latest official figures.` }) : null),
        make("div", { className: "tile vital" }, make("small", { textContent: "Status" }), make("b", { textContent: s.say }), make("ol", { className: "steps4", "aria-hidden": "true" }, ...["Found", "Papers", "Sent", "Answer"].map((w, i) => make("li", { className: i + 1 < s.step || s.step === 4 ? "past" : i + 1 === s.step ? "now" : "", textContent: w }))), make("p", { className: "row" }, ...move)),
        brief || mine && !done ? make("div", { className: "tile vital" }, ...(brief ? [make("small", { textContent: "Amount" }), make("b", { textContent: amount })] : []), ...(mine && !done ? [make("small", { textContent: "Your last date" }), make("b", { textContent: mine.show }), make("span", {}, ...(mine.soft ? ["Target date", ", "] : []), this.daysLeft(mine))] : [])) : null].filter(Boolean)),
      make("div", { className: "halves" },
        papers.length ? make("section", { className: "tile", "aria-labelledby": "one-papers" }, make("h2", { id: "one-papers", textContent: "Your papers" }), make("ul", { className: "slots" }, ...[...papers].sort((a, b) => a.optional - b.optional).map(p => this.slot(p))), make("p", { id: "one-status", role: "status", textContent: this.words }), make("p", { className: "note", textContent: "They stay on this device. The assistant never sees them." })) : null,
        rows.length ? make("section", { className: "tile", "aria-labelledby": "one-better" }, make("h2", { id: "one-better", textContent: done ? "What to do now" : "How to improve your chances" }), make("ol", { className: "better" }, ...three), rest.length ? make("div", { className: "folds" }, fold(`better-${rule}`, "More", make("ol", { className: "better", start: 4 }, ...rest))) : null) : null),
      r.steps?.length && !done ? make("section", { className: "tile", "aria-labelledby": "one-steps" }, make("h2", { id: "one-steps", textContent: "How to claim" }), list("ol", r.steps, "plain")) : null,
      make("div", { className: "folds" }, c.good.length ? fold(`good-${rule}`, "What is in your favour", list("ul", c.good, "plain")) : null,
        clocks.length ? fold(`more-${rule}`, "All dates", list("ul", clocks.map(x => [x.say, ": ", ...(x.soft ? ["target date", " "] : []), x.show, " (", this.daysLeft(x), ")"]), "plain")) : null,
        fold(`why-${rule}`, "Why we show this", make("p", {}, this.link(why.source.url, why.source.name), ...(why.source.para ? [", ", why.source.para] : []), ". ", `Checked ${why.source.checked}`, ...(why.source.read ? [" (", why.source.read, ")"] : [])),
          ...(r.unsure || []).filter(u => u.note).map(u => make("p", { textContent: u.say })), own ? make("p", { className: "said", textContent: own.from }) : null,
          make("p", { className: "chips" }, ...why.facts.map(f => make("button", { type: "button", className: "chip", "aria-label": `Change ${f.label}, now ${f.say}`, on: () => this.change(f.fact, rule) }, f.label, ": ", String(f.say)))),
          make("p", { className: "row small" }, button("This looks wrong", async () => { const f = await desk.flag(rule); this.openView("case"); document.getElementById("record-status").textContent = `Switched off: ${r.title}. ${f.fault ? `${f.fault.what} This goes to: ${f.fault.who.toLowerCase()}.` : ""}`; }, "quiet")))),
    ].filter(Boolean));
    if (focus) (box.querySelector(`[data-k="${CSS.escape(focus)}"]`) || document.getElementById(focus) || box.querySelector("h1")).focus({ preventScroll: true });
    return true;
  }
}
