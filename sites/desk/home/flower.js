// A marigold with one petal for each rule. The names come from the rules engine itself.
import { C, CREAM, INK, calm, clamp, ease, stage } from "./art.js";
const HUE = { IN: [C.sun, "#f6bb45"], US: [C.blue, "#4463b5"], CA: [C.pink, "#f37792"] }, LAND = { IN: "India", US: "United States", CA: "Canada" }, GOLD = Math.PI * (3 - Math.sqrt(5));
export function flower(canvas, label, country, progress) {
  let rules = [], pick = 0, since = 0, mine = false; const shown = i => { pick = i; const r = rules[i]; if (r) { label.textContent = r.title; country.textContent = LAND[r.c]; country.dataset.c = r.c; } };
  // The outer petals are India's, so the flower reads as a marigold.
  const set = PACKS => { rules = ["CA", "US", "IN"].flatMap(c => PACKS[c].rules.map(r => ({ c, title: r.title }))); shown(40); };
  const spot = (i, R) => { const f = Math.sqrt((i + 9) / (rules.length + 9)); return [i * GOLD, R * f, R * (.13 + .17 * f)]; };
  const s = stage(canvas, (ctx, w, h, t, dt) => {
    if (!rules.length) return; const R = Math.min(w, h) / 2 * .80, open = calm.matches ? 1 : progress(); ctx.translate(w / 2, h / 2); ctx.rotate(calm.matches ? 0 : t * .025 + open * .5);
    if (!mine && dt && (since += dt) > 2.6) { since = 0; shown((pick + 31) % rules.length); }
    const petal = (i, up) => { const [a, r, size] = spot(i, R), g = ease(clamp(open * 2.1 - i / rules.length)); if (g <= .01) return; ctx.save(); ctx.rotate(a); ctx.translate(r * (.35 + .65 * g), 0); ctx.scale(g * (up ? 1.28 : 1), g * (up ? 1.28 : 1)); const [x, y] = HUE[rules[i].c];
      ctx.beginPath(); ctx.moveTo(-size * 1.15, 0); ctx.bezierCurveTo(-size * .5, -size * 1.15, size * .8, -size, size, -size * .28); ctx.quadraticCurveTo(size * .82, 0, size, size * .28); ctx.bezierCurveTo(size * .8, size, -size * .5, size * 1.15, -size * 1.15, 0); ctx.fillStyle = up ? C.red : i % 2 ? x : y; ctx.fill(); ctx.strokeStyle = CREAM; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); };
    for (let i = rules.length - 1; i >= 0; i--) if (i !== pick) petal(i); petal(pick, true);
    ctx.beginPath(); ctx.arc(0, 0, R * .2, 0, 7); ctx.fillStyle = INK; ctx.fill();
  });
  const near = e => { const r = canvas.getBoundingClientRect(), R = Math.min(r.width, r.height) / 2 * .80, turn = calm.matches ? 0 : s.time * .025 + progress() * .5, x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; let best = -1, d = R * .2; rules.forEach((_, i) => { const [a, q] = spot(i, R), n = Math.hypot(q * Math.cos(a + turn) - x, q * Math.sin(a + turn) - y); if (n < d) { d = n; best = i; } }); if (best >= 0 && best !== pick) { shown(best); if (calm.matches) s.repaint(); } };
  canvas.addEventListener("pointermove", e => { mine = true; near(e); }); canvas.addEventListener("pointerdown", near); canvas.addEventListener("pointerleave", () => { mine = false; since = 0; });
  return { set: p => { set(p); s.repaint(); } };
}
