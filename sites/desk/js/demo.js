// The view-only chat. When this copy of the site has no key for a model, nobody can chat until they
// add their own. Instead of failing on the first message, the chat shows real recorded examples and
// says plainly that typing here sends nothing.
export const VIEW_ONLY = "View only here: read an example below. To chat, add your own AI key. The questions on the page need no key.";
export const NOT_SENT = "This chat is view only here, so your message was not sent to anyone. Add your own AI key to talk to the assistant, or answer the questions on the page. They work without a key.";

const PICK = "Pick an example to see how the assistant answers.";

// The free service says whether it can answer. Any other reply means "do not know", and the normal chat stays.
export async function viewOnly(engine, get = fetch) {
  if (!engine?.publisherFundedLLM) return false;
  try { return (await (await get(`${engine.userRouter.baseUrl.replace(/\/$/, "")}/models`)).json()).ready === false; } catch { return false; }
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
  constructor({ examples, sends }) { this.examples = examples; this.sends = sends; this.msgs = document.querySelector("#ns-msgs"); }
  start() {
    const bar = document.querySelector("#agent-app .ns-inputbar"), input = document.querySelector("#ns-input");
    document.querySelector("#agent-app").classList.add("view-only");
    const box = document.querySelector("#agent-app .starters");
    box.replaceChildren(...this.examples.items.map(x => { const b = button("", () => this.show(x)); b.lang = x.lang; b.append(make("small", "", NAMES[x.lang]), x.title); return b; }), button("Add my own key", openKeySettings, "own"));
    input.placeholder = "View only here"; const first = this.msgs.querySelector(".ns-msg.bot"); if (first) first.textContent = PICK;
    // These run before the runtime's own handlers, so nothing leaves the page.
    const stop = e => { e.preventDefault(); e.stopImmediatePropagation(); this.refuse(input); };
    bar.addEventListener("keydown", e => { if (e.target === input && this.sends(e)) stop(e); }, true);
    bar.addEventListener("click", e => { if (e.target.closest("#ns-send")) stop(e); }, true);
  }
  bubble(who, text, lang) { const b = make("div", `ns-msg ${who} example`, ...pieces(text).map(p => p.bold ? make("b", "", p.words) : p.words)); if (lang) b.lang = lang; return b; }
  show(x) {
    this.msgs.querySelectorAll(".example, .example-note").forEach(e => e.remove());
    const rows = [make("p", "example-note", `Example, ${PLACES[x.country]}. A real chat with the assistant, recorded in December 2026.`), ...x.turns.map(([who, text]) => this.bubble(who === "user" ? "user" : "bot", text, x.lang))];
    rows.forEach((r, i) => r.style.setProperty("animation-delay", `${i * 0.28}s`));
    this.msgs.append(...rows); this.msgs.scrollTop = rows[0].offsetTop - this.msgs.offsetTop;
  }
  refuse(input) {
    const text = input.value.trim(); if (!text) return;
    input.value = ""; const answer = this.bubble("bot", NOT_SENT);
    answer.append(make("span", "example-row", button("Add my own key", openKeySettings), button("Answer the questions", () => { document.querySelector("#talk-close").click(); location.hash = "#ask"; }, "quiet")));
    this.msgs.append(this.bubble("user", text), answer); this.msgs.scrollTop = this.msgs.scrollHeight;
  }
}
