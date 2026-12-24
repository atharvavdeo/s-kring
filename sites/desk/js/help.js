// The how-to window: how to get a paper, how to photograph it, what not to do. The words are in guides.js.
import { button, dialog, link, make } from "./make.js";
import { SHOTS, SHOT_PAPER, guideText, guidesIn } from "./guides.js";

export class Help {
  constructor(desk, { files, share }) { this.desk = desk; this.files = files; this.share = share; }
  open(g) {
    if (!g) return false; const status = make("p", { role: "status" }), shots = make("ul", { className: "slots shots" }), from = [...new Map(g.steps.filter(s => s.source).map(s => [s.source.url, s.source])).values()];
    this.box = dialog("help", g.title, "help", make("p", { className: "note", textContent: g.short }),
      make("ol", { className: "howto" }, g.steps.map(s => make("li", {}, make("span", { textContent: s.say }), s.source ? make("small", { textContent: "Official" }) : null))),
      g.shots ? make("section", { "aria-label": "Pictures to take" }, make("h3", { textContent: "Pictures to take" }), shots) : null, status,
      g.avoid.length ? make("section", { className: "avoid" }, make("h3", { textContent: "Do not" }), make("ul", {}, g.avoid.map(a => make("li", { textContent: a })))) : null,
      make("p", { className: "note" }, from.length ? ["Steps marked “Official” come from: ", from.flatMap((s, i) => [i ? ", " : null, link(s.url, s.name)]), ". "] : null, make("span", { textContent: "The other steps are practical advice, not rules." })),
      make("p", { className: "row" }, button("Close", () => this.box.close()), button("Share these steps", () => { this.box.close(); this.share.open({ title: g.title, text: guideText(g) }); }, "quiet")));
    if (g.shots) this.#shots(shots, status); return true;
  }
  #shots(box, status) {
    const again = t => { status.textContent = t || ""; this.#shots(box, status); }, has = id => this.desk.files.filter(f => f.shot === id);
    box.replaceChildren(...SHOTS.map(x => { const mine = has(x.id), first = mine[0]; return make("li", { className: `slot${first ? " full" : ""}` },
      make("button", { type: "button", className: `thumb${first ? "" : " empty"}`, on: () => first ? this.files.show(first.id) : this.files.pick({ paper: SHOT_PAPER, shot: x.id, camera: true }, again) }, first ? make("img", { src: first.small, alt: "" }) : null, make("span", { className: first ? "sr" : "", textContent: first ? "Open" : "Take or add" }), mine.length > 1 ? make("small", { textContent: `${mine.length} files` }) : null, make("span", { className: "sr", textContent: x.name })),
      make("b", { textContent: x.name }), make("small", { textContent: x.how }), first ? button("Add another", () => this.files.pick({ paper: SHOT_PAPER, shot: x.id, camera: true }, again), "quiet tiny") : null); }));
  }
  // All guides as tiles, for Look up.
  tiles() { return guidesIn(this.desk.country).map(g => make("li", {}, make("button", { type: "button", className: "tile guide", on: () => this.open(g) }, make("b", { textContent: g.title }), make("small", { textContent: g.short })))); }
}
