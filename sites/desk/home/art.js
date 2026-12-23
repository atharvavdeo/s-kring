// The drawing kit of the landing page: colours, the umbrella, and the small pictures of the banner.
import { GLYPHS, WORD } from "./shapes.js";
export const INK = "#1d2b26", CREAM = "#fff4df", C = { red: "#e4572e", sun: "#f3a712", teal: "#1b7f79", pink: "#ef476f", blue: "#2b4c9b", green: "#1f8a4c", rain: "#8fb8c9" };
export const calm = matchMedia("(prefers-reduced-motion: reduce)");
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => 1 - (1 - clamp(t)) ** 3;
export const back = t => { t = clamp(t); return 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2; };

const SUNNY = "#ffd36b";
const paths = new Map();
const p2 = d => paths.get(d) || paths.set(d, new Path2D(d)).get(d);
const THIN = new Set(["ꯃ", "ᱥ"]); // these two fonts have no bold
export function letter(ctx, ch, size) { const g = GLYPHS[ch]; if (!g) return; const s = size / Math.max(g[1], g[2], 620); ctx.scale(s, s); ctx.fill(p2(g[0])); if (THIN.has(ch)) { ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 44; ctx.lineJoin = "round"; ctx.stroke(p2(g[0])); } }

// A canvas that fits its box and is drawn only while it can be seen.
export function stage(canvas, draw, { fps = 60, hush = () => calm.matches } = {}) {
  const ctx = canvas.getContext("2d"); let w = 0, h = 0, on = false, seen = false, id = 0, last = 0, t = 0;
  const size = () => { const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); w = canvas.clientWidth || r.width; h = canvas.clientHeight || r.height; canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); ctx.setTransform(d, 0, 0, d, 0, 0); paint(0); };
  const paint = dt => { ctx.save(); ctx.clearRect(0, 0, w, h); draw(ctx, w, h, t, dt); ctx.restore(); };
  const tick = now => { if (!on) return; id = requestAnimationFrame(tick); const dt = Math.min(.05, (now - last) / 1000 || 0); if (dt < 1 / fps - .004) return; last = now; t += dt; paint(dt); };
  new ResizeObserver(size).observe(canvas);
  const check = () => { const was = on; on = seen && !hush(); if (on && !was) { last = performance.now(); id = requestAnimationFrame(tick); } if (!on) cancelAnimationFrame(id); };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; check(); }, { rootMargin: "80px" }).observe(canvas);
  document.addEventListener("visibilitychange", () => { last = performance.now(); });
  return { check, repaint: () => paint(0), get time() { return t; }, get w() { return w; }, get h() { return h; } };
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
// A nurse in a sari, with a heart in her hands.
export function nurse(ctx, t = 0, beat = 0) {
  const sway = Math.sin(t * 1.7) * 3, skin = "#a8653a", sari = C.blue, edge = C.sun; ctx.lineCap = ctx.lineJoin = "round";
  ctx.fillStyle = "#1f3a7c"; ctx.beginPath(); ctx.moveTo(-14, -92); ctx.bezierCurveTo(-34, -76, -36 - sway, -48, -44 - sway * 2, -22); ctx.lineTo(-27 - sway, -17); ctx.bezierCurveTo(-22, -44, -14, -58, -6, -70); ctx.fill(); ctx.strokeStyle = edge; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-43 - sway * 2, -21); ctx.lineTo(-28 - sway, -17); ctx.stroke();
  for (const x of [-10, 9]) { ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(x + 2, -2, 9, 4, 0, 0, 7); ctx.fill(); }
  fill(ctx, "M-15-62C-20-40-26-20-27-5Q0 1 27-5C25-22 19-42 15-62Z", sari); ctx.strokeStyle = "#5f7dc6"; ctx.lineWidth = 2; for (const [x, y] of [[-3, -7], [4, 0], [11, 7]]) { ctx.beginPath(); ctx.moveTo(x, -56); ctx.quadraticCurveTo(x + y * .3, -30, x + y, -10); ctx.stroke(); } ctx.strokeStyle = edge; ctx.lineWidth = 5; ctx.stroke(p2("M-26-8Q0-2 26-8"));
  fill(ctx, "M-14-92Q0-98 14-92L17-60Q0-54-16-60Z", C.sun); fill(ctx, "M-15-62Q-2-70 10-94L16-90Q22-74 16-58Q0-53-15-58Z", sari); ctx.lineWidth = 3; ctx.stroke(p2("M-15-63Q-2-71 9-94"));
  ctx.strokeStyle = skin; ctx.lineWidth = 8; ctx.stroke(p2("M-14-84Q-21-70-5-66L16-70")); fill(ctx, "M-6-102H6V-90Q0-86-6-90Z", skin);
  ball(ctx, -11, -106, 8, INK); ball(ctx, 0, -110, 15, INK); ball(ctx, 1, -107, 13, skin); fill(ctx, "M-13-109Q-10-125 2-123Q14-121 14-108Q8-117 1-118Q-6-117-13-109Z", INK); fill(ctx, "M-13-120Q0-131 13-120L10-114Q0-121-11-113Z", CREAM); ball(ctx, 0, -121, 2.4, C.pink); ball(ctx, 1, -112, 1.7, C.red);
  ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke(p2("M-6-107q2.500 2 5 0M4-107q2.500 2 5 0M-2-100q3.500 3 7 0"));
  ctx.save(); ctx.translate(30, -72); ctx.scale(.44 + beat * .06, .44 + beat * .06); ctx.translate(0, 68); fill(ctx, "M0-18C-74-66-70-118-34-118C-14-118-4-104 0-94C4-104 14-118 34-118C70-118 74-66 0-18Z", C.pink); ctx.strokeStyle = CREAM; ctx.lineWidth = 9; ctx.stroke(p2("M-42-72h20l9-20 14 40 10-26 6 6h24")); ctx.restore();
  ctx.strokeStyle = skin; ctx.lineWidth = 8; ctx.stroke(p2("M14-85Q30-68 24-57L16-54"));
}
// The Kashi Vishwanath temple in Varanasi, much simplified: gold spires over red sandstone.
export function temple(ctx, t = 0) {
  const gold = C.sun, deep = "#d9850a", stone = "#c4502a", dark = "#983414";
  const spire = (x, y, w, h, c, line) => { ctx.save(); ctx.translate(x, y); ctx.fillStyle = c; const s = () => { ctx.beginPath(); ctx.moveTo(-w, 0); ctx.bezierCurveTo(-w * 1.04, -h * .5, -w * .5, -h * .82, -w * .24, -h); ctx.lineTo(w * .24, -h); ctx.bezierCurveTo(w * .5, -h * .82, w * 1.04, -h * .5, w, 0); ctx.closePath(); }; s(); ctx.fill(); ctx.save(); ctx.clip(); ctx.strokeStyle = line; ctx.lineWidth = w * .1; for (const k of [-.5, 0, .5]) { ctx.beginPath(); ctx.moveTo(w * k * 1.2, 0); ctx.bezierCurveTo(w * k * 1.2, -h * .5, w * k * .6, -h * .8, w * k * .24, -h); ctx.stroke(); } ctx.lineWidth = w * .07; for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-w, -h * i / 6.5); ctx.quadraticCurveTo(0, -h * i / 6.5 + w * .14, w, -h * i / 6.5); ctx.stroke(); } ctx.restore();
    ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, -h - w * .06, w * .42, w * .15, 0, 0, 7); ctx.fill(); ball(ctx, 0, -h - w * .3, w * .19, c); ctx.beginPath(); ctx.moveTo(-w * .08, -h - w * .4); ctx.lineTo(0, -h - w * .82); ctx.lineTo(w * .08, -h - w * .4); ctx.fill(); ctx.restore(); };
  const flag = (x, y, s) => { const f = i => Math.sin(t * 5 - i) * 2.4 * s; ctx.strokeStyle = CREAM; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 24 * s); ctx.stroke(); ctx.fillStyle = C.red; ctx.beginPath(); ctx.moveTo(x, y - 24 * s); ctx.quadraticCurveTo(x + 11 * s, y - 25 * s + f(0), x + 25 * s, y - 16 * s + f(1.4)); ctx.quadraticCurveTo(x + 11 * s, y - 13 * s + f(.7), x, y - 9 * s); ctx.fill(); };
  spire(20, -52, 23, 84, gold, deep); flag(20, -150, .9); spire(56, -50, 13, 44, stone, dark);
  // the gold dome on the left
  ctx.fillStyle = gold; ctx.beginPath(); ctx.moveTo(-53, -52); ctx.bezierCurveTo(-62, -78, -42, -88, -32, -99); ctx.bezierCurveTo(-22, -88, -2, -78, -11, -52); ctx.fill(); ctx.strokeStyle = deep; ctx.lineWidth = 2.4; for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(-32 + k * 11, -53); ctx.quadraticCurveTo(-32 + k * 15, -78, -32 + k * 2, -95); ctx.stroke(); } ball(ctx, -32, -101, 3.6, gold); flag(-32, -103, .62);
  spire(1, -50, 9, 32, gold, deep); spire(38, -50, 9, 32, gold, deep);
  fill(ctx, "M-62-54H72V-46H-62Z", gold); fill(ctx, "M-58-46H68V-12H-58Z", stone); fill(ctx, "M-66-14H76V-6H-66ZM-74-6H84V3H-74Z", dark);
  for (const x of [-40, 50]) { ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(x - 9, -14); ctx.lineTo(x - 9, -30); ctx.quadraticCurveTo(x - 8, -38, x, -41); ctx.quadraticCurveTo(x + 8, -38, x + 9, -30); ctx.lineTo(x + 9, -14); ctx.fill(); }
  ctx.fillStyle = gold; ctx.beginPath(); ctx.moveTo(-14, -14); ctx.lineTo(-14, -30); ctx.quadraticCurveTo(-12, -41, 5, -44); ctx.quadraticCurveTo(22, -41, 24, -30); ctx.lineTo(24, -14); ctx.fill(); ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(-8, -14); ctx.lineTo(-8, -28); ctx.quadraticCurveTo(-6, -36, 5, -38); ctx.quadraticCurveTo(16, -36, 18, -28); ctx.lineTo(18, -14); ctx.fill(); ball(ctx, 5, -19, 4.6 + Math.sin(t * 6) * .5, SUNNY);
}
// A bank with a note stuck half way out of its door. `t` tugs at the note.
export function bank(ctx, t = 0) {
  const tug = Math.max(0, Math.sin(t * 2.2)) ** 3 * 7;
  fill(ctx, "M-78-84L0-128L78-84V-74H-78Z", C.teal); ball(ctx, 0, -98, 11, C.sun); fill(ctx, "M-70-74H70V-10H-70Z", CREAM); fill(ctx, "M-84-10H84V3H-84Z", "#135e59");
  for (const x of [-60, -36, 22, 46]) fill(ctx, `M${x}-70h14v56h-14z`, C.teal); fill(ctx, "M-15-58H15V-10H-15Z", INK);
  ctx.save(); ctx.translate(0, tug); fill(ctx, "M-12-34H12V8H-12Z", "#7fc08f"); ball(ctx, 0, -10, 6, CREAM); ctx.restore(); fill(ctx, "M-18-60H18V-28H-18Z", INK);
}
// One of the hard days as a small moving picture. It wakes up when a hand is on its card.
export function picture(canvas, kind, card, options) {
  let go = 0, over = 0; for (const [n, v] of [["pointerenter", 1], ["pointerleave", 0], ["focus", 1], ["blur", 0]]) card.addEventListener(n, () => { over = v; });
  return stage(canvas, (ctx, w, h, t, dt) => { go += dt * (1 + over * 2.2); const k = Math.min(w / 270, h / 190) * 1.12; ctx.translate(w / 2, h * .84);
    if (w > 200) { ctx.fillStyle = "#fff4df30"; ctx.beginPath(); ctx.ellipse(0, w * 1.55, w * 1.6, w * 1.6 - 8, 0, 0, 7); ctx.fill(); } ctx.scale(k, k);
    if (kind === "crash") { ctx.fillStyle = "#1d2b2622"; if (w > 200) for (let i = 0; i < 4; i++) { const x = 170 - ((go * 90 + i * 110) % 440); ctx.fillRect(x, 16, 46, 6); } auto(ctx, go * 6, Math.sin(go * 9) * 1.2); }
    else if (kind === "hospital") { ctx.scale(1.02, 1.02); nurse(ctx, go, Math.max(0, Math.sin(go * 4.4)) ** 8 + .6 * Math.max(0, Math.sin(go * 4.4 - .9)) ** 8); } else if (kind === "bank_trouble") bank(ctx, go); else { ctx.scale(.86, .86); ctx.translate(-5, 2); temple(ctx, go); } }, options);
}
// The word, as one drawing. Its loose dots come as separate shapes, so they can jump.
export function word(svg, dots = []) {
  const NS = "http://www.w3.org/2000/svg", add = (d, c, cls) => { const p = document.createElementNS(NS, "path"); p.setAttribute("d", d); if (c) p.setAttribute("fill", c); if (cls) p.setAttribute("class", cls); svg.append(p); return p; };
  svg.setAttribute("viewBox", `14 -728 ${WORD.w + 54} 972`); let n = 0; for (const l of WORD.letters) { add(l.d); for (const o of l.dots) { const p = add(o.d, dots[n], `dot d${n}`); if (dots.length && n++ < 2) { const g = document.createElementNS(NS, "g"); g.setAttribute("transform", "translate(-38 0)"); p.replaceWith(g); g.append(p); } } }
}
