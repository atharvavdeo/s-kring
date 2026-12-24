// "Remind me": the calendar file, which needs nobody, and emails, which need an address and a yes from that inbox.
// Only days, kinds of reminder and product numbers are sent. Never a name, an office, an amount or an answer.
import { button, dialog, link, make } from "./make.js";
export const WHAT = Object.freeze({ tell: "Last day to tell the insurer", send: "Last day to send a claim", answer: "An office should have answered", renew: "A policy ends" });
let service; const base = () => service ||= fetch(new URL("../agent-manifest.json", import.meta.url)).then(r => r.json()).then(m => m.llm_router.base_url.replace(/\/$/, ""));
export const mailOn = async () => { try { return (await (await fetch(`${await base()}/models`, { signal: AbortSignal.timeout(8000) })).json()).mail === true; } catch { return false; } };
export async function post(path, body) { const r = await fetch(`${await base()}/remind/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) }); return { status: r.status, ...(await r.json().catch(() => ({}))) }; }

export class Reminder {
  constructor(desk, { calendar, lang, show }) { Object.assign(this, { desk, calendar, lang, show }); }
  // What would be sent, in full.
  plan() { const { desk } = this; return { items: desk.reminders(), covers: [...new Set(desk.covers.filter(c => c.known && c.values.uin).map(c => c.values.uin))].slice(0, 8), papers: Math.min(99, desk.papers().filter(p => !p.have).length) }; }
  async open() {
    const p = this.plan(), any = p.items.length || p.covers.length || p.papers, status = make("p", { role: "status" }), mail = make("div", { className: "mail-box" });
    this.box = dialog("remind", "Remind me", "remind", any ? make("ul", { className: "remind-list" }, p.items.map(i => make("li", {}, make("time", { datetime: i.date, textContent: this.show(i.date) }), make("span", { textContent: WHAT[i.kind] }))), p.papers ? make("li", {}, make("span", { textContent: p.papers === 1 ? "1 paper is still missing" : `${p.papers} papers are still missing` })) : null, p.covers.length ? make("li", {}, make("span", { textContent: p.covers.length === 1 ? "1 policy to watch for changes" : `${p.covers.length} policies to watch for changes` })) : null) : make("p", { textContent: "There is nothing to remind you of yet. Answer a few questions, or add a policy with its last day." }),
      p.items.length ? make("p", { className: "row" }, button("Add to my calendar", () => { this.calendar(); status.textContent = "Open the file to add the dates to your calendar."; })) : null, mail, status, make("p", { className: "row" }, button("Close", () => this.box.close(), "quiet")));
    if (!any) return; const box = this.box, on = await mailOn(); if (!box.open) return;
    if (!on) return void mail.replaceChildren(make("p", { className: "note", textContent: "Email reminders are not switched on here yet. The calendar works without them." }));
    const to = make("input", { id: "remind-to", type: "email", autocomplete: "email", maxLength: 254, required: true }), yes = make("input", { type: "checkbox", className: "switch" }), go = make("button", { type: "submit", textContent: "Send me a link to confirm" });
    const form = make("form", { className: "remind-form", noValidate: true }, make("h3", { textContent: "By email" }), make("label", { htmlFor: "remind-to", textContent: "Your email address" }), to, make("label", { className: "check" }, make("span", {}, make("span", { textContent: "Keep my address, these days and my product numbers until the last reminder." }), make("small", { textContent: "Resend, a mail service, sends the emails and stores them. Every email has a link that deletes everything." })), yes), make("p", { className: "row" }, go));
    form.addEventListener("submit", async e => {
      e.preventDefault(); if (!to.value.trim() || !to.checkValidity()) { status.textContent = "Write your full email address."; return to.focus(); } if (!yes.checked) { status.textContent = "Switch on the permission first."; return yes.focus(); }
      go.disabled = true; status.textContent = "Sending…";
      try { const r = await post("ask", { email: to.value.trim(), lang: this.lang(), ...p }); if (r.ok) { form.hidden = true; status.textContent = "Look in your inbox, also under spam. Reminders start only when you press the link."; } else { go.disabled = false; status.textContent = r.status === 429 ? "Too many emails were asked for today. Use the calendar, or try again tomorrow." : "The email could not be sent. Use the calendar, or try again later."; } } catch { go.disabled = false; status.textContent = "The email could not be sent. Use the calendar, or try again later."; }
    }); mail.replaceChildren(form);
  }
}
