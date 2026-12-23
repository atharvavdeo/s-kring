// The panel beside any page: explain it, or fill its form. It never presses the page's own buttons.
import { PROXY, SITE, MODEL } from "./config.js";
import { DETAILS, plan, blocked, place } from "./lib/details.js";
import { askExplain, askFields, askQuestion, checked, choose, cover, readJson } from "./lib/read.js";
import { PageLanguage, PAGE_LANGUAGES } from "./lib/languages.js";
import { fillFields, readFields, readPage, showQuote, takeCase, undoFill } from "./lib/in-page.js";

const $ = id => document.getElementById(id);
const make = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) if (k === "on") e.addEventListener("click", v); else if (k in e) e[k] = v; else e.setAttribute(k, v); e.append(...kids.filter(k => k !== null && k !== undefined && k !== false)); return e; };
const button = (words, on, className = "") => make("button", { type: "button", textContent: words, className, on });
const NAMES = { en: "English", hi: "Hindi", bn: "Bengali", mr: "Marathi", te: "Telugu", ta: "Tamil", gu: "Gujarati", ur: "Urdu", kn: "Kannada", or: "Odia", ml: "Malayalam", pa: "Punjabi" };
// The model's own words are in the chosen language already, and a page's labels stay as the page wrote them.
const tongue = new PageLanguage({ root: document.body, skip: ".said, #language, script, style", load: l => fetch(`languages/${l}.json`).then(r => r.json()) });

// ---- what is kept: in memory until the browser closes, or on this device if asked
let mine = {}, dates = [], keep = false;
const save = async () => { const all = { mine, dates, keep }; await chrome.storage.session.set(all); if (keep) await chrome.storage.local.set(all); else await chrome.storage.local.remove(["mine", "dates", "keep"]); home(); };
async function restore() { const s = await chrome.storage.session.get(null), l = await chrome.storage.local.get(null), from = s.mine ? s : l; mine = from.mine || {}; dates = from.dates || []; keep = !!l.keep; $("language").value = NAMES[l.language] ? l.language : "en"; home(); await tongue.set($("language").value).catch(() => {}); }

function home() {
  const n = DETAILS.filter(d => mine[d.id]).length; $("mine-count").textContent = n ? `${n} saved` : "Add them once, use them anywhere";
  $("next").replaceChildren(...(dates.length ? [make("h2", { textContent: "Your next dates" }), make("ul", { className: "tiles" }, ...dates.map(d => make("li", {}, make("span", { textContent: d.say }), make("b", { textContent: d.show }))))] : []));
}
let job = 0;
const show = (...kids) => { $("home").hidden = true; $("work").hidden = false; $("out").replaceChildren(...kids.filter(Boolean)); };
const back = () => { job++; $("home").hidden = false; $("work").hidden = true; };
const wait = words => show(make("p", { className: "soft", role: "status", textContent: words }));
const fail = e => show(make("p", { className: "bad", role: "alert", textContent: e?.plain || "Something went wrong. Please try again." }));
const say = plain => Object.assign(new Error(plain), { plain });

// ---- the page
async function inPage(func, args = [], world = "ISOLATED") {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (!tab) throw say("Open a web page first.");
  try { return (await chrome.scripting.executeScript({ target: { tabId: tab.id }, func, args, world }))[0].result; }
  catch { throw say("Click the säkring icon in your toolbar once, so it may read this page. Browser pages and the web store cannot be read."); }
}
async function ask(messages, patience = 60000) {
  let r; try { r = await fetch(`${PROXY}/chat/completions`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model: MODEL, messages, temperature: 0.1, max_tokens: 1800, stream: false, response_format: { type: "json_object" } }), signal: AbortSignal.timeout(patience) }); }
  catch { throw say("The assistant could not be reached. Check your connection and try again."); }
  const j = await r.json().catch(() => null); if (!r.ok) throw say(j?.error?.message || "The assistant is busy. Try again in a minute.");
  const data = readJson(j?.choices?.[0]?.message?.content); if (!data) throw say("The answer could not be read. Please try again."); return data;
}
const run = work => async () => { const me = ++job; try { await work(() => me === job); } catch (e) { if (me === job) fail(e); } };
const points = (title, list) => list.length ? [make("h2", { textContent: title }), make("ul", { className: "tiles" }, ...list.map(p => make("li", {}, button(p.say, async e => { const li = e.currentTarget.parentElement, found = await inPage(showQuote, [p.quote]).catch(() => false); li.querySelector("small")?.remove(); li.append(make("small", { textContent: found ? `Marked on the page: “${p.quote}”` : `The page says: “${p.quote}”` })); }, "point said"))))] : [];

$("explain").addEventListener("click", run(async live => {
  wait("Reading the page…");
  const page = await inPage(readPage); if (!live()) return;
  if (page.pdf || page.text.length < 80) throw say(page.pdf ? "PDF files cannot be read yet. Look for the same page as a web page." : "There is too little text on this page to explain.");
  const text = choose(cover(page.text)), language = NAMES[$("language").value], got = await ask(askExplain(text, language)); if (!live()) return;
  const todo = checked(got.do, text, 3), watch = checked(got.watch, text, 4), lost = todo.left_out + watch.left_out;
  const box = make("input", { "aria-label": "Ask about this page", placeholder: "Ask about this page" }), answers = make("div"), form = make("form", { className: "ask" }, box, make("button", { type: "submit", textContent: "Ask" }));
  form.addEventListener("submit", async e => { e.preventDefault(); const q = box.value.trim().slice(0, 300); if (!q) return; answers.replaceChildren(make("p", { className: "soft", role: "status", textContent: "Looking…" }));
    try { const a = checked((await ask(askQuestion(text, cover(q), language))).points, text, 3).ok; answers.replaceChildren(...(a.length ? points(q, a) : [make("p", { textContent: "This page does not say." })])); } catch (x) { answers.replaceChildren(make("p", { className: "bad", textContent: x.plain || "Please try again." })); } });
  show(make("h1", { className: "said", textContent: String(got.what || page.title).slice(0, 220) }), ...points("To do", todo.ok), ...points("Watch for", watch.ok),
    !todo.ok.length && !watch.ok.length && make("p", { textContent: "Nothing on this page could be confirmed word for word." }), form, answers,
    make("small", { textContent: `Tap a point to see it on the page.${lost ? ` ${lost} left out, because the page did not say so.` : ""} An AI wrote this. Phone, ID and policy numbers it could spot were covered first.` }));
}));

$("fill").addEventListener("click", run(async live => {
  if (!DETAILS.some(d => mine[d.id])) return details("Add your details first.");
  wait("Looking for boxes…");
  const fields = await inPage(readFields); if (!live()) return;
  if (!fields.length) throw say("There is no form on this page.");
  const unsure = fields.filter(f => f.label && !blocked(f) && !place(f) && !f.value).slice(0, 40), have = DETAILS.filter(d => mine[d.id]);
  // What code can place is shown at once. The model's guesses join the list when they arrive.
  const list = make("ul", { className: "tiles" }), rest = make("div"), title = make("h1"), lines = [];
  const line = r => { const tick = make("input", { type: "checkbox", checked: r.sure }), value = make(r.detail === "story" ? "textarea" : "input", { value: r.value, "aria-label": r.label }); tick.addEventListener("change", count); return { r, tick, value, li: make("li", {}, make("label", { className: "pick" }, tick, make("span", {}, make("span", { className: "said", textContent: r.label }), r.sure ? null : make("small", { textContent: " (a guess)" }))), value) }; };
  let yours = [], sent = false;
  const go = button("", run(async () => {
    sent = true;
    const done = await inPage(fillFields, [lines.filter(l => l.tick.checked).map(l => ({ at: l.r.at, value: l.value.value }))]);
    show(make("h1", { textContent: done.length === 1 ? "1 box filled" : `${done.length} boxes filled` }), make("p", { textContent: "Check them on the page. Nothing was sent. You press the page's own button." }), left(yours), make("div", { className: "row" }, button("Undo", run(async () => { await inPage(undoFill); back(); }), "quiet")));
  }));
  function count() { const n = lines.filter(l => l.tick.checked).length; go.textContent = n === 1 ? "Fill 1 box" : `Fill ${n} boxes`; go.disabled = !n; }
  const draw = (guesses, looking) => {
    const p = plan(fields, mine, guesses); yours = p.yours;
    for (const r of p.rows) if (!lines.some(l => l.r.at === r.at)) { const l = line(r); lines.push(l); list.append(l.li); }
    title.textContent = lines.length ? "Is this right?" : looking ? "Looking for boxes…" : "Nothing to fill"; go.hidden = !lines.length; count();
    rest.replaceChildren(...[looking ? make("p", { className: "soft", role: "status", textContent: "Checking the other boxes…" }) : !lines.length && make("p", { textContent: "None of your saved details fit an empty box here." }), left(yours)].filter(Boolean));
  };
  draw({}, unsure.length > 0); show(title, list, go, rest);
  if (!unsure.length) return;
  const guesses = await ask(askFields(unsure.map(f => ({ ...f, label: cover(f.label) })), have), 20000).catch(() => ({}));
  if (live() && !sent) draw(guesses, false);
}));
const left = yours => yours.length ? make("details", {}, make("summary", { textContent: `Left for you (${yours.length})` }), make("ul", {}, ...yours.slice(0, 40).map(y => make("li", { className: "said", textContent: y })))) : null;

function details(note) {
  const box = d => { const i = make(d.long ? "textarea" : "input", { value: mine[d.id] || "", id: `d-${d.id}`, autocomplete: "off", ...(d.type === "date" ? { type: "date" } : {}) }); i.addEventListener("change", () => { const v = i.value.trim(); if (v) mine[d.id] = v; else delete mine[d.id]; save(); }); return make("p", { className: "field" }, make("label", { htmlFor: `d-${d.id}`, textContent: d.label }), i); };
  const stay = make("input", { type: "checkbox", checked: keep }); stay.addEventListener("change", () => { keep = stay.checked; save(); });
  show(make("h1", { textContent: "My details" }), note && make("p", { textContent: note }),
    button("Bring them from säkring", run(async () => { const page = await inPage(readPage); if (!page.desk || page.host !== new URL(SITE).host) throw say("Open säkring in this tab first, click the icon, then press this again."); const got = await inPage(takeCase, [], "MAIN"); if (!got) throw say("The case could not be read. Reload säkring and try again."); dates = got.dates || []; for (const d of DETAILS) if (got[d.id]) mine[d.id] = String(got[d.id]); await save(); details("Your details are here."); }), "quiet"),
    ...DETAILS.slice(0, 5).map(box), make("details", {}, make("summary", { textContent: "About what happened" }), ...DETAILS.slice(5).map(box)),
    make("label", { className: "pick" }, stay, make("span", { textContent: "Remember on this device. Anyone who uses this browser could see them." })),
    make("small", { textContent: "The assistant never sees these. They go only into boxes you tick." }),
    button("Delete all", () => { mine = {}; dates = []; keep = false; save(); details("Deleted."); }, "quiet"));
}
$("mine").addEventListener("click", () => { job++; details(); });
$("back").addEventListener("click", back);
$("site").href = SITE;
$("language").append(...Object.entries({ en: "English", ...PAGE_LANGUAGES }).map(([value, textContent]) => make("option", { value, textContent })));
$("language").addEventListener("change", () => { chrome.storage.local.set({ language: $("language").value }); tongue.set($("language").value).catch(() => {}); });
// Another page is in front now, so an old answer must not stay beside it.
chrome.tabs.onActivated.addListener(back);
chrome.tabs.onUpdated.addListener((id, change, tab) => { if (change.status === "loading" && tab.active) back(); });
restore();
