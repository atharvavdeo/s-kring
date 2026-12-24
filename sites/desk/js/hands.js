// What the assistant may open for the person: a guide, the search for lost policies, and three windows.
// It gets public words back. It never gets a name, a file, an email address or a line of a bank statement.
import { SHOTS, guideAbout, guidesIn } from "./guides.js";
export function hands({ desk, card, showGuide, search, open }) {
  return {
    guide(about) {
      const g = guideAbout(about, desk.country); if (!g) return { ok: false, reason: "There is no guide about that.", guides: guidesIn(desk.country).map(x => x.title) };
      card(g.title, g.short, "Open the guide", () => showGuide(g));
      return { ok: true, say: "The guide is on a card in this chat.", guide: g.title, steps: g.steps.map(s => ({ do: s.say, ...(s.source ? { official_source: s.source.name } : { practical_advice: true }) })), do_not: g.avoid, ...(g.shots && { pictures_to_take: SHOTS.map(s => `${s.name}: ${s.how}`) }) };
    },
    async lost(remembered) {
      const r = await search(remembered); card("Find a lost policy", "Bank statement, half a name, or an old receipt", "Open the search", () => open.lost());
      return { ...r, ok: true, found: r.ok, ...(!r.ok && { say_so: "Nothing close was found from those words." }), where_to_look: ["Bank statement of the last 12 months: the page can search a PDF on the visitor's device", "Employer: group cover and EDLI", "Loan papers: loans are often sold with life cover", "The insurer: ask with name, date of birth and PAN"] };
    },
    box(what) {
      if (!Object.hasOwn(open, what)) return { ok: false, reason: "There is no such window." }; if (desk.country !== "IN" && what === "family_member") return { ok: false, reason: "The family page is for India only." };
      if (what === "share" && !desk.started) return { ok: false, reason: "There is no case yet. Tell me what happened first." }; open[what]();
      return { ok: true, say: { family_member: "The box to add a family member is open. The name stays on your device.", share: "The sharing window is open. Pick WhatsApp or another app. You press send yourself.", reminders: "The reminder window is open. You can add the dates to your calendar, or get emails if they are switched on." }[what] };
    },
  };
}
