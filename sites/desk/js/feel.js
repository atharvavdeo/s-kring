// How the page feels: the living background, light and dark, the dock, small answers to every touch.
// None of it carries meaning. With this file gone, the page still works.
import { Living } from "./glass.js";
import { trustedScriptUrl } from "../runtime/trusted-types.js";

const $ = id => document.getElementById(id), root = document.documentElement, calm = matchMedia("(prefers-reduced-motion: reduce)");
const kept = k => { try { return localStorage.getItem(k); } catch { return null; } }, keep = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window */ } };
const wantsStill = () => kept("sakring-motion") === "off" || (calm.matches && kept("sakring-motion") !== "on");

export const water = new Living($("water"), { light: root.dataset.theme !== "dark", still: wantsStill() });
const showMotion = () => { const s = wantsStill(); root.classList.toggle("still", s); $("motion").checked = !s; water.setStill(s); };
$("motion").addEventListener("change", () => { keep("sakring-motion", $("motion").checked ? "on" : "off"); showMotion(); }); calm.addEventListener("change", showMotion); showMotion();

// Light and dark. The new colours open like a drop from the button that was pressed.
const nameTheme = () => { const dark = root.dataset.theme === "dark"; $("theme").setAttribute("aria-pressed", String(dark)); water.setLight(!dark); };
addEventListener("themechange", nameTheme); nameTheme();
$("theme").addEventListener("click", () => {
  const next = root.dataset.theme === "dark" ? "light" : "dark", swap = () => globalThis.setTheme(next), b = $("theme").getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
  if (!document.startViewTransition || root.classList.contains("still")) return swap();
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)); root.classList.add("turning");
  const t = document.startViewTransition(swap);
  t.ready.then(() => root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 620, easing: "cubic-bezier(.3, 0, .1, 1)", pseudoElement: "::view-transition-new(root)" })).catch(() => {});
  t.finished.finally(() => root.classList.remove("turning"));
});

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
