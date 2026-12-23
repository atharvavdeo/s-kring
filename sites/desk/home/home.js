// Starts the landing page. Everything here is decoration or a shortcut: the page reads the same without it.
import { C, auto, calm, clamp, diya, ease, heart, shaft, stage, tip, umbrella, word } from "./art.js";
import { hero } from "./hero.js"; import { player } from "./story.js"; import { flower } from "./flower.js"; import { voices, wheel } from "./wheel.js"; import { garland } from "./garland.js";
const $ = id => document.getElementById(id), all = q => [...document.querySelectorAll(q)];

// ---- one scroll reader for the whole page
let speed = 0, lastY = scrollY, places = [], bar = $("bar");
const measure = () => { places = all("[data-in]").map(e => { let y = 0; for (let n = e; n; n = n.offsetParent) y += n.offsetTop; return { e, y, h: e.offsetHeight, side: Number(e.dataset.in) || 0 }; }); move(); };
function move() {
  if (calm.matches) return; const h = innerHeight, y = scrollY;
  for (const p of places) { const v = ease((y + h - p.y + 40) / Math.min(h * .42, 380)); if (p.v === v) continue; p.v = v; p.e.style.setProperty("--v", v.toFixed(3)); p.e.style.setProperty("--side", p.side); }
}
addEventListener("scroll", () => { const y = scrollY, d = y - lastY; speed = speed * .6 + d * .4; if (Math.abs(d) > 4) bar.classList.toggle("away", d > 0 && y > innerHeight * .7); bar.classList.toggle("off-top", y > 30); lastY = y; move(); }, { passive: true });
setInterval(() => { speed *= .7; if (Math.abs(speed) < .1) speed = 0; }, 60);
new ResizeObserver(measure).observe(document.body); document.fonts?.ready.then(measure);
const through = (el, a = .9, b = .25) => () => { const r = el.getBoundingClientRect(), m = r.top + r.height / 2, h = innerHeight; return clamp((h * a + r.height / 2 - m) / (h * (a - b) + r.height / 2)); };

for (const s of all("svg.word")) word(s, s.dataset.dots === "on" ? [C.sun, C.pink, "#3aa79e"] : []);
hero($("sky"), $("top")); player($("player"));

// ---- three hard days: the pictures come alive under a hand, and slowly by themselves
for (const c of all("canvas[data-pic]")) {
  let go = 0, over = 0; const card = c.closest("a"); for (const [n, v] of [["pointerenter", 1], ["pointerleave", 0], ["focus", 1], ["blur", 0]]) card.addEventListener(n, () => { over = v; });
  stage(c, (ctx, w, h, t, dt) => { go += dt * (1 + over * 2.2); const k = Math.min(w / 270, h / 190), g = h * .84; ctx.translate(w / 2, g);
    ctx.fillStyle = "#fff4df30"; ctx.beginPath(); ctx.ellipse(0, w * 1.55, w * 1.6, w * 1.6 - 8, 0, 0, 7); ctx.fill(); ctx.scale(k * 1.12, k * 1.12);
    if (c.dataset.pic === "auto") { ctx.fillStyle = "#1d2b2622"; for (let i = 0; i < 4; i++) { const x = 170 - ((go * 90 + i * 110) % 440); ctx.fillRect(x, 16, 46, 6); } auto(ctx, go * 6, Math.sin(go * 9) * 1.2); }
    else if (c.dataset.pic === "heart") heart(ctx, Math.max(0, Math.sin(go * 4.4)) ** 8 + .6 * Math.max(0, Math.sin(go * 4.4 - .9)) ** 8); else diya(ctx, go); });
}
const petals = flower($("flower"), $("rule"), $("rule-land"), through($("flower")));
new IntersectionObserver(async ([e], me) => { if (!e.isIntersecting) return; me.disconnect(); petals.set((await import("../engine/packs/index.js")).PACKS); }, { rootMargin: "900px" }).observe($("flower"));

// ---- 56 days, burning down as you read
const days = $("days-left"), grid = $("days"), many = 56; for (let i = 0; i < many; i++) grid.append(document.createElement("i"));
const near = through(grid, .8, .42), burn = () => { const n = calm.matches ? many : Math.round(many * (1 - near() * .82)); if (days.textContent !== String(n)) { days.textContent = n; [...grid.children].forEach((d, i) => { d.className = i < many - n ? "gone" : i === many - n ? "now" : ""; }); } }; addEventListener("scroll", burn, { passive: true }); burn();

// ---- languages and voices
let ring; const talk = voices(all("#voices button"), t => ring.to(t)); ring = wheel($("wheel"), $("tongue"), $("tongue-en"), { level: () => talk.level(), scrolled: () => clamp(speed * -.045, -2, 2) });
new IntersectionObserver(([e]) => { if (!e.isIntersecting) talk.stop(); }).observe($("speak"));
// ---- the closed umbrella that opens over your answers
{ const c = $("shelter"), at = through(c, .85, .45); stage(c, (ctx, w, h, t) => { const u = calm.matches ? 1 : ease(at()), k = Math.min(w / 420, h / 400); ctx.translate(w / 2, h * .60); ctx.scale(k, k); const rx = 24 + 150 * u, ry = 200 - 84 * u; ctx.save(); ctx.translate(0, -4); shaft(ctx, { ry, foot: 120, rim: "", ink: "#1d2b26" }); umbrella(ctx, { rx, ry, turn: t * .12, letters: 0, seam: 3 }); tip(ctx, ry); ctx.restore(); }); }
garland($("garland"), $("begin"), () => speed);
new IntersectionObserver(([e]) => $("big-word").classList.toggle("in", e.isIntersecting), { threshold: .4 }).observe($("big-word"));
