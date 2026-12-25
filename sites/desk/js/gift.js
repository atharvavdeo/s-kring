// The small note that opens with the chat: the AI is free here, and how many messages are left.
// The count comes from the free service itself. With no key behind the service, nothing is promised.
import { openKeySettings } from "./demo.js";
import { todayInIndia } from "../engine/dates.js";

// Greetings for the season, by the date in India.
export const wish = day => /-12-(1[5-9]|2\d|3[01])$/.test(day) ? "Merry Christmas" : /-01-(0\d|1\d|20)$/.test(day) ? "Happy New Year" : "";
export async function freeLeft(engine, get = fetch) {
  if (!engine?.publisherFundedLLM || (engine.byokKey && engine.byokKey !== "demo")) return null;
  try { const x = await (await get(`${engine.userRouter.baseUrl.replace(/\/$/, "")}/models`, { signal: AbortSignal.timeout(6000) })).json(); return x.ready && x.free ? x.free : null; } catch { return null; }
}
const make = (tag, className, ...inside) => { const e = document.createElement(tag); if (className) e.className = className; e.append(...inside); return e; };
const button = (words, on, className = "") => { const b = make("button", className, words); b.type = "button"; b.addEventListener("click", on); return b; };

export class Gift {
  constructor(engine) { this.engine = engine; this.bar = document.querySelector("#agent-app .ns-inputbar"); }
  async open() {
    const free = await freeLeft(this.engine); if (!free) return;
    if (!free.left) return this.low(free);
    let seen = false; try { seen = sessionStorage.getItem("gift") === "seen"; } catch { /* Private windows can refuse storage. */ } if (seen) return;
    const today = wish(todayInIndia()), close = button("", () => this.close(), "gift-x"); close.setAttribute("aria-label", "Close");
    const bow = make("i", "gift-box"); bow.setAttribute("aria-hidden", "true"); bow.append(make("i"), make("i"));
    this.card = make("aside", "gift", bow, make("p", "", make("b", "", "The AI is free here, on us."), make("span", "", ...(today ? [make("span", "", `${today}.`), " "] : []), make("span", "", `You have ${free.left} messages.`))), close);
    this.card.setAttribute("role", "status"); this.card.dataset.ours = ""; document.querySelector("#agent-app .ns-chat")?.prepend(this.card);
  }
  close() { this.card?.classList.add("gone"); setTimeout(() => this.card?.remove(), 260); try { sessionStorage.setItem("gift", "seen"); } catch { /* It then shows again next time. */ } }
  // After each reply. Silent until only a few are left.
  async refresh() { const free = await freeLeft(this.engine); this.line?.remove(); if (free && free.left <= 3) this.low(free); }
  low(free) {
    this.line?.remove(); this.line = make("p", "gift-line", free.left ? `${free.left} free messages left for now.` : "Your free messages are used up for now. Plain code answers until more are free.", " ", button("Use my own AI key", openKeySettings));
    this.line.dataset.ours = ""; this.bar?.before(this.line);
  }
}
