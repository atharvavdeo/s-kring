// Strings of marigolds, hung from the top as on a doorway. They swing when the page moves or a hand brushes them.
import { C, calm, clamp, stage } from "./art.js";
export function garland(canvas, box, speed) {
  let strings = [], W = 0, hand = null; const flowers = [];
  for (const [a, b, c] of [[C.sun, "#f7c150", "#e88d0c"], [C.red, "#ee7450", "#c74420"], [C.pink, "#f47d97", "#d13558"]]) { const f = document.createElement("canvas"); f.width = f.height = 128; const x = f.getContext("2d"); x.translate(64, 64); for (const [r, n, c2] of [[60, 14, c], [47, 12, a], [33, 10, b], [18, 8, a]]) { x.fillStyle = c2; for (let i = 0; i < n; i++) { const q = i / n * 6.283 + r; x.beginPath(); x.arc(Math.cos(q) * r * .74, Math.sin(q) * r * .74, r * .27, 0, 7); x.fill(); } x.beginPath(); x.arc(0, 0, r * .78, 0, 7); x.fill(); } flowers.push(f); }
  const hang = (w) => { W = w; const swags = w > 900 ? 3 : 2, size = clamp(w / 30, 26, 44), span = w / swags, fall = clamp(w * .12, 70, 150); strings = [];
    for (let s = 0; s < swags; s++) { const n = Math.ceil(span * 1.22 / (size * .74)), gap = Math.hypot(span / n, 0) * 1.14; strings.push({ size, gap, p: Array.from({ length: n + 1 }, (_, i) => { const x = s * span + span * i / n, y = -6 + 4 * fall * (i / n) * (1 - i / n); return { x, y, ox: x, oy: y, pin: i === 0 || i === n }; }) }); }
    for (let s = 0; s <= swags; s++) { const n = w > 900 ? 6 : 4, x = clamp(s * span, size * .4, w - size * .4); strings.push({ size, gap: size * .78, drop: true, p: Array.from({ length: n }, (_, i) => ({ x, y: -6 + i * size * .78, ox: x, oy: -6 + i * size * .78, pin: !i })) }); }
    for (let i = 0; i < 90; i++) step(1 / 60, 0); };
  const step = (dt, push) => { for (const g of strings) { for (const q of g.p) { if (q.pin) continue; const vx = (q.x - q.ox) * .985, vy = (q.y - q.oy) * .985; q.ox = q.x; q.oy = q.y; q.x += vx + push * dt * 6; q.y += vy + 1100 * dt * dt - Math.abs(push) * dt * 1.4; if (hand) { const dx = q.x - hand.x, dy = q.y - hand.y, d = Math.hypot(dx, dy); if (d < 70) { q.x += dx / (d || 1) * (70 - d) * .22; q.y += dy / (d || 1) * (70 - d) * .22; } } }
    for (let k = 0; k < 9; k++) for (let i = 1; i < g.p.length; i++) { const a = g.p[i - 1], b = g.p[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - g.gap) / d / ((a.pin ? 0 : 1) + (b.pin ? 0 : 1) || 1); if (!a.pin) { a.x += dx * f; a.y += dy * f; } if (!b.pin) { b.x -= dx * f; b.y -= dy * f; } } } };
  const s = stage(canvas, (ctx, w, h, t, dt) => {
    if (Math.abs(w - W) > 2) hang(w); if (dt) step(Math.min(dt, 1 / 40), clamp(speed() * .012 + Math.sin(t * .9) * .25, -4, 4));
    for (const g of strings) g.p.forEach((q, i) => { const last = g.drop && i === g.p.length - 1; if (last) { ctx.save(); const a = g.p[i - 1]; ctx.translate(q.x, q.y); ctx.rotate(Math.atan2(q.y - a.y, q.x - a.x) - Math.PI / 2); ctx.fillStyle = C.green; for (const r of [-.42, 0, .42]) { ctx.save(); ctx.rotate(r); ctx.beginPath(); ctx.moveTo(0, -8); ctx.quadraticCurveTo(g.size * .34, g.size * .6, 0, g.size * 1.35); ctx.quadraticCurveTo(-g.size * .34, g.size * .6, 0, -8); ctx.fill(); ctx.restore(); } ctx.restore(); } const z = g.size * (last ? .95 : 1); ctx.drawImage(flowers[g.drop ? (i % 2 ? 2 : 0) : (i % 4 === 3 ? 1 : 0)], q.x - z / 2, q.y - z / 2, z, z); });
  });
  box.addEventListener("pointermove", e => { const r = canvas.getBoundingClientRect(); hand = { x: e.clientX - r.left, y: e.clientY - r.top }; }); box.addEventListener("pointerleave", () => { hand = null; });
  return s;
}
