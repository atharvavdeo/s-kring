// The chat without a network. When the free service cannot be reached, the chat is a talk with the guide
// (guide.js), which is code: it understands plain answers and short stories, and nothing is sent anywhere.
// Real recorded chats show what the AI assistant adds. People can bring their own key for that.
export const NO_KEY = "Säkring Babu is plain code here. Nothing you say is sent to an AI.";

// With no key, the service still answers with code (proxy/script.mjs), so the same agents run. Only when it cannot be
// reached at all does the guide take over, because it needs no network.
export async function viewOnly(engine, get = fetch) {
  if (!engine?.publisherFundedLLM) return false;
  try { return (await (await get(`${engine.userRouter.baseUrl.replace(/\/$/, "")}/models`, { signal: AbortSignal.timeout(6000) })).json()).ready === undefined; } catch { return true; }
}
// Where natural voices can be had, or nothing. Only a copy on your own computer has them.
export async function voiceAt(engine, get = fetch) {
  if (!engine?.publisherFundedLLM) return ""; const base = engine.userRouter.baseUrl.replace(/\/$/, "");
  try { return (await (await get(`${base}/models`)).json()).voice === true ? `${base}/speak` : ""; } catch { return ""; }
}
// Replies use ** for bold and nothing else that matters here.
export const pieces = text => String(text).split(/\*\*(.+?)\*\*/s).map((words, i) => ({ words, bold: i % 2 === 1 })).filter(p => p.words);

const NAMES = { en: "English", hi: "हिन्दी", ta: "தமிழ்", fr: "Français", es: "Español" };
const PLACES = { IN: "India", US: "USA", CA: "Canada" };
const make = (tag, className, ...inside) => { const e = document.createElement(tag); if (className) e.className = className; e.append(...inside); return e; };
const button = (words, on, className = "") => { const b = make("button", className, words); b.type = "button"; b.addEventListener("click", on); return b; };

export function openKeySettings() {
  const set = document.querySelector("#talk-set"); if (set?.getAttribute("aria-pressed") !== "true") set?.click();
  const box = document.querySelector("#agent-app .ns-settings"); if (box) { box.open = true; box.querySelector("select, input")?.focus(); }
}
export class Demo {
  constructor({ examples, sends, guide }) { Object.assign(this, { examples, sends, guide }); this.msgs = document.querySelector("#ns-msgs"); this.box = document.querySelector("#agent-app .starters"); }
  start() {
    const bar = document.querySelector("#agent-app .ns-inputbar"), input = document.querySelector("#ns-input");
    document.querySelector("#agent-app").classList.add("guided"); this.starters(false);
    const first = this.msgs.querySelector(".ns-msg.bot"); if (first) first.hidden = true;
    this.guide.heard = (who, what) => who === "user" ? this.user(what) : this.reply(what);
    // These run before the runtime's own handlers, so nothing leaves the page.
    const take = e => { e.preventDefault(); e.stopImmediatePropagation(); const text = input.value.trim(); input.value = ""; if (text) this.guide.send(text); };
    bar.addEventListener("keydown", e => { if (e.target === input && this.sends(e)) take(e); }, true);
    bar.addEventListener("click", e => { if (e.target.closest("#ns-send")) take(e); }, true);
    // A new chat forgets the talk, not the answers. Those are deleted under My case.
    document.querySelector("#talk-new").addEventListener("click", () => { this.msgs.querySelectorAll(".example, .example-note").forEach(e => e.remove()); this.starters(false); this.guide.forget(); this.reply(this.guide.open()); });
    this.reply(this.guide.open());
  }
  // Two quiet choices under the chat. The recorded chats open from the first.
  starters(open) {
    this.box.replaceChildren(...(open ? this.examples.items.map(x => { const b = button("", () => this.show(x)); b.lang = x.lang; b.append(make("small", "", NAMES[x.lang]), x.title); return b; }) : [button("Recorded AI chats", () => { this.starters(true); this.box.querySelector("button").focus(); }), button("Use my own AI key", openKeySettings)]));
  }
  bubble(who, className, ...inside) { return make("div", `ns-msg ${who} example ${className}`.trim(), ...inside); }
  add(...rows) { this.msgs.append(...rows); this.msgs.scrollTop = rows[0].classList.contains("user") ? this.msgs.scrollHeight : rows[0].offsetTop - this.msgs.offsetTop - 60; }
  user(text) { this.close(); this.msgs.querySelectorAll(".recorded").forEach(e => e.remove()); this.starters(false); this.add(this.bubble("user", "guided", text)); }
  // Only the newest question can be answered by a tap.
  close() { this.msgs.querySelectorAll(".guide-picks").forEach(e => e.remove()); }
  reply(r) {
    this.close(); const last = this.msgs.lastElementChild; if (last?.dataset.said === r.speech) last.remove();
    const b = this.bubble("bot", "guided", ...r.lines.map(l => make("p", "", l)));
    if (r.list.length) b.append(make("ul", "", ...r.list.map(([a, c]) => make("li", "", make("span", "", a), ...(c ? [make("b", "", c)] : [])))));
    if (r.ask) b.append(make("p", "guide-ask", r.ask));
    b.dataset.said = r.speech; b.lang = this.guide.lang; const rows = [b];
    if (r.options.length) rows.push(make("div", "guide-picks", ...r.options.map((o, i) => button(o.label, () => this.guide.pick(i)))));
    this.add(...rows);
  }
  show(x) {
    this.msgs.querySelectorAll(".recorded").forEach(e => e.remove());
    const rows = [make("p", "example-note recorded", `Example, ${PLACES[x.country]}. A real chat with the AI assistant, recorded in December 2026.`), ...x.turns.map(([who, text]) => { const b = this.bubble(who === "user" ? "user" : "bot", "recorded", ...pieces(text).map(p => p.bold ? make("b", "", p.words) : p.words)); b.lang = x.lang; return b; }), make("div", "guide-back recorded", button("Back to my chat", () => { this.msgs.querySelectorAll(".recorded").forEach(e => e.remove()); this.starters(false); this.msgs.scrollTop = this.msgs.scrollHeight; }))];
    rows.forEach((r, i) => r.style.setProperty("animation-delay", `${i * 0.28}s`));
    this.msgs.append(...rows); this.msgs.scrollTop = rows[0].offsetTop - this.msgs.offsetTop;
  }
}
