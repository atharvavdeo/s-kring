// Draws the page from the desk, and passes what the person does back to it.
import { Desk, EMERGENCY, GOVERNMENT_LISTS, ASK_HOSPITAL, PRIVATE, pricePieces, PARTS, setRows } from "./desk.js";
import { SET_PRICE, EXTRAS } from "./shop.js";
import { NOTE } from "./now.js";
import { PAGE_LANGUAGES, PageLanguage, say as inWords } from "./languages.js";
import { Guide } from "./guide.js";
import { store } from "./store.js";
import { Papers } from "./papers.js";
import { Policies } from "./policies.js";
import { Files } from "./files.js";
import { Claim } from "./claim.js";
import { Share } from "./share.js";
import { Help } from "./help.js";
import { Family } from "./family.js";
import { Finder } from "./find.js";
import { Reminder } from "./remind.js";
import { guideForPaper, guideById } from "./guides.js";
import { hands as handsOf } from "./hands.js";
import { mount as mountVoice, textLang } from "./voice.js";
import { PACKS } from "../engine/packs/index.js";
import { show } from "../engine/dates.js";

const $ = id => document.getElementById(id);
const make = (tag, props = {}, ...children) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "on") e.addEventListener("click", v); else if (["className", "textContent", "type", "id", "value", "htmlFor", "rows", "hidden", "open", "disabled", "href"].includes(k)) e[k] = v; else e.setAttribute(k, v);
  }
  e.append(...children.filter(c => c !== null && c !== undefined && c !== false));
  return e;
};
// Links from data are shown only when they are ordinary web addresses.
const link = (url, words) => /^https?:\/\//i.test(url || "") ? make("a", { href: url, target: "_blank", rel: "noopener noreferrer", textContent: words }) : make("span", { textContent: words });
const button = (words, on, className = "") => make("button", { type: "button", className, textContent: words, on });
const list = (tag, items, className) => make(tag, { className }, ...items.map(i => make("li", {}, ...[i].flat())));

const cache = new Map();
const load = name => {
  if (!cache.has(name)) cache.set(name, fetch(new URL(`../data/${name}`, import.meta.url)).then(r => { if (!r.ok) throw new Error(`could not load ${name}`); return r.json(); }).catch(e => { cache.delete(name); throw e; }));
  return cache.get(name);
};
export const desk = new Desk({ load, store, onChange: () => draw() });

// ---- the start
const country = $("country");
country.append(...Object.entries(PACKS).map(([id, p]) => make("option", { value: id, textContent: p.name })));
country.addEventListener("change", () => {
  const lose = Object.keys(desk.case.facts).length;
  if (lose && !confirm("Each country has its own rules, so changing country starts a new case. Your answers here will be cleared. Change country?")) { country.value = desk.country; return; }
  editing = null; desk.setCountry(country.value);
});
// The page's language. Only the choice is kept, and only in this browser.
// It can be picked beside the theme button, and in the note that begins a visit.
const SHORT = { en: "EN", hi: "हि", bn: "বা", mr: "म", te: "తె", ta: "த", gu: "ગુ", ur: "اردو", kn: "ಕ", or: "ଓ", ml: "മ", pa: "ਪੰ" };
const language = $("language"), tongues = [language, $("language-2")], remember = v => { try { localStorage.setItem("sakring-language", v); } catch { /* private window */ } };
const known = {}, words = l => known[l] ? Promise.resolve(known[l]) : fetch(new URL(`../languages/${l}.json`, import.meta.url)).then(r => { if (!r.ok) throw new Error("no translation"); return r.json(); }).then(j => known[l] = j.text);
// The talk without a model: the same one for the chat and for "Answer by voice". It answers in the language it is spoken to in.
export const guide = new Guide(desk, { number: () => EMERGENCY[desk.country], go: v => open_view(v, false), tr: t => known[guide.lang] && inWords(t, known[guide.lang], guide.lang) || t,
  tune: async (t, chosen) => { const l = chosen && chosen !== "page" ? chosen : textLang(t, guide.lang); if (l === "en" && !chosen) return; if (PAGE_LANGUAGES[l]) try { await words(l); } catch { return; } guide.lang = PAGE_LANGUAGES[l] ? l : "en"; } }); guide.lang = "en";
const tongue = new PageLanguage({ root: document.body, skip: "#agent-app, #voice-heard, #print, #letter, .form:not(.own) .box label, .box input, .said, #form-heading, #language, #language-2, #language-now, #language-short, #language-hint, #to-english, script, style, blockquote", load: words, onChange: l => { guide.lang = l; for (const s of tongues) s.value = l; $("language-now").textContent = l === "en" ? "English" : PAGE_LANGUAGES[l]; $("language-short").textContent = SHORT[l]; $("translated").hidden = l === "en"; } });
const speak = async l => { try { await tongue.set(l); remember(l); } catch { for (const s of tongues) s.value = tongue.lang; $("start-status").textContent = "That language could not be loaded. Check your connection and try again."; } };
for (const s of tongues) { s.append(make("option", { value: "en", textContent: "English" }), ...Object.entries(PAGE_LANGUAGES).map(([id, name]) => make("option", { value: id, textContent: name, lang: id }))); s.addEventListener("change", () => speak(s.value)); }
// Someone whose device speaks one of these languages sees its own name in the first note, in its own letters.
const device = (navigator.languages || []).map(l => l.slice(0, 2)).find(l => PAGE_LANGUAGES[l]); if (device) { const b = $("language-hint"); b.textContent = PAGE_LANGUAGES[device]; b.lang = device; b.hidden = false; b.addEventListener("click", () => { speak(device); b.hidden = true; }); }
$("to-english").addEventListener("click", () => speak("en"));
// PDF forms, letters and the family copy. Each line of the family copy that has a saved translation is shown in the page's language.
const inTongue = t => tongue.lang === "en" ? null : t.split("\n").map(l => { const [, mark, rest] = l.match(/^(\s*-?\s*)(.*)$/); return mark + (rest.split(/(?<=[.:]) /).map(x => inWords(x, tongue.words, tongue.lang) || x).join(" ")); }).join("\n");
export const papers = new Papers(desk, { inPageLanguage: inTongue });
// The person's own policies, from a PDF, a photo or typed.
export const policies = new Policies(desk, { load, onSaved: r => open_view(r.waiting || !desk.started ? "case" : view) }); papers.policies = policies;
// Pictures and PDFs of the papers. They stay on this device.
export const files = new Files(desk, { names: () => desk.papers() }); policies.files = files;
// Sharing, how-to guides, the family, lost policies and reminders. The assistant can open them too (site-actions.js).
const share = new Share({ words: t => inTongue(t) || t }); const help = new Help(desk, { files, share }); files.share = policies.share = share; policies.howTo = id => help.open(guideById(id, desk.country));
const family = new Family(desk, { policies, files, share, onPick: () => draw() }); policies.fits = c => family.fits(c); policies.addingFor = () => family.adding;
const opens = async uin => { await desk.openPolicy(uin); part = "policy"; open_view("lookup"); };
const finder = new Finder(desk, { policies, openPolicy: opens, onNoted: () => { scrollTo({ top: 0 }); $("waiting-heading").focus(); } });
const reminder = new Reminder(desk, { calendar: () => save("sakring-dates.ics", "text/calendar", desk.calendar()), lang: () => tongue.lang, show: d => show(d) });
const shareCase = (rule = null) => share.open({ title: rule ? "Share this claim" : "Share my case", text: desk.shareText(rule), file: rule ? null : () => papers.summary() });
const look_up = p => { part = p; open_view("lookup"); };
export const hands = handsOf({ desk, card: (...a) => papers.offer(...a), showGuide: g => help.open(g), search: t => finder.remember(t), open: { lost: () => { if (matchMedia("(max-width: 900px)").matches) talk(false); look_up("lost"); }, family_member: () => family.form(), share: () => shareCase(), reminders: () => reminder.open() } });
$("find-lost").addEventListener("click", () => look_up("lost")); $("now-photos").addEventListener("click", () => help.open(guideById("car-photos", desk.country))); $("case-share").addEventListener("click", () => shareCase()); $("case-remind").addEventListener("click", () => reminder.open());
$("add-policy").addEventListener("click", () => policies.start());
// ---- one view at a time. The address holds the view, so Back works.
const VIEWS = { home: "start", now: "now", ask: "ask", results: "money", dates: "dates", papers: "papers", lookup: "lookup", case: "record", claim: "one" };
// "#claim-OWN-DAMAGE" is one claim. The part after the dash is the rule.
let view = "home", begun = false, one = null;
const place = hash => { const h = hash.replace(/^#/, ""); if (h.startsWith("claim-")) { one = h.slice(6); return "claim"; } return h; }, known_place = hash => hash.startsWith("#claim-") || hash.slice(1) in VIEWS && hash !== "#claim";
const live = () => desk.started || Object.keys(desk.case.waiting).length > 0;
function allowed(v) { return !(v in VIEWS) ? "home" : !live() && ["ask", "results", "dates", "papers", "claim"].includes(v) ? "home" : v === "claim" && !desk.groups().open.some(r => r.rule === one) ? "results" : v === "lookup" && desk.country !== "IN" ? "home" : v; }
const address = () => view === "claim" ? `#claim-${one}` : `#${view}`;
function open_view(v, focus = true) {
  view = allowed(v); if (location.hash !== address()) history.pushState(null, "", address());
  dispatchEvent(new CustomEvent("viewchange", { detail: view })); draw(); scrollTo(0, 0); if (focus) document.querySelector(`#${VIEWS[view]} [tabindex="-1"]`)?.focus({ preventScroll: true });
}
addEventListener("popstate", () => open_view(place(location.hash) || "home"));
document.addEventListener("click", e => { const a = e.target.closest?.('a[href^="#"]'); if (a && known_place(a.hash)) { e.preventDefault(); open_view(place(a.hash)); } if (a || !e.target.closest?.("#menu")) $("menu").open = false; });
for (const b of document.querySelectorAll("[data-event]")) b.addEventListener("click", async () => { if (desk.started) await desk.also(b.dataset.event); else { view = "ask"; await desk.begin([b.dataset.event]); } open_view("ask"); });
// The assistant waits in a drawer.
const talk = on => { document.body.classList.toggle("talking", on); $("talk").setAttribute("aria-expanded", String(on)); if (on) setTimeout(() => (document.querySelector("#ns-input") || $("assistant-heading")).focus({ preventScroll: true }), 50); else $("talk").focus({ preventScroll: true }); };
for (const b of document.querySelectorAll("[data-talk]")) b.addEventListener("click", () => talk(true));
$("talk-close").addEventListener("click", () => talk(false));
// The runtime can delete a saved setup, but the tab goes on using its key. This removes every trace.
const KEY = "nsweb-byok-", kept = () => [localStorage, sessionStorage].flatMap(s => Object.keys(s).filter(k => k.startsWith(KEY)).map(k => [s, k]));
try { $("own-key").hidden = !kept().some(([s, k]) => /key$/.test(k) || /"key":"[^"]/i.test(s.getItem(k))); } catch { /* storage is off, so no key is kept */ }
$("own-key-off").addEventListener("click", () => { kept().forEach(([s, k]) => s.removeItem(k)); document.cookie = "nsweb_byok_profiles_v1=; Path=/; Max-Age=0; SameSite=Lax"; location.reload(); });
const settings = on => { $("assistant").classList.toggle("setting", on); $("talk-set").setAttribute("aria-pressed", String(on)); }; $("talk-set").addEventListener("click", () => settings(!$("assistant").classList.contains("setting")));
$("talk-new").addEventListener("click", () => { settings(false); $("ns-newchat")?.click(); $("ns-input")?.focus(); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && document.body.classList.contains("talking") && !document.querySelector("dialog[open]")) talk(false); });
new MutationObserver(() => { const now = $("assistant-status").textContent; $("assistant-status").classList.toggle("fine", /^Assistant connected/.test(now)); if (/^Assistant needs/.test(now)) settings(true); }).observe($("assistant-status"), { childList: true, characterData: true, subtree: true });

// Pills that show one part of a page at a time.
const seg = (box, parts, now, pick) => { const had = box.contains(document.activeElement); box.replaceChildren(...parts.map(([id, words, note]) => make("button", { type: "button", "aria-pressed": String(id === now), on: () => pick(id) }, words, note ? make("small", { textContent: note, "aria-hidden": "true" }) : null))); if (had) box.querySelector('[aria-pressed="true"]')?.focus(); };

// ---- by voice, where the browser can listen
export const voice = mountVoice({ guide, pageLang: () => tongue.lang, country: () => desk.country, languages: PAGE_LANGUAGES });
const mic = () => { if (!voice) return null; const b = make("button", { type: "button", className: "by-voice", "data-speak": "" }); b.classList.add("quiet"); b.append(document.querySelector("#start .by-voice svg").cloneNode(true), make("span", { textContent: "Answer by voice" })); return b; };

// ---- one question at a time
let editing = null, from = null, drawnAsk = "";
function drawAsk(force) {
  const q = editing ? desk.question(editing) : desk.step(), g = desk.groups(), left = g.waiting.length + g.close.length;
  const key = JSON.stringify([q, desk.country, desk.skipped.size && !q]); if (key === drawnAsk && !force) { const n = $("ask-left"); if (n) n.textContent = leftWords(left); return; }
  const hadFocus = $("ask").contains(document.activeElement); drawnAsk = key;
  const status = make("p", { className: "ask-status", role: "status" }), head = words => make("h2", { id: "ask-heading", tabindex: "-1", textContent: words });
  const send = async (raw, pick) => {
    const fact = q.fact, r = await desk.answer(fact, raw, pick);
    // Asked from a claim: go back to it, so the person sees what the answer changed.
    if (r.ok && editing && from) { editing = null; one = from; from = null; return open_view("claim"); }
    if (r.ok) { editing = null; drawAsk(true); $("ask-heading")?.focus(); return; }
    status.replaceChildren(make("span", { textContent: r.reason || "Please answer again." }), ...(r.options || []).map(o => button(o.label, () => send(raw, o.value), "pick")));
  };
  let body;
  if (!q) body = [head(desk.skipped.size ? "No more questions, apart from the ones you skipped" : "That is every question for now"), make("p", { textContent: "You can change any answer under My case." }), make("p", { className: "row" }, button("See my results", () => open_view("results"))), desk.skipped.size ? button("Go back to skipped questions", () => { desk.skipped.clear(); drawAsk(true); }) : null];
  else if (q.kind === "clash") body = [head("Two answers do not fit together"), make("p", { textContent: q.say }), make("p", { className: "row" }, ...q.facts.map(f => button(`Change: ${desk.facts[f].label}`, () => { editing = f; drawAsk(true); })))];
  else if (q.kind === "things") {
    const boxes = q.things.map(t => { const box = make("input", { type: "checkbox", value: t.fact }); return make("label", {}, box, make("span", {}, make("b", { textContent: t.label }), t.find ? make("i", { textContent: t.find }) : null)); });
    const go = rest => () => desk.stock(boxes.map(b => b.firstChild).filter(b => b.checked).map(b => b.value), rest).then(() => $("ask-heading")?.focus());
    body = [head("Which of these did they have?"), make("p", { textContent: "Tick what you are sure of. For the rest, tell us if you are unsure, and we will say where to look." }), make("div", { className: "things tiles two" }, ...boxes), make("p", { className: "row" }, button("I'm not sure about the rest", go("unsure")), button("They had none of the rest", go("no"), "quiet"), mic())];
  } else {
    const box = make("input", { id: "ask-input", "aria-labelledby": "ask-heading", autocomplete: "off", inputmode: ["int"].includes(q.type) ? "numeric" : undefined, placeholder: { date: "For example 12 November 2026", money: desk.country === "IN" ? "For example 85,000 or 1.2 lakh" : "For example 12,500", months: "For example 4 years", hours: "For example 3 hours" }[q.type] });
    const typed = make("form", { className: "typed" }, box, make("button", { type: "submit", textContent: "Next" })); typed.addEventListener("submit", e => { e.preventDefault(); send(box.value); });
    const picks = q.type === "yesno" ? [["yes", "Yes"], ["no", "No"]] : q.options?.map(o => [o.id, o.label]);
    body = [head(q.ask), picks ? make("p", { className: `picks ${picks.some(([, words]) => words.length > 26) ? "long" : ""}` }, ...picks.map(([v, words]) => button(words, () => send(v)))) : typed, status,
      make("p", { className: "row small" }, button("I don't know", () => send("don't know"), "quiet"), editing ? button("Keep my answer", () => { editing = null; if (from) { one = from; from = null; return open_view("claim"); } drawAsk(true); }, "quiet") : button("Skip for now", () => { desk.skip(q.fact); $("ask-heading")?.focus(); }, "quiet"), mic()),
      q.find ? make("p", { className: "find", textContent: q.find }) : null];
  }
  $("ask").replaceChildren(...body.filter(Boolean), make("p", { className: "left", id: "ask-left", textContent: leftWords(left) }));
  if (hadFocus) $("ask-heading")?.focus({ preventScroll: true });
}
const leftWords = () => { const n = desk.groups().open.length; return n ? `${n} found so far` : ""; };
const change = (fact, rule = null) => { editing = fact; from = rule; open_view("ask"); drawAsk(true); $("ask-heading")?.focus({ preventScroll: true }); };

// ---- results
const opened = new Set();
const fold = (key, words, ...inside) => { const d = make("details", { open: opened.has(key) }, make("summary", {}, ...[words].flat()), ...inside); d.addEventListener("toggle", () => d.open ? opened.add(key) : opened.delete(key)); return d; };
const daysLeft = d => d.passed ? "date passed" : d.days === 0 ? "today" : d.days === 1 ? "tomorrow" : `${d.days} days left`;
const short = d => d.passed ? [daysLeft(d)] : [d.show.replace(/ \d{4}$/, ""), ", ", daysLeft(d)];
// One card per result. A tap opens the claim on its own page.
const claims = new Claim(desk, files, policies, { make, button, list, fold, link, change, daysLeft, load, openLetter: r => openLetter(r), howTo: p => help.open(guideForPaper(p, desk.country)), shareClaim: r => shareCase(r), fits: f => family.fits(f), adding: () => family.adding, openView: (v, rule) => { if (rule) one = rule; open_view(v); } });
function claim(r) {
  const clocks = desk.dates().filter(d => d.rule === r.rule), mine = clocks.find(c => c.who === "you" && !c.passed) || clocks.find(c => !c.passed) || clocks.find(c => c.who === "you"), amount = r.amount?.text || "";
  return claims.card(r, { brief: amount.length < 34 ? amount : "", when: mine ? make("small", { className: mine.passed ? "passed" : "" }, ...short(mine)) : null });
}
function drawMoney() {
  const g = desk.groups(), known = desk.known();
  $("money-lead").textContent = g.open.length ? "" : g.close.length ? "Nothing certain yet. A few more answers will settle it." : desk.step() ? "Nothing yet. Answer the questions first." : "None of the rules we checked fit these answers.";
  const next = desk.dates().find(d => d.who === "you" && !d.passed);
  $("money-top").replaceChildren(...[known.count ? make("div", { className: "top-tile warm", "data-glass": "32" }, make("small", { textContent: "Fixed amounts, at least" }), make("b", { textContent: desk.money(known.total) })) : null,
    next ? make("a", { className: "top-tile", "data-glass": "32", href: "#dates" }, make("small", { textContent: "Your next date" }), make("b", { textContent: next.show.replace(/ \d{4}$/, "") }), make("span", { textContent: next.say })) : null].filter(Boolean));
  const row = (title, note, words, on) => make("li", { className: "tile" }, make("span", {}, make("b", { textContent: title }), make("small", { textContent: note })), button(words, on, "quiet"));
  const group = (key, words, rows) => rows.length ? fold(key, [words, make("small", { textContent: String(rows.length) })], make("ul", { className: "finds tiles two" }, ...rows)) : null;
  $("claims").replaceChildren(...[...g.open.map(claim),
    desk.case.values.crash && ["simple", "grievous"].includes(desk.case.values.injury) && !desk.case.values.hospital ? make("ul", { className: "finds tiles" }, row("In hospital?", "Check bills, delays and refusals too", "Add it", async () => { await desk.also("hospital"); open_view("ask"); })) : null].filter(Boolean));
  $("more").replaceChildren(...[
    group("close", "One answer away", g.close.map(r => row(r.title, r.payer, "Answer", () => change(r.ask[0])))),
    group("find", "Find out first", g.find.map(f => row(f.label, f.find || "", "I found out", () => change(f.fact)))),
    group("later", "Already claimed? Check delays and refusals", g.later.map(r => row(r.title, r.payer, "Check", () => { const f = desk.chase(r.rule).ask; if (f) change(f); }))),
    group("waiting", "Still open", g.waiting.map(r => make("li", { className: "tile" }, make("span", {}, make("b", { textContent: r.title }), make("small", { textContent: r.payer }))))),
    group("out", "Does not apply", g.out.map(r => make("li", { className: "tile" }, make("span", {}, make("b", { textContent: r.title }), make("small", { textContent: r.reasons[0] || "" }))))),
    group("off", "Switched off by you", g.off.map(o => row(o.title, "", "Switch back on", () => desk.unflag(o.rule)))),
  ].filter(Boolean));
}
function drawDates() {
  const rows = [...desk.dates(), ...desk.renewals()].sort((a, b) => a.date < b.date ? -1 : 1), part = (title, who) => { const mine = rows.filter(d => d.who === who); return mine.length ? [make("h2", { textContent: title }), make("ul", { className: "dateline tiles" }, ...mine.map(d => make("li", { className: `tile ${d.passed ? "passed" : ""}` }, make("time", { datetime: d.date, textContent: d.show }), make("b", { textContent: d.say }), d.cover ? make("small", { textContent: d.title }) : null, make("small", { className: "days" }, ...(d.soft ? ["Target date", ", "] : []), daysLeft(d)))))] : []; };
  $("dateline").replaceChildren(...(rows.length ? [...part("You", "you"), ...part("Them", "payer")] : [make("p", { textContent: "No dates yet." })])); $("calendar").hidden = !rows.length;
}
function drawWaiting() {
  const w = desk.waiting().filter(x => x.by !== "user"); $("waiting").hidden = !w.length; if (!w.length) return;
  $("waiting-yes").hidden = !w.some(x => x.status !== "choose");
  $("waiting-list").replaceChildren(...w.map(x => make("li", {}, make("span", { textContent: x.label }), x.status === "choose" ? make("span", { className: "row small" }, ...x.options.map(o => button(o.label, () => desk.pickWaiting(x.fact, o.value), "pick"))) : make("b", { textContent: x.say }), button("Not right", () => desk.drop(x.fact), "quiet"))));
}
const ACTIONS = { fact_proposed: "noted", fact_confirmed: "confirmed", rules_run: "Rules were worked out", approvals_cancelled: "Approvals were cancelled, because a detail changed", approved: "approved a letter", filed: "Marked as sent, matching the approved letter", file_refused: "Stopped: the letter did not match what was approved", explained: "wrote a reply", rule_flagged: "said a rule looks wrong", rule_back_on: "switched a rule back on", applied: "said a claim was sent", not_applied: "said a claim was not sent after all", reply_noted: "noted an answer from the office", reply_removed: "took back an answer from the office" };
const WHO = { user: "You", model: "Säkring Babu, with AI", guide: "Säkring Babu", document: "Your policy", engine: "Engine", gatekeeper: "Gatekeeper" };
function drawRecord() {
  const say = e => { const about = desk.facts[e.detail.fact]?.label || desk.pack.rules.find(r => r.id === e.detail.rule)?.title, words = ACTIONS[e.action] || e.action; return [...(/^[a-z]/.test(words) ? [WHO[e.owner] || e.owner, " ", words] : [words]), ...(about ? [": ", about] : []), ...(e.action === "explained" && e.outcome !== "ok" ? [", ", "part of it was marked as unchecked"] : []), "."]; };
  $("record-list").replaceChildren(...desk.recorder.events.filter(e => e.action !== "fact_proposed" || e.owner !== "user").slice(-60).reverse().map(e => make("li", {}, make("span", {}, ...say(e)), ["rules_run", "explained", "file_refused"].includes(e.action) ? button("Find the cause", () => { const f = desk.trace(e.id); $("record-status").textContent = f ? `${f.what} Who: ${f.who.toLowerCase()}. ${f.fix}` : "Nothing went wrong at or before this step."; }, "quiet tiny") : null)));
  $("keep").checked = desk.keep;
}
function drawPolicy() {
  const p = desk.policy, card = $("policy-card"); card.hidden = !p; if (!p) return card.replaceChildren();
  const claimContacts = (p.insurer?.contacts || []).filter(c => ["claim", "complaint", "grievance"].includes(c.purpose)).slice(0, 5), s = p.insurer?.settled;
  card.replaceChildren(make("h3", { textContent: p.name }), make("p", { className: "payer", textContent: p.insurer?.name || "" }),
    p.withdrawn ? make("p", { className: "doubt", textContent: "This policy is no longer sold. Your own policy still counts." }) : "",
    make("p", { className: `clock ${p.tell_by?.passed ? "passed" : ""}` }, make("b", { textContent: p.tell_by ? `Tell the insurer by ${p.tell_by.show}` : "How soon to tell the insurer" }), ` ${p.tell_by ? p.tell_by.text : p.facts.find(f => f.key === "claim_intimation")?.text || p.tell}${p.tell_by?.passed ? ` ${p.tell_by.late}` : ""}`),
    make("dl", { className: "facts" }, ...p.facts.filter(f => f.key !== "claim_intimation").map(f => make("div", {}, make("dt", { textContent: f.label }), make("dd", {}, f.text || "", make("small", { textContent: `${f.clause ? `Clause ${f.clause}. ` : ""}${f.warning || ""}` }), f.quote && f.quote !== f.text ? fold(`q-${p.uin}-${f.key}`, "The policy's words", make("blockquote", { textContent: f.quote })) : null)))),
    claimContacts.length ? make("h4", { textContent: "Reach the insurer" }) : "", claimContacts.length ? list("ul", claimContacts.map(c => `${c.label || c.purpose}: ${c.value}`)) : "",
    s ? make("p", { textContent: `Claims settled in ${s.year}: ${s.value}${s.unit === "percent" || s.unit === "%" ? "%" : ""}${s.middle !== null && s.middle !== undefined ? `. Middle of ${s.compared_with} similar insurers: ${Math.round(s.middle * 100) / 100}%` : ""}. ${p.insurer.note}` }) : "",
    make("p", { className: "note" }, `${p.reading} `, p.hospitals ? link(p.hospitals, "Official hospital list") : "", p.hospitals ? ". " : "", "Data: ", link(p.credit.url, p.credit.name), "."));
}
// Pieces of one line, each in its own element, so that each is translated.
const apart = pieces => pieces.flatMap((t, i) => [i ? ", " : "", make("span", { textContent: t })]).filter(Boolean);
// New policies side by side. The order and every figure come from js/shop.js.
function drawMotor(s) {
  const { ask, motor: m } = s, t = setRows(s.kind), rate = r => make("li", {}, make("b", { textContent: `${r.year} a year` }), make("span", { textContent: r.size }), make("small", {}, `${r.whole} `, make("span", { textContent: t.years === 3 ? "for 3 years, if new" : "for 5 years, if new" })));
  $("shop-status").replaceChildren(...apart([s.label, PARTS[m.part], ...m.extras, ask.budget ? `up to ${desk.money(ask.budget)} a year` : ""].filter(Boolean)), ". ", make("span", { textContent: s.total ? `${m.policies} policies from ${m.companies} insurers.` : "Nothing on the regulator's list fits that." }));
  const only = m.set ? [...t.petrol, ...t.electric].filter(r => r.year === desk.money(m.set.year)) : t.petrol;
  $("shop-rates").hidden = false; $("shop-rates").replaceChildren(make("h3", { textContent: "The third-party part costs the same everywhere" }), make("p", { textContent: "The law makes you buy it, and the government sets its price. These are before tax." }), make("ul", {}, ...only.map(rate)),
    ...(m.set ? [] : [make("details", {}, make("summary", { textContent: "Electric" }), make("ul", {}, ...t.electric.map(rate)))]), make("p", { className: "note" }, "In force since 1 June 2022. Checked on 26 December 2026. ", link(SET_PRICE.url, "Read the rule"), ". ", make("span", { textContent: "Cover for damage to your own vehicle depends on its model, age and city. Only a quote gives that price." })));
  const fact = (name, f) => f ? make("div", {}, make("dt", { textContent: name }), make("dd", {}, f.say, f.clause ? make("small", { textContent: `Clause ${f.clause}.` }) : null)) : null;
  $("shop-list").replaceChildren(...s.list.map(p => make("li", { className: "tile" },
    make("div", { className: "plan" }, make("b", { textContent: m.one_each ? p.company : p.name }), make("small", { textContent: m.one_each ? p.name : p.company }), ...p.has.map(k => make("span", { className: "fit", textContent: EXTRAS[k][0] }))),
    make("p", { className: "price" }, make("b", { textContent: PARTS[p.part] }), m.one_each && p.count > 1 ? make("small", {}, button(`See all ${p.count} from this insurer`, () => { $("shop-text").value = `${s.label}, ${p.company}`; $("shop-form").requestSubmit(); }, "quiet")) : null),
    make("dl", { className: "facts" }, ...[fact("Extras you can add", p.addons), fact("Repair without paying first", p.cashless), fact("You pay first on each claim", p.excess), fact("Cut for old parts", p.wear), fact("When they pay", p.pays), p.record ? fact("Claims of all kinds the insurer settled", { say: `${p.record.value}% in ${p.record.year}` }) : null].filter(Boolean)),
    make("p", { className: "acts" }, button("See its terms", () => opens(p.uin), "quiet"), p.website ? link(p.website, "Insurer's site") : null))));
  $("shop-note").replaceChildren(...(s.none.length ? [`Nothing of this kind from: ${s.none.join(", ")}. `] : []), ...(m.absent.length ? ["Not in the list we read, so ask them: ", ...m.absent.flatMap((a, i) => [i ? ", " : "", a.website ? link(a.website, a.name) : a.name]), ". "] : []), m.extras.length ? "Order: names the extras you asked for, then by name. " : "Order: by name. ", "It is not a recommendation. An AI read the policy papers, and a missing line means that we did not find it. Data: ", link(s.credit.url, s.credit.name), ".");
}
function drawShop() {
  const s = desk.shopping; $("shop-list").replaceChildren(); $("shop-rates").hidden = true; $("shop-note").textContent = ""; if (!s) return void ($("shop-status").textContent = ""); if (s.motor) return drawMotor(s);
  const { ask } = s, asked = [s.label, ask.ages.length > 1 ? `ages ${ask.ages.join(", ")}` : ask.ages.length ? `age ${ask.ages[0]}` : "", ask.budget ? `up to ${desk.money(ask.budget)} a year` : "", ask.cover ? `${desk.money(ask.cover)} of cover` : ""].filter(Boolean);
  $("shop-status").replaceChildren(...apart(asked), ". ", make("span", { textContent: s.total ? `${s.total} found, ${s.priced} with a published price.` : "Nothing on the regulator's list fits that." }));
  const fact = (name, f) => f ? make("div", {}, make("dt", { textContent: name }), make("dd", {}, f.say, f.clause ? make("small", { textContent: `Clause ${f.clause}.` }) : null)) : null;
  $("shop-list").replaceChildren(...s.list.map(p => make("li", { className: `tile ${p.budget || ""}` },
    make("div", { className: "plan" }, make("b", { textContent: p.name }), make("small", { textContent: p.company }), p.budget ? make("span", { className: "fit", textContent: { within: "Fits your budget", some: "Fits in some cities", over: "Over your budget" }[p.budget] }) : null),
    make("p", { className: "price" }, make("b", {}, ...(p.price ? apart(pricePieces(p.price)) : [p.table ? "Price table published" : ask.ages.length || !p.charts ? "Price not published" : "Price by age"])), make("small", {}, p.price ? link(p.price.source, `Insurer's chart, page ${p.price.page}`) : p.table ? link(p.table.source, `Insurer's table, page ${p.table.page}`) : ask.ages.length || !p.charts ? "Ask the insurer for a quote." : "Give the ages to see the price.")),
    make("dl", { className: "facts" }, ...[fact("Waiting period for an illness you already have", p.ped), fact("Part of each bill that you pay", p.copay), fact("Room", p.room), fact("Waiting period at the start", p.initial), fact("What it covers", p.covers), fact("Longest trip", p.trip), fact("Jobs", p.jobs), fact("How long it runs", p.years), fact("Money back at the end", p.returns), p.record ? fact("Claims the insurer settled", { say: `${p.record.value}% in ${p.record.year}` }) : null].filter(Boolean)),
    make("p", { className: "acts" }, button("See its terms", () => opens(p.uin), "quiet"), p.website ? link(p.website, "Insurer's site") : null))));
  $("shop-note").replaceChildren(...(s.none.length ? [`Nothing of this kind from: ${s.none.join(", ")}. `] : []), ask.cheapest ? "Order: lowest price first, then no price. " : "Order: fits the budget, has a price, shorter wait, then name. ", "It is not a recommendation. Prices are before discounts and extras, and can have changed: the insurer's quote decides. An AI read the policy papers. Data: ", link(s.credit.url, s.credit.name), ".");
}
// ---- right after a crash, and the papers
let stage = "0", part = "policy";
const tickRow = (id, on, ...words) => { const box = make("input", { type: "checkbox" }); box.checked = on; box.addEventListener("change", () => desk.tick(id, box.checked)); return make("label", { className: "check" }, box, make("span", {}, ...words)); };
function drawNow() {
  if (view !== "now") return;
  const h = desk.helper(), steps = desk.firstSteps(); if (stage === "help" && !h) stage = "0";
  seg($("now-parts"), [...steps.map((p, i) => [String(i), p.title, `${p.steps.filter(s => s.done).length}/${p.steps.length}`]), ["note", "Write it down"], ...(h ? [["help", "Helping a stranger"]] : [])], stage, id => { stage = id; drawNow(); });
  const now = steps[stage], key = `${desk.country}:${stage}`; $("now-steps").hidden = !now; $("note-box").hidden = stage !== "note"; $("now-helper").hidden = stage !== "help"; $("now-helper").textContent = h?.say || "";
  if ($("now-steps").dataset.for !== key) {
    $("now-steps").dataset.for = key;
    $("now-steps").replaceChildren(...(now?.steps || []).map(s => make("li", { className: "tile" }, tickRow(`now:${s.id}`, s.done, make("span", { textContent: s.say })), s.call ? make("a", { className: "call", href: `tel:${s.call}`, textContent: `Call ${s.call}` }) : null)));
    const from = [...steps.flatMap(p => p.steps.map(s => s.source)), h?.source].filter(Boolean), one = [...new Map(from.map(s => [s.url, s])).values()];
    $("now-sources").parentElement.hidden = !one.length; $("now-sources").replaceChildren(...one.map(s => make("li", {}, link(s.url, s.name))));
  }
  for (const n of NOTE) if (document.activeElement !== boxes[n.id]) boxes[n.id].value = desk.details[n.id] || "";
}
const boxes = Object.fromEntries(NOTE.map(n => { const i = make(n.long ? "textarea" : "input", { id: `note-${n.id}`, autocomplete: "off", placeholder: n.hint, rows: n.long ? 5 : undefined, maxlength: String(n.max) }); $("note-fields").append(make("p", { className: n.long ? "wide" : "" }, make("label", { htmlFor: `note-${n.id}`, textContent: n.label }), i)); return [n.id, i]; }));
$("note-fields").addEventListener("change", e => { const n = NOTE.find(x => boxes[x.id] === e.target); if (n) desk.setDetails({ [n.id]: e.target.value }); });
function drawPapers() {
  const all = desk.papers(); if (!all.length) return void $("papers-list").replaceChildren(make("li", { textContent: "No papers needed yet." }));
  const mine = p => desk.files.filter(f => f.paper === p.id);
  $("papers-list").replaceChildren(...all.map(p => make("li", { className: "tile" }, tickRow(p.id, p.have, make("b", { textContent: p.name })), make("div", { className: "folds" }, ...mine(p).map(f => make("button", { type: "button", className: "mini", "aria-label": `Open ${p.name}`, on: () => files.show(f.id) }, make("img", { src: f.small, alt: "" }))), button("Add a photo", () => files.pick({ paper: p.id }, t => { $("papers-status").textContent = t; }), "quiet tiny"), button("How?", () => help.open(guideForPaper(p.name, desk.country)), "quiet tiny"), fold(p.id, p.uses.length > 1 ? `For ${p.uses.length} claims` : "What for", list_of(p.uses))))));
}
function drawLookup() {
  seg($("lookup-parts"), [["policy", "Policies"], ...(desk.country === "IN" ? [["shop", "Compare new policies"]] : []), ["hospital", "Hospitals"], ["lost", "Lost policies and money"], ["how", "How to"]], part, id => { part = id; drawLookup(); });
  for (const id of ["policy", "shop", "hospital", "lost", "how"]) $(id).hidden = id !== part;
  if (part === "shop") drawShop(); if (part === "lost") finder.draw(); if (part === "how" && !$("how").children.length) $("how").replaceChildren(...help.tiles());
}
const list_of = uses => list("ul", uses.map(u => [make("b", { textContent: u.title }), ` ${u.say}`]));
let jumped = null;
function draw() {
  document.body.dataset.country = desk.country; if (!desk.started) $("sample-note").hidden = true; $("try-sample").hidden = desk.started;
  country.value = desk.country; const india = desk.country === "IN", on = live(), g = desk.groups();
  $("danger").querySelector("span").textContent = `Call ${EMERGENCY[desk.country]}`; $("danger").querySelector("b").textContent = EMERGENCY[desk.country]; $("danger").href = `tel:${EMERGENCY[desk.country]}`; $("dock-lookup").hidden = !india; $("rime-form").hidden = india; $("dock-results").hidden = !on; $("dock-case").hidden = (!on && !desk.told().length) && !desk.covers.length && !desk.people.length; $("add-policy").hidden = $("find-lost").hidden = $("people").hidden = $("mine-heading").hidden = $("mine-list").hidden = !india;
  // When the assistant opens something, show it once.
  if (desk.shown && desk.shown !== jumped) { const to = { now: "now", papers: "papers", policy: "lookup", shop: "lookup", hospital: "lookup", lost: "lookup" }[desk.shown] || "claim"; if (to === "claim") one = desk.shown; if (to === "lookup") part = desk.shown; view = allowed(to); history.replaceState(null, "", address()); }
  // Told to the assistant and confirmed from the first page: go on to the results.
  if (desk.started && !begun && view === "home") { view = "results"; history.pushState(null, "", "#results"); scrollTo(0, 0); } begun = desk.started;
  view = allowed(view); if (view === "ask" && !desk.started) view = "home";
  for (const [v, id] of Object.entries(VIEWS)) $(id).hidden = v !== view;
  const under = ["ask", "dates", "papers", "claim"].includes(view) ? "results" : view; for (const v of ["home", "now", "results", "case", "lookup"]) under === v ? $(`dock-${v}`).setAttribute("aria-current", "page") : $(`dock-${v}`).removeAttribute("aria-current");
  $("tabs").hidden = !desk.started || ["now", "lookup", "case", "claim"].includes(view) || view === "home";
  $("tabs").replaceChildren(...[["ask", "Questions"], ["results", g.open.length ? `Results (${g.open.length})` : "Results"], ["dates", "Dates"], ["papers", "Papers"]].map(([v, words]) => make("a", { href: `#${v}`, "aria-current": v === view ? "page" : undefined, textContent: words })));
  drawWaiting(); if (view === "ask") drawAsk(); else drawnAsk = "";
  if (view === "results") drawMoney(); if (view === "claim") claims.draw($("one"), one); else $("one").replaceChildren(); if (view === "dates") drawDates(); if (view === "papers") drawPapers(); if (view === "now") drawNow(); if (view === "lookup") { fillLookup(); drawLookup(); drawPolicy(); }
  if (view === "case") {
    family.draw($("people"));
    const told = desk.told(); $("told-list").hidden = !told.length; const open = desk.groups().open, sent = open.filter(r => desk.sent[r.rule]).length, happened = desk.story();
    $("told-count").replaceChildren(...(!told.length ? [desk.covers.length || desk.files.length || desk.people.length ? "" : "Nothing here yet."] : [...happened.flatMap(([what, when]) => [make("span", { textContent: what }), ...(when ? [", ", make("span", { textContent: when })] : []), ". "]), make("span", { textContent: open.length === 1 ? "1 claim found." : `${open.length} claims found.` }), ...(sent ? [" ", make("span", { textContent: `${sent} sent.` })] : [])]));
    $("stand-list").replaceChildren(...open.map(r => claims.row(r))); $("stand-heading").hidden = $("stand-list").hidden = !open.length; $("told-heading").hidden = !told.length;
    $("gallery").replaceChildren(...claims.gallery()); $("gallery").hidden = $("gallery-heading").hidden = !told.length && !desk.covers.length && !desk.files.length && !desk.people.length; $("case-print").hidden = $("clear").hidden = !told.length && !desk.covers.length && !desk.people.length; $("case-share").hidden = !desk.started; $("case-remind").hidden = !desk.started && !desk.covers.length; $("case-pdf").hidden = $("case-print").hidden = !told.length; $("mine-list").replaceChildren(...policies.tiles());
    $("told-list").replaceChildren(...told.map(t => make("li", {}, make("button", { type: "button", className: "tile answer", "aria-label": `Change ${t.label}, now ${t.say}`, on: () => change(t.fact) }, make("small", { textContent: t.label }), make("b", { textContent: t.say }), make("i", { textContent: "Change" })))));
    $("also").replaceChildren(...(desk.started ? [["death", "Someone also died"], ["hospital", "Someone is also in hospital"], ["crash", "There was also a crash"], ["bank_trouble", "A bank also holds my money"]].filter(([e]) => desk.events.includes(e) && desk.case.values[e] !== true).map(([e, words]) => button(words, async () => { await desk.also(e); open_view("ask"); }, "quiet")) : []));
    drawRecord();
  }
  if (desk.shown && desk.shown !== jumped && view === "claim") scrollTo(0, 0);
  jumped = desk.shown;
}
$("waiting-yes").addEventListener("click", async () => { await desk.confirmWaiting(); open_view("results"); });
const save = (name, type, text) => { const url = URL.createObjectURL(new Blob([text], { type })), a = make("a", { href: url, download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000); };
$("calendar").addEventListener("click", () => reminder.open());

$("now-claims").addEventListener("click", async () => { if (!desk.started) await desk.begin(["crash"]); open_view("ask"); });
const paper = text => { $("print").textContent = text; window.print(); };
$("note-print").addEventListener("click", () => paper(desk.note_text()));
$("note-copy").addEventListener("click", async () => { try { await navigator.clipboard.writeText(desk.note_text()); $("note-status").textContent = "Copied. Read it once more before you send it."; } catch { $("note-status").textContent = "Your browser did not allow copying. Print the note instead."; } });
$("note-place").addEventListener("click", () => {
  if (!navigator.geolocation) return void ($("note-status").textContent = "This browser cannot give a location. Type the place.");
  $("note-status").textContent = "Looking for your location…";
  navigator.geolocation.getCurrentPosition(p => { const at = `${p.coords.latitude.toFixed(5)}, ${p.coords.longitude.toFixed(5)}`; desk.setDetails({ place: [desk.details.place, at].filter(Boolean).join(" ") }); $("note-status").textContent = "Added. It stays in this browser."; }, () => { $("note-status").textContent = "No location. Type the place, a landmark or the kilometre stone."; }, { enableHighAccuracy: true, timeout: 10000 });
});
$("case-pdf").addEventListener("click", async () => papers.save(await papers.summary()));
$("case-print").addEventListener("click", () => paper(desk.caseText()));

// ---- letters
let writing = null, written = "";
const inputs = Object.fromEntries(PRIVATE.map(p => { const i = make("input", { id: `mine-${p.id}`, autocomplete: p.autocomplete }); $("letter-details").append(make("p", {}, make("label", { htmlFor: `mine-${p.id}`, textContent: p.label }), i)); return [p.id, i]; }));
const letterState = words => { const ok = desk.approved(writing, $("letter-text").value); for (const b of ["copy", "print", "pdf", "mail", "sent"]) $(`letter-${b}`).disabled = !ok; $("letter-approve").disabled = ok; $("letter-status").textContent = words ?? (ok ? "Approved. Copy or print it, send it, then tell us." : ""); };
function openLetter(rule) {
  const l = desk.letter(rule); if (!l.ok) return l;
  writing = rule; written = desk.letters[rule] && desk.approved(rule, desk.letters[rule]) ? desk.letters[rule] : l.text;
  $("letter-heading").textContent = `Letter to ${l.payer}`; $("letter-text").value = written; for (const p of PRIVATE) inputs[p.id].value = desk.details[p.id] || "";
  letterState(); if (!$("letter").open) $("letter").showModal(); $("letter-heading").focus(); return { ok: true };
}
desk.openLetter = openLetter;
$("letter-details").addEventListener("change", () => {
  desk.setDetails(Object.fromEntries(PRIVATE.map(p => [p.id, inputs[p.id].value])));
  if ($("letter-text").value === written) { const l = desk.letter(writing); if (l.ok) $("letter-text").value = written = l.text; letterState(); } else letterState("Saved. You changed the letter yourself, so add these details to it by hand.");
});
$("letter-text").addEventListener("input", () => letterState());
$("letter-approve").addEventListener("click", async () => { const r = await desk.approve(writing, $("letter-text").value); letterState(r.ok ? undefined : r.reason); });
$("letter-copy").addEventListener("click", async () => { try { await navigator.clipboard.writeText($("letter-text").value); letterState("Copied."); } catch { $("letter-text").select(); letterState("Your browser did not allow copying. The text is selected, so copy it by hand."); } });
$("letter-print").addEventListener("click", () => { paper($("letter-text").value); });
const letterPdf = () => papers.letter($("letter-text").value, `Letter to ${desk.case.run.results.find(r => r.rule === writing).payer}`);
$("letter-pdf").addEventListener("click", async () => papers.save(await letterPdf())); $("letter-mail").addEventListener("click", async () => papers.mail(await letterPdf(), $("letter-status")));
$("letter-sent").addEventListener("click", async () => { const r = await desk.markSent(writing, $("letter-text").value); if (r.ok) $("letter").close(); else letterState(r.reason); });
$("letter-close").addEventListener("click", () => $("letter").close());

// ---- policies, hospitals, lost money, record
$("shop-kinds").replaceChildren(...["Health", "Car", "Two-wheeler", "Term life", "Personal accident", "Travel", "Critical illness", "Health top-up", "Daily hospital cash", "Home"].map(k => button(k, () => { $("shop-text").value = /cash$/.test(k) ? k : `${k} insurance`; $("shop-form").requestSubmit(); }, "quiet")));
$("shop-form").addEventListener("submit", async event => {
  event.preventDefault(); const text = $("shop-text").value.trim(); if (!text) return void $("shop-text").focus(); $("shop-status").textContent = "Looking…";
  try { desk.shopping = null; await desk.shopFor(text); drawShop(); } catch { $("shop-status").textContent = "The list could not be loaded. Please try again."; }
});
$("policy-form").addEventListener("submit", async event => {
  event.preventDefault(); $("policy-status").textContent = "Looking…"; $("policy-options").replaceChildren();
  try {
    const r = await desk.findPolicy($("policy-text").value); $("policy-status").textContent = r.ok ? (r.exact ? "Found it." : "Pick yours. The product number is on the first page of your policy.") : r.reason;
    if (r.exact) return void await desk.openPolicy(r.options[0].uin);
    $("policy-options").replaceChildren(...r.options.map(o => make("li", {}, button(o.name, async () => { await desk.openPolicy(o.uin); $("policy-options").replaceChildren(); $("policy-status").textContent = ""; $("policy-card").scrollIntoView({ block: "start" }); }, "option"), make("span", { textContent: `${o.insurer}. ${o.uin}` }))));
  } catch { $("policy-status").textContent = "The policy list could not be loaded. Please try again."; }
});
const LOST = [
  ["UDGAM", "https://udgam.rbi.org.in/", "Old bank deposits, at many banks in one search. Run by the Reserve Bank of India."],
  ["Bima Bharosa", "https://bimabharosa.irdai.gov.in/", "Unclaimed insurance money. Run by the insurance regulator."],
  ["MITRA", "https://app.mfcentral.com/links/inactive-folios", "Forgotten mutual funds. Set up under the securities regulator, SEBI."],
  ["EPFO member site", "https://www.epfo.gov.in/", "Provident fund accounts from earlier jobs."],
];
$("lost-list").append(...LOST.map(([name, url, words]) => make("li", { className: "tile" }, link(url, name), make("span", { textContent: words }))));
$("hospital-government").append(...GOVERNMENT_LISTS.map(g => make("li", {}, link(g.url, g.name), make("span", { textContent: g.who }))));
$("hospital-ask").append(...ASK_HOSPITAL.map(q => make("li", { textContent: q })));
let looked = false;
function fillLookup() { if (looked) return; looked = true;
desk.hospitals().then(h => {
  $("hospital-insurer").replaceChildren(make("option", { value: "", textContent: "Choose your insurer" }), ...h.insurers.map(i => make("option", { value: i.slug, textContent: i.full })));
  $("hospital-insurer").addEventListener("change", () => { const i = h.insurers.find(x => x.slug === $("hospital-insurer").value); $("hospital-answer").replaceChildren(...(!i ? [] : i.list ? [link(i.list, `Open ${i.name}'s own hospital list`), ` Link checked ${h.checked}.`] : i.website ? ["We could not find a direct link to its list. Look for “Network hospitals” on ", link(i.website, "its website"), ", or call the number on your health card."] : ["Call the number on your health card and ask for the network hospital list."])); });
}).catch(() => { $("hospital-answer").textContent = "The insurer list could not be loaded. Please reload the page."; });
load("index.json").then(d => { $("policy-note").textContent = `${d.policies.length.toLocaleString("en-IN")} policies, updated ${show(d.updated)}. An AI read them, so check against the policy's own words.`; }).catch(() => { looked = false; }); }
$("keep").addEventListener("change", async () => { try { await desk.setKeep($("keep").checked); $("record-status").textContent = desk.keep ? "Kept on this device." : "Removed from this device."; } catch { $("keep").checked = false; desk.keep = false; $("record-status").textContent = "This browser does not allow saving."; } });
$("record-check").addEventListener("click", async () => { const bad = await desk.recordOk(); $("record-status").textContent = bad ? `Entry ${bad.slice(1)} was changed or removed.` : `All ${desk.recorder.events.length} entries are in order and unchanged.`; });
$("record-save").addEventListener("click", () => save("sakring-record.json", "application/json", JSON.stringify(desk.recorder.events, null, 1)));
// ---- a sample case, so anyone can see how the offices change a result. "Possible" becomes "likely" once the transport office names the insurer.
const SAMPLE = { crash_date: "20 December 2026", injury: "grievous", other_vehicle_involved: "yes", other_vehicle_known: "yes", other_insured: "don't know", police_told: "yes", victim_role: "outside" }, ASK_OFFICE = "A car hit my sister. Ask Gaadi Bhaiya who insured PX 01 AB 4821 on 20 December 2026.";
const SAMPLE_PAPERS = [["police-report", "paper:Police report"], ["injury-report", "paper:Hospital and medical papers"]];
$("try-sample").addEventListener("click", async () => {
  if (desk.country !== "IN") desk.setCountry("IN"); await desk.begin(["crash"]); for (const [f, v] of Object.entries(SAMPLE)) await desk.answer(f, v);
  $("sample-note").hidden = false; open_view("results"); talk(true); const i = document.querySelector("#ns-input"); if (i) { i.value = ASK_OFFICE; i.dispatchEvent(new Event("input", { bubbles: true })); }
  // The case opens at once. Its two pictures follow, unless the sample was cleared in the meantime.
  for (const [name, paper] of SAMPLE_PAPERS) try {
    const blob = await (await fetch(new URL(`../sample/${name}.jpg`, import.meta.url))).blob(); if ($("sample-note").hidden) return;
    const r = await files.add(new File([blob], `${name}.jpg`), { paper }); if (r.ok && $("sample-note").hidden) return desk.dropFile(r.file.id);
  } catch { /* The case works without its pictures. */ }
});
$("sample-off").addEventListener("click", async () => { await desk.clear({ leaveCovers: true }); $("sample-note").hidden = true; open_view("home"); });
$("clear").addEventListener("click", async () => { if (!confirm("Delete your answers, papers, letters, policies and saved case from this browser? This cannot be undone.")) return; editing = null; await desk.clear(); $("record-status").textContent = ""; open_view("home"); });

const asked = location.hash; view = allowed(place(asked)); draw();
desk.restore().then(() => { if (desk.started && asked.startsWith("#claim-")) return open_view(place(asked), false); if (desk.started && view === "home") open_view("results", false); }).catch(() => {});
try { const kept = localStorage.getItem("sakring-language"); if (PAGE_LANGUAGES[kept]) speak(kept); } catch { /* private window */ }
