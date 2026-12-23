// How the page feels: the living background, light and dark, the dock, small answers to every touch.
// None of it carries meaning. With this file gone, the page still works.
import { Living } from "./glass.js";
import { trustedScriptUrl } from "../runtime/trusted-types.js";

const $ = id => document.getElementById(id), root = document.documentElement, calm = matchMedia("(prefers-reduced-motion: reduce)");
const kept = k => { try { return localStorage.getItem(k); } catch { return null; } }, keep = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window */ } };
const wantsStill = () => kept("sakring-motion") === "off" || (calm.matches && kept("sakring-motion") !== "on");

// The water belongs to the glass look, so it starts the first time that look is on.
let glass = null; const water = { setLight: v => glass?.setLight(v), setStill: v => glass?.setStill(v), point: (x, y) => glass?.point(x, y), drop: (x, y) => glass?.drop(x, y) };
const dress = () => {
  const cream = root.dataset.look === "umbrella"; for (const b of document.querySelectorAll("[data-look-is]")) b.setAttribute("aria-pressed", String(b.dataset.lookIs === root.dataset.look));
  if (cream) import("./umbrella.js").catch(() => {}); else glass ??= new Living($("water"), { light: root.dataset.theme !== "dark", still: wantsStill() }); glass?.rest(cream);
};
addEventListener("lookchange", dress); dress();
const showMotion = () => { const s = wantsStill(); root.classList.toggle("still", s); $("motion").checked = !s; water.setStill(s); };
$("motion").addEventListener("change", () => { keep("sakring-motion", $("motion").checked ? "on" : "off"); showMotion(); }); calm.addEventListener("change", showMotion); showMotion();

// Light and dark. The new colours open like a drop from the button that was pressed.
const nameTheme = () => { const dark = root.dataset.theme === "dark"; $("theme").setAttribute("aria-pressed", String(dark)); water.setLight(!dark); };
addEventListener("themechange", nameTheme); nameTheme();
$("theme").addEventListener("click", () => {
  const next = root.dataset.theme === "dark" ? "light" : "dark"; reveal($("theme"), () => globalThis.setTheme(next));
});
function reveal(from, swap) {
  const b = from.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
  if (!document.startViewTransition || root.classList.contains("still")) return swap();
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)); root.classList.add("turning");
  const t = document.startViewTransition(swap);
  t.ready.then(() => root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 620, easing: "cubic-bezier(.3, 0, .1, 1)", pseudoElement: "::view-transition-new(root)" })).catch(() => {});
  t.finished.finally(() => root.classList.remove("turning"));
}

// The two looks: in the settings, and in the small note that begins each visit.
const other = () => root.dataset.look === "umbrella" ? "glass" : "umbrella", told = () => { root.classList.remove("ask-look"); try { sessionStorage.setItem("sakring-look-asked", "1"); } catch { /* private window */ } };
for (const b of document.querySelectorAll("[data-look-is]")) b.addEventListener("click", () => { if (b.dataset.lookIs !== root.dataset.look) reveal(b, () => globalThis.setLook(b.dataset.lookIs)); });
$("look-swap").addEventListener("click", () => reveal($("look-swap"), () => globalThis.setLook(other()))); $("look-keep").addEventListener("click", told);
// The note makes way as soon as someone starts with something.
document.addEventListener("click", e => { if (e.target.closest?.('[data-event], [data-talk], [data-speak], a[href^="#"], #menu')) told(); }); addEventListener("keydown", e => { if (e.key === "Escape") told(); });

// Light follows the pointer across a button, and every press sends a ripple through the water.
let seen = false;
addEventListener("pointermove", e => {
  if (seen) return; seen = true;
  requestAnimationFrame(() => { seen = false; water.point(e.clientX, e.clientY); const lit = e.target.closest?.("button, .event, .urgent, .dock a"); if (lit) { const b = lit.getBoundingClientRect(); lit.style.setProperty("--x", `${e.clientX - b.left}px`); lit.style.setProperty("--y", `${e.clientY - b.top}px`); } });
}, { passive: true });
addEventListener("pointerdown", e => water.drop(e.clientX, e.clientY), { passive: true });

// The dock marks where you are with one capsule that slides.
const dock = $("dock"), glow = $("dock-glow");
function slide() {
  const now = dock.querySelector('[aria-current="page"]'); glow.hidden = !now; if (!now) return;
  glow.style.cssText = `width: ${now.offsetWidth}px; height: ${now.offsetHeight}px; transform: translate(${now.offsetLeft}px, ${now.offsetTop}px)`;
}
new MutationObserver(slide).observe(dock, { subtree: true, attributes: true, attributeFilter: ["aria-current", "hidden"], characterData: true, childList: true }); new ResizeObserver(slide).observe(dock); document.fonts?.ready.then(slide);

// Any status line that ends in "…" is waiting for something, so it gets a loader.
const waits = n => { const s = n.nodeType === 1 ? n.closest('[role="status"]') : n.parentElement?.closest('[role="status"]'); if (s) s.classList.toggle("busy", /…\s*$/.test(s.textContent)); };
new MutationObserver(list => list.forEach(m => waits(m.target))).observe(document.body, { subtree: true, childList: true, characterData: true }); document.querySelectorAll('[role="status"]').forEach(waits);

// The page keeps working without a connection, once it has been opened. The road is where that matters.
const line = () => { $("offline").hidden = navigator.onLine; }; addEventListener("online", line); addEventListener("offline", line); line();
if ("serviceWorker" in navigator && isSecureContext) addEventListener("load", () => navigator.serviceWorker.register(trustedScriptUrl(new URL("../sw.js", import.meta.url).href)).catch(() => {}));
