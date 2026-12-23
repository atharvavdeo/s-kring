// Speak instead of typing. Two ways in:
//   1. "Answer by voice" reads each question on the page aloud, listens, and fills in the answer.
//      It needs no model and no key: the page's own code reads the words, as it does when they are typed.
//   2. The microphone in the chat writes down what was said. With "Talk hands-free" on, it also
//      sends it, reads the reply aloud and listens again.
// Listening uses the browser's own speech recognition. Reading aloud uses the browser's voices, or
// Rime's if the person adds their own Rime key. Rime only speaks. It cannot listen.
import { readYesNo, saysDontKnow } from "../engine/parse.js";
import { clean } from "../engine/clean.js";

// ---- plain logic, tested without a browser
const COUNTRY = { IN: "en-IN", US: "en-US", CA: "en-CA" };
export const tagFor = (lang, country) => lang === "en" ? COUNTRY[country] || "en-IN" : { fr: "fr-CA", es: "es-US" }[lang] || `${lang}-IN`;
const SCRIPTS = [["bn", /[\u0980-\u09ff]/g], ["pa", /[\u0a00-\u0a7f]/g], ["gu", /[\u0a80-\u0aff]/g], ["or", /[\u0b00-\u0b7f]/g], ["ta", /[\u0b80-\u0bff]/g], ["te", /[\u0c00-\u0c7f]/g], ["kn", /[\u0c80-\u0cff]/g], ["ml", /[\u0d00-\u0d7f]/g], ["ur", /[\u0600-\u06ff]/g], ["hi", /[\u0900-\u097f]/g]];
// The language to read a text in. The script settles most of them. Hindi and Marathi share one, so the chosen language decides.
export function textLang(text, chosen = "en") {
  const letters = (String(text).match(/\p{L}/gu) || []).length, [best, n] = SCRIPTS.map(([l, re]) => [l, (String(text).match(re) || []).length]).sort((a, b) => b[1] - a[1])[0];
  if (n && n >= letters * 0.3) return best === "hi" && chosen === "mr" ? "mr" : best;
  return ["fr", "es"].includes(chosen) ? chosen : "en";
}
export const speakable = text => String(text).replace(/\*\*|__|`|^#+\s*/gm, "").replace(/^\s*[-•]\s+/gm, "").replace(/https?:\/\/\S+/g, "").replace(/\s*\n+\s*/g, ". ").replace(/([.?!।:])\.\s/g, "$1 ").replace(/\s+/g, " ").trim();
// Long texts go in parts, cut at the end of a sentence. Rime takes 1,000 letters at a time.
export function parts(text, most = 900) {
  const out = [""]; for (const s of speakable(text).split(/(?<=[.?!।])\s+/)) for (const p of s.match(new RegExp(`.{1,${most}}`, "gsu")) || []) if ((out.at(-1) + " " + p).trim().length <= most) out[out.length - 1] = `${out.at(-1)} ${p}`.trim(); else out.push(p);
  return out.filter(Boolean);
}
const words = s => clean(s).toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim().split(" ").filter(Boolean);
const SMALL = new Set("a an the of or and to in on at is it was were i my me he she they we you this that not no yes do did does have has had with for".split(" "));
// Which button did the person mean? "sure" is true only when they said its words exactly. Anything
// looser is read back first, because a wrong pick here changes what the person is told they are owed.
export function match(heard, labels) {
  const said = words(heard), none = { at: -1, sure: false }; if (!said.length) return none;
  const whole = labels.findIndex(l => words(l).join(" ") === said.join(" ")); if (whole >= 0) return { at: whole, sure: true };
  const every = labels.map(l => words(l).filter(w => !SMALL.has(w))), mine = said.filter(w => !SMALL.has(w)); if (!mine.length) return none;
  const scores = every.map(l => l.filter(w => mine.includes(w)).reduce((n, w) => n + 1 / every.filter(o => o.includes(w)).length, 0)), best = Math.max(...scores);
  return best >= 0.5 && scores.filter(s => s > best - 0.3).length === 1 ? { at: scores.indexOf(best), sure: false } : none;
}
// Yes or no, only when the whole answer says so.
export const yesNo = heard => { const r = readYesNo(heard); return r.status === "ok" || r.status === "confirm" ? r.value : null; };
export const sure = heard => { const r = readYesNo(heard); return r.status === "ok" ? r.value : null; };
const STOP = /^(stop|stop it|stop listening|cancel|exit|bas|बस|रुको|बंद करो|arrête|arrete|para|détente)$/i, SKIP = /^(skip|skip it|skip for now|next|next question|आगे|छोड़ो|छोड़ दो|passer|saltar)$/i;
export const command = heard => { const t = words(heard).join(" "); return STOP.test(t) ? "stop" : SKIP.test(t) ? "skip" : saysDontKnow(heard) ? "unsure" : null; };

// ---- Rime, for people who bring their own key. These are the voices in Rime's public list for its Coda model.
export const RIME = { en: "astra", hi: "nadi", fr: "aurelie", es: "abril" }, RIME_URL = "https://users.rime.ai/v1/rime-tts";
export function rimeRequest(text, lang, key) { return [RIME_URL, { method: "POST", headers: { "Authorization": `Bearer ${key}`, "Content-Type": "application/json", "Accept": "audio/mpeg" }, body: JSON.stringify({ text, speaker: RIME[lang], modelId: "coda", lang }) }]; }

// ---- the browser side
const $ = id => document.getElementById(id), wait = ms => new Promise(r => setTimeout(r, ms));
const Recognition = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
export const canListen = !!Recognition, canSpeak = "speechSynthesis" in globalThis;
const KEY = "sakring-rime-key", stored = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k) || ""; v ? sessionStorage.setItem(k, v) : sessionStorage.removeItem(k); } catch { /* private window */ } return v || ""; };

export class Voice {
  constructor({ pageLang, country }) { this.pageLang = pageLang; this.country = country; this.run = 0; this.on = false; this.audio = null; this.ears = null; this.why = ""; }
  get chatLang() { const v = $("voice-lang")?.value; return !v || v === "page" ? this.pageLang() : v; }

  // Every way of stopping ends here: the button, Escape, a second tap, or leaving the page.
  stop() { this.run++; this.on = false; try { this.ears?.abort(); } catch { /* already ended */ } this.ears = null; if (canSpeak) speechSynthesis.cancel(); this.audio?.pause(); this.done?.(); this.audio = null; this.show(null); }
  begin() { this.stop(); this.on = true; return this.run; }
  show(state, heard = "") { const bar = $("voice"); if (!bar) return; bar.hidden = !state; bar.dataset.state = state || ""; document.querySelectorAll("[data-mic]").forEach(b => b.setAttribute("aria-pressed", String(state === "hear"))); if (state) { $("voice-state").textContent = state === "hear" ? "Listening" : state === "say" ? "Speaking" : "One moment"; $("voice-heard").textContent = heard; } }
  tell(problem) { const bar = $("voice"); bar.hidden = false; bar.dataset.state = "problem"; $("voice-state").textContent = problem; $("voice-heard").textContent = ""; }

  async listen(lang) {
    const run = this.run; this.show("hear");
    const ears = this.ears = new Recognition(), tag = tagFor(lang, this.country()); ears.lang = tag; ears.interimResults = true; ears.maxAlternatives = 1;
    // New browsers can listen on the device itself. Then no sound leaves it.
    try { if (await Recognition.available?.({ langs: [tag], processLocally: true }) === "available") ears.processLocally = true; } catch { /* older browser */ }
    if (run !== this.run) return null;
    return new Promise(done => {
      let text = "", fault = "";
      ears.onresult = e => { text = [...e.results].map(r => r[0].transcript).join(" ").trim(); if (run === this.run) $("voice-heard").textContent = text; };
      ears.onerror = e => { fault = e.error; };
      ears.onend = () => {
        if (this.ears === ears) this.ears = null; if (run !== this.run) return done(null);
        const problem = { "not-allowed": "The microphone is blocked. Allow it for this site in your browser, then try again.", "service-not-allowed": "The microphone is blocked. Allow it for this site in your browser, then try again.", "audio-capture": "No microphone was found.", "network": "Your browser could not turn speech into words. Check your connection, or type instead.", "language-not-supported": "Your browser cannot listen in this language. Type instead." }[fault];
        if (problem) { this.stop(); this.tell(problem); return done(null); }
        done(text);
      };
      try { ears.start(); } catch { this.stop(); this.tell("Your browser could not turn speech into words. Check your connection, or type instead."); done(null); }
    });
  }

  async say(text, lang) {
    const run = this.run, l = textLang(text, lang); this.show("say");
    for (const part of parts(text)) { if (run !== this.run) return false; if (!(await this.rime(part, l))) await this.local(part, l); }
    return run === this.run;
  }
  async rime(text, l) {
    const key = stored(KEY); if (!key || !RIME[l]) return false;
    const run = this.run;
    try {
      const r = await fetch(...rimeRequest(text, l, key));
      if (!r.ok) { $("rime-status").textContent = r.status === 401 || r.status === 403 ? "Rime did not accept this key. The browser's own voice is used instead." : "Rime did not answer. The browser's own voice is used instead."; return false; }
      const url = URL.createObjectURL(await r.blob()); if (run !== this.run) { URL.revokeObjectURL(url); return true; }
      const played = await new Promise(done => { this.done = () => done(true); const a = this.audio = new Audio(url); a.onended = () => done(true); a.onerror = () => done(false); a.play().catch(() => done(false)); });
      URL.revokeObjectURL(url); this.done = null; if (played) $("rime-status").textContent = "Reading aloud with Rime."; return played;
    } catch { $("rime-status").textContent = "Rime did not answer. The browser's own voice is used instead."; return false; }
  }
  async voices() { const now = speechSynthesis.getVoices(); if (now.length) return now; await Promise.race([new Promise(r => speechSynthesis.addEventListener("voiceschanged", r, { once: true })), wait(1200)]); return speechSynthesis.getVoices(); }
  async local(text, l) {
    if (!canSpeak) return; const run = this.run, tag = tagFor(l, this.country()), all = (await this.voices()).filter(v => v.lang.toLowerCase().replace("_", "-").startsWith(l));
    if (run !== this.run) return;
    // Without a voice for this language the words would come out as noise. They stay on the screen instead.
    if (!all.length) { this.why = l; await wait(600); return; }
    const u = new SpeechSynthesisUtterance(text); u.voice = all.find(v => v.lang.replace("_", "-") === tag) || all[0]; u.lang = u.voice.lang;
    await new Promise(done => { this.done = done; u.onend = u.onerror = done; speechSynthesis.speak(u); // Some browsers never report the end.
      setTimeout(done, 4000 + text.length * 130); });
    this.done = null;
  }

  // ---- the page's own questions, by voice
  async questions(open) {
    const run = this.begin(); let quiet = 0, last = "", repeats = 0;
    while (run === this.run) {
      const l = this.pageLang(), now = this.screen(); if (!now) break;
      if (now.again) { await wait(500); continue; }
      if (now.end) { await this.say(now.end, l); break; }
      repeats = now.ask === last ? repeats + 1 : 0; last = now.ask;
      if (repeats > 3) { this.stop(); this.tell("Let's do this one by touch. Start again after it."); return; }
      if (!(await this.say(now.ask, l))) return;
      const heard = await this.listen(l); if (heard === null) return;
      if (!heard) { if (++quiet > 1) { this.stop(); this.tell("Nothing was heard, so listening stopped."); return; } continue; } quiet = 0;
      this.show("wait", heard);
      const c = command(heard); if (c === "stop") break;
      await now.answer(heard, c); await wait(450);
    }
    if (run === this.run) this.stop();
  }
  // What the screen asks right now, and how an answer is given. It presses the same buttons a finger would.
  screen() {
    const say = e => e?.textContent.replace(/\s+/g, " ").trim() || "", list = b => b.map(say).join(". ");
    if (!$("start").hidden) { const b = [...document.querySelectorAll("[data-event]")], names = b.map(x => say(x.querySelector("b"))); return { ask: `${say($("start-heading"))} ${names.join(". ")}.`, answer: h => this.press(b, names, h) }; }
    const ask = $("ask"); if (ask.hidden) return null;
    const head = say($("ask-heading")), quietly = i => ask.querySelectorAll(".row.small button")[i]?.click();
    const fix = [...ask.querySelectorAll(".ask-status .pick")], status = say(ask.querySelector(".ask-status span"));
    if (fix.length) return { ask: `${status} ${fix.length > 1 ? list(fix) : ""}`, answer: async h => { const y = yesNo(h); if (fix.length === 1 && y === true) fix[0].click(); else if (match(h, fix.map(say)).at >= 0) await this.press(fix, fix.map(say), h); else if (y === false) ask.querySelector(".ask-status").replaceChildren(); else { const box = $("ask-input"); if (box) { box.value = h; box.form.requestSubmit(); } } } };
    const boxes = [...ask.querySelectorAll('.things input[type="checkbox"]')];
    if (boxes.length) { const left = boxes.find(b => !b.dataset.heard), rest = [...ask.querySelectorAll(".row button")]; if (!left) { rest[boxes.every(b => b.dataset.heard !== "unsure") ? 1 : 0].click(); return { again: true }; } const first = boxes.indexOf(left) === 0; return { ask: `${first ? head : ""} ${say(left.parentElement.querySelector("b"))}?`.trim(), answer: (h, c) => { const y = c ? null : yesNo(h); if (y === null && !c) return; left.checked = y === true; left.dataset.heard = y === null ? "unsure" : String(y); } }; }
    const picks = [...ask.querySelectorAll(".picks button")], box = $("ask-input");
    if (picks.length) return { ask: picks.length === 2 && picks.every(b => say(b).length < 12) ? head : `${head} ${list(picks)}.`, answer: (h, c) => { if (c === "skip") return quietly(1); if (c === "unsure") return quietly(0); const y = picks.length === 2 && match(h, picks.map(say)).at < 0 ? yesNo(h) : null; return y === null ? this.press(picks, picks.map(say), h) : picks[y ? 0 : 1].click(); } };
    if (box) return { ask: `${status} ${status ? "" : head}`.trim(), answer: (h, c) => { if (c === "skip") return quietly(1); if (c === "unsure") return quietly(0); box.value = h; box.form.requestSubmit(); } };
    // Two answers clash, or the questions are finished. The person decides what to do next by touch.
    return { end: `${head}. ${say(ask.querySelector("p"))} ${say($("ask-left"))}` };
  }

  async press(buttons, labels, heard) {
    const { at, sure: exact } = match(heard, labels); if (at < 0) return;
    if (!exact) { const l = this.pageLang(); if (!(await this.say(`${labels[at]}?`, l))) return; const h = await this.listen(l); if (!h || sure(h) !== true) return; }
    buttons[at].click();
  }

  // ---- the chat, by voice
  async dictate() {
    if (this.on) return this.stop();
    const run = this.begin(), input = $("ns-input"), free = $("voice-free").checked && !$("agent-app").classList.contains("view-only");
    do {
      const heard = await this.listen(this.chatLang); if (heard === null || run !== this.run) return;
      if (!heard || command(heard) === "stop") break;
      if (!free) { input.value = `${input.value.trim()} ${heard}`.trim(); input.focus(); break; }
      this.show("wait", heard); const reply = await this.turn(input, heard); if (run !== this.run) return;
      if (reply && !(await this.say(reply, this.chatLang))) return;
    } while (run === this.run);
    if (run === this.run) this.stop();
  }
  async turn(input, text) {
    const bar = document.querySelector("#agent-app .ns-inputbar"), run = this.run; input.value = text; $("ns-send").click(); await wait(300);
    // While the assistant works, it may ask to confirm what it noted. That is read out, and only a plain "yes" counts.
    while (run === this.run && bar.dataset.turnActive === "true") { const d = document.querySelector("dialog.assistant-review[open]"); if (d && !d.dataset.read) { d.dataset.read = "1"; await this.confirm(d); this.show("wait"); } await wait(250); }
    if (run !== this.run) return ""; await this.check?.();
    const last = [...document.querySelectorAll("#ns-msgs .ns-msg.bot:not(.example)")].at(-1), note = last?.nextElementSibling; return `${last?.innerText || ""}\n${note?.classList.contains("reply-check") ? note.textContent : ""}`;
  }
  async confirm(d) {
    const lines = [...d.querySelectorAll("dt")].map(t => `${t.textContent}: ${t.nextElementSibling.textContent}`).join(". ");
    for (let i = 0; i < 2 && d.open; i++) { if (!(await this.say(`${d.querySelector("h2").textContent} ${lines}. Say yes or no.`, "en"))) return; const heard = await this.listen(this.chatLang); if (!heard) continue; const y = sure(heard); if (y !== null && d.open) return d.close(y ? "confirm" : "decline"); }
  }
}

export function mount({ pageLang, country, languages }) {
  if (!canListen) return null;
  document.documentElement.classList.add("can-listen");
  const v = new Voice({ pageLang, country });
  $("voice-lang").append(...Object.entries({ en: "English", ...languages, fr: "Français", es: "Español" }).map(([id, name]) => Object.assign(document.createElement("option"), { value: id, textContent: name, lang: id })));
  $("voice-stop").addEventListener("click", () => v.stop()); addEventListener("pagehide", () => v.stop());
  document.addEventListener("click", e => { if (e.target.closest?.("[data-speak]")) v.on ? v.stop() : v.questions(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && v.on) v.stop(); });
  const key = $("rime-key"), off = $("rime-off"), show = () => { off.hidden = !stored(KEY); key.value = ""; key.placeholder = stored(KEY) ? "Your key is in use" : "Your own Rime key"; };
  $("rime-form").addEventListener("submit", e => { e.preventDefault(); if (!key.value.trim()) return; stored(KEY, key.value.trim()); show(); $("rime-status").textContent = "Kept in this tab only. It is gone when you close the tab."; });
  off.addEventListener("click", () => { stored(KEY, ""); show(); $("rime-status").textContent = "Your Rime key was removed."; }); show();
  return v;
}
