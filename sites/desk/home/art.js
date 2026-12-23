// The drawing kit of the landing page: colours, the umbrella, and the small pictures of the banner.
import { GLYPHS, WORD } from "./shapes.js";
export const INK = "#1d2b26", CREAM = "#fff4df", C = { red: "#e4572e", sun: "#f3a712", teal: "#1b7f79", pink: "#ef476f", blue: "#2b4c9b", green: "#1f8a4c", rain: "#8fb8c9" };
export const calm = matchMedia("(prefers-reduced-motion: reduce)");
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => 1 - (1 - clamp(t)) ** 3;
export const back = t => { t = clamp(t); return 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2; };

const paths = new Map();
const p2 = d => paths.get(d) || paths.set(d, new Path2D(d)).get(d);
const THIN = new Set(["ꯃ", "ᱥ"]); // these two fonts have no bold
export function letter(ctx, ch, size) { const g = GLYPHS[ch]; if (!g) return; const s = size / Math.max(g[1], g[2], 620); ctx.scale(s, s); ctx.fill(p2(g[0])); if (THIN.has(ch)) { ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 44; ctx.lineJoin = "round"; ctx.stroke(p2(g[0])); } }

// A canvas that fits its box and is drawn only while it can be seen.
export function stage(canvas, draw, { fps = 60, once = false } = {}) {
  const ctx = canvas.getContext("2d"); let w = 0, h = 0, on = false, id = 0, last = 0, t = 0;
  const size = () => { const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); w = canvas.clientWidth || r.width; h = canvas.clientHeight || r.height; canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); ctx.setTransform(d, 0, 0, d, 0, 0); paint(0); };
  const paint = dt => { ctx.save(); ctx.clearRect(0, 0, w, h); draw(ctx, w, h, t, dt); ctx.restore(); };
  const tick = now => { if (!on) return; id = requestAnimationFrame(tick); const dt = Math.min(.05, (now - last) / 1000 || 0); if (dt < 1 / fps - .004) return; last = now; t += dt; paint(dt); };
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting && !calm.matches; if (on && !was) { last = performance.now(); id = requestAnimationFrame(tick); } if (!on) cancelAnimationFrame(id); }, { rootMargin: "80px" }).observe(canvas);
  document.addEventListener("visibilitychange", () => { last = performance.now(); });
  return { repaint: () => paint(0), get time() { return t; }, get w() { return w; }, get h() { return h; } };
}

// ---- the umbrella from the side. `turn` spins it, so its panels and letters pass by.
export const PANELS = [["த", "red"], ["অ", "sun"], ["అ", "teal"], ["अ", "pink"], ["ಕ", "blue"], ["é", "sun"], ["ਪ", "teal"], ["മ", "red"], ["ଓ", "sun"], ["A", "teal"], ["ગ", "pink"], ["ے", "blue"], ["ñ", "sun"], ["ᱥ", "teal"]];
const N = PANELS.length, STEP = Math.PI * 2 / N;
export function umbrella(ctx, { rx = 356, ry = 262, turn = 0, letters = 1, seam = 5 }) {
  const rib = (x, down) => { const left = x < 0; ctx.ellipse(0, 0, Math.max(.01, Math.abs(x)), ry, 0, down ? -Math.PI / 2 : left ? Math.PI : 0, down ? (left ? -Math.PI : 0) : -Math.PI / 2, down ? left : !left); };
  ctx.lineJoin = "round"; const seen = [];
  for (let i = 0; i < N; i++) {
    let a = (i * STEP + turn) % (Math.PI * 2); if (a > Math.PI) a -= Math.PI * 2; if (a < -Math.PI) a += Math.PI * 2;
    const from = Math.max(a - STEP / 2, -Math.PI / 2), to = Math.min(a + STEP / 2, Math.PI / 2); if (to <= from) continue;
    const x1 = rx * Math.sin(from), x2 = rx * Math.sin(to), dip = (x2 - x1) * .27;
    ctx.beginPath(); ctx.moveTo(0, -ry); rib(x1, true); ctx.quadraticCurveTo((x1 + x2) / 2, -dip, x2, 0); rib(x2, false); ctx.closePath();
    ctx.fillStyle = C[PANELS[i][1]]; ctx.fill(); if (seam) { ctx.strokeStyle = CREAM; ctx.lineWidth = seam; ctx.stroke(); } seen.push([i, a]);
  }
  if (letters > .01) for (const [i, a] of seen) {
    const c = Math.cos(a); if (c < .3) continue; const down = 1.01; ctx.save(); ctx.globalAlpha *= letters * clamp((c - .3) * 4);
    ctx.translate(rx * Math.sin(a) * Math.sin(down), -ry * Math.cos(down) - 2); ctx.transform(1, Math.tan(a * .28), 0, 1, 0, 0); ctx.scale(c, 1); ctx.fillStyle = CREAM; letter(ctx, PANELS[i][0], 60); ctx.restore();
  }
}
export function shaft(ctx, { ry = 262, foot = 188, rim = CREAM, ink = INK }) {
  ctx.lineCap = "round"; const hook = () => { ctx.beginPath(); ctx.moveTo(0, -ry * .3); ctx.lineTo(0, foot); ctx.arc(-22, foot, 22, 0, Math.PI); };
  if (rim) { ctx.strokeStyle = rim; ctx.lineWidth = 22; hook(); ctx.stroke(); } ctx.strokeStyle = ink; ctx.lineWidth = 12; hook(); ctx.stroke();
}
export function tip(ctx, ry) { ctx.lineCap = "round"; ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(0, -ry - 32); ctx.lineTo(0, -ry + 2); ctx.stroke(); }

// ---- the pictures that stand on the globe. The origin is the ground, in the middle.
const fill = (ctx, d, c) => { ctx.fillStyle = c; ctx.fill(p2(d)); }, ball = (ctx, x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
export function auto(ctx, roll = 0, bob = 0) {
  ctx.save(); ctx.translate(0, bob);
  fill(ctx, "M-88-34L-80-104Q-78-122-60-122H22Q44-122 54-104L82-52Q92-34 80-24H-88Z", C.sun); fill(ctx, "M-90-54H78Q98-50 98-32Q98-20 84-20H-82Q-94-20-94-32Z", C.green);
  fill(ctx, "M-66-106H-14V-54H-72ZM6-106H22Q34-106 40-96L60-54H6Z", CREAM); ball(ctx, 26, -80, 10, INK); fill(ctx, "M8-54q2-18 18-18t20 18z", C.red);
  ctx.strokeStyle = INK; ctx.lineCap = "round"; ctx.lineWidth = 5; ctx.stroke(p2("M34-62l16-6")); ball(ctx, 90, -38, 6, CREAM); ctx.lineWidth = 7; ctx.stroke(p2("M-90-122H26")); ctx.restore();
  for (const [x, y, r] of [[-56, -16, 19], [70, -14, 16]]) { ball(ctx, x, y, r, INK); ball(ctx, x, y, r * .37, CREAM); ball(ctx, x + Math.cos(roll) * r * .68, y + Math.sin(roll) * r * .68, 2.2, CREAM); }
}
export function heart(ctx, beat = 0) {
  ctx.save(); ctx.translate(0, -68); ctx.scale(1 + beat * .09, 1 + beat * .09); ctx.translate(0, 68); fill(ctx, "M0-18C-74-66-70-118-34-118C-14-118-4-104 0-94C4-104 14-118 34-118C70-118 74-66 0-18Z", C.pink);
  ctx.strokeStyle = CREAM; ctx.lineWidth = 7; ctx.lineCap = ctx.lineJoin = "round"; ctx.stroke(p2("M-46-72h24l9-20 14 40 10-26 6 6h28")); ctx.restore();
}
export function diya(ctx, t = 0, lit = 1) {
  const f = Math.sin(t * 7) * .04 + Math.sin(t * 11.3) * .03; ctx.save(); ctx.translate(0, -36); ctx.transform(1, 0, f * 1.6, 1, 0, 0); ctx.scale(lit * (1 - f * .5), lit * (1 + f)); ctx.translate(0, 36);
  fill(ctx, "M0-104c16 20 24 32 24 46a24 24 0 0 1-48 0c0-14 8-26 24-46z", C.sun); fill(ctx, "M0-76c8 10 11 15 11 22a11 11 0 0 1-22 0c0-7 3-12 11-22z", CREAM); ctx.restore();
  fill(ctx, "M-66-38Q0-14 66-38Q58 0 0 0T-66-38Z", "#b8411c"); fill(ctx, "M-66-38Q0-58 66-38Q0-14-66-38Z", C.red); for (const [x, y] of [[-26, -16], [0, -12], [26, -16]]) ball(ctx, x, y, 4, CREAM);
}
// The word, as one drawing. Its loose dots come as separate shapes, so they can jump.
export function word(svg, dots = []) {
  const NS = "http://www.w3.org/2000/svg", add = (d, c, cls) => { const p = document.createElementNS(NS, "path"); p.setAttribute("d", d); if (c) p.setAttribute("fill", c); if (cls) p.setAttribute("class", cls); svg.append(p); return p; };
  svg.setAttribute("viewBox", `14 -728 ${WORD.w + 54} 972`); let n = 0; for (const l of WORD.letters) { add(l.d); for (const o of l.dots) { const p = add(o.d, dots[n], `dot d${n}`); if (dots.length && n++ < 2) { const g = document.createElementNS(NS, "g"); g.setAttribute("transform", "translate(-38 0)"); p.replaceWith(g); g.append(p); } } }
}
