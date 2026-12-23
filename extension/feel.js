// The panel's look in motion: the living background, light and dark, loaders. The panel works without it.
import { Living } from "./lib/glass.js";
const $ = id => document.getElementById(id), root = document.documentElement, calm = matchMedia("(prefers-reduced-motion: reduce)");
const water = new Living($("water"), { light: root.dataset.theme !== "dark", still: calm.matches });
const still = () => { root.classList.toggle("still", calm.matches); water.setStill(calm.matches); }; calm.addEventListener("change", still); still();
const name = () => { const dark = root.dataset.theme === "dark"; $("theme").setAttribute("aria-pressed", String(dark)); water.setLight(!dark); }; addEventListener("themechange", name); name();
$("theme").addEventListener("click", () => globalThis.setTheme(root.dataset.theme === "dark" ? "light" : "dark"));
addEventListener("pointerdown", e => water.drop(e.clientX, e.clientY), { passive: true });
addEventListener("pointermove", e => { water.point(e.clientX, e.clientY); const b = e.target.closest?.("button"); if (b) { const r = b.getBoundingClientRect(); b.style.setProperty("--x", `${e.clientX - r.left}px`); b.style.setProperty("--y", `${e.clientY - r.top}px`); } }, { passive: true });
new MutationObserver(() => { water.wake(); for (const s of document.querySelectorAll('[role="status"]')) s.classList.toggle("busy", /…\s*$/.test(s.textContent)); }).observe(document.body, { subtree: true, childList: true, characterData: true });
