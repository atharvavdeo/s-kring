// The player: a sentence is said, read back, and turned into claims. One number, 0 to 1, sets the whole picture.
import { calm, clamp, ease } from "./art.js";
import { STORIES } from "./stories.js";
const LONG = 11, $ = id => document.getElementById(id), make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const rupees = n => `₹${Math.round(n).toLocaleString("en-IN")}`;

export function player(box) {
  let at = 0, story = STORIES[0], playing = false, last = 0, id = 0, seen = false, touched = false, letters = [], chips = [], tiles = [];
  const say = $("say"), notes = $("notes"), grid = $("claims"), sum = $("sum"), bar = $("scrub"), play = $("play"), yes = $("yes"), tabs = $("stories");
  function load(s) {
    story = s; box.dataset.hue = s.hue; say.replaceChildren(); notes.replaceChildren(); grid.replaceChildren(); letters = []; chips = []; tiles = [];
    for (const [text, hue] of s.says) { const w = make(hue ? "mark" : "span", hue && `c-${hue}`); for (const ch of text) { const l = make("i", "", ch); w.append(l); letters.push(l); } say.append(w); }
    for (const m of s.more) { const c = make("li", "", m); notes.append(c); chips.push(c); }
    for (const [, amount, title, by] of s.tiles) { const li = make("li"); li.append(make("b", "", amount), make("span", "", title), make("em", by ? "" : "none", by ? `By ${by}` : "No last date")); grid.append(li); tiles.push(li); }
    grid.dataset.n = s.tiles.length; for (const b of tabs.children) b.setAttribute("aria-pressed", String(b.value === s.id));
  }
  function show(t) {
    at = clamp(t); const typed = clamp(at / .34) * letters.length; letters.forEach((l, i) => l.classList.toggle("on", i < typed)); say.classList.toggle("read", at > .37);
    yes.classList.toggle("on", at > .4); yes.classList.toggle("said", at > .47); chips.forEach((c, i) => c.classList.toggle("on", at > .5 + i * .035));
    tiles.forEach((c, i) => c.style.setProperty("--in", ease((at - .58 - i * .065) / .09).toFixed(3))); sum.textContent = rupees(story.total * ease((at - .58) / .27));
    bar.value = Math.round(at * 1000); bar.style.setProperty("--at", `${at * 100}%`);
  }
  const tick = now => { if (!playing) return; id = requestAnimationFrame(tick); show(at + Math.min(.05, (now - last) / 1000) / LONG); last = now; if (at >= 1) stop(); };
  const go = () => { if (at >= 1) at = 0; playing = true; last = performance.now(); play.setAttribute("aria-label", "Pause"); play.classList.add("on"); cancelAnimationFrame(id); id = requestAnimationFrame(tick); };
  const stop = () => { playing = false; cancelAnimationFrame(id); play.setAttribute("aria-label", "Play"); play.classList.remove("on"); };
  for (const s of STORIES) { const b = make("button", "", s.tab); b.type = "button"; b.value = s.id; b.addEventListener("click", () => { touched = true; load(s); show(calm.matches ? 1 : 0); if (!calm.matches) go(); }); tabs.append(b); }
  play.addEventListener("click", () => { touched = true; playing ? stop() : go(); }); bar.addEventListener("input", () => { touched = true; stop(); show(bar.value / 1000); });
  load(story); show(calm.matches ? 1 : 0);
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !seen && !calm.matches) { seen = true; go(); } else if (!e.isIntersecting && playing) stop(); else if (e.isIntersecting && seen && !touched && at < 1) go(); }, { threshold: .35 }).observe(box);
}
