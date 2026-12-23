// The end of the page is the front of a house. Marigolds hang from its beam, the brass bells ring, and two parrots live on the roof.
import { C, CREAM, INK, calm, clamp, ease, mix, stage } from "./art.js";
const CLAY = ["#c84a22", "#d95f33", "#b8411c"], BRASS = "#d9931a", SHINE = "#ffd36b", LEAF = "#1f8a4c";

export function porch(canvas, box, speed) {
  let strings = [], bells = [], petals = [], birds = [], W = 0, H = 0, hand = null, grab = null, sound = null, top = 0, roof = 0, beam = 0, post = 0, size = 0; const flowers = [];
  for (const [a, b, c] of [[C.sun, "#f7c150", "#e88d0c"], [C.red, "#ee7450", "#c74420"], [C.pink, "#f47d97", "#d13558"]]) { const f = document.createElement("canvas"); f.width = f.height = 128; const x = f.getContext("2d"); x.translate(64, 64); for (const [r, n, c2] of [[60, 14, c], [47, 12, a], [33, 10, b], [18, 8, a]]) { x.fillStyle = c2; for (let i = 0; i < n; i++) { const q = i / n * 6.283 + r; x.beginPath(); x.arc(Math.cos(q) * r * .74, Math.sin(q) * r * .74, r * .27, 0, 7); x.fill(); } x.beginPath(); x.arc(0, 0, r * .78, 0, 7); x.fill(); } flowers.push(f); }

  const build = (w, h) => {
    const wide = w > 900; W = w; H = h; top = wide ? 84 : 64; roof = clamp(w * .075, 60, 118); beam = clamp(w * .024, 18, 34); post = clamp(w * .05, 22, 70); size = clamp(w / 32, 24, 42);
    const y0 = top + roof + beam * .72, left = post * .8, span = (w - left * 2) / (wide ? 3 : 2), swags = wide ? 3 : 2, fall = clamp(w * .1, 60, 130); strings = []; bells = [];
    const line = (n, at, more) => strings.push({ size, ...more, p: Array.from({ length: n }, (_, i) => { const [x, y, pin] = at(i); return { x, y, ox: x, oy: y, pin }; }) });
    for (let s = 0; s < swags; s++) { const n = Math.ceil(span * 1.22 / (size * .74)); line(n + 1, i => [left + s * span + span * i / n, y0 + 4 * fall * (i / n) * (1 - i / n), i === 0 || i === n], { gap: span / n * 1.12 }); }
    for (let s = 0; s <= swags; s++) { const bell = s > 0 && s < swags, n = bell ? (wide ? 5 : 4) : (wide ? 6 : 4), x = left + s * span + (s ? s === swags ? -post * .55 : 0 : post * .55); line(n, i => [x, y0 + i * size * .78, !i], { gap: size * .78, drop: true, bell }); if (bell) bells.push({ g: strings.at(-1), swing: 0, turn: 0 }); }
    if (birds.length === 0) birds = [{ at: .17, side: 1, c: LEAF }, { at: .8, side: -1, c: "#2f9e5b" }].map(b => ({ ...b, from: b.at, to: b.at, go: 1, hop: Math.random() * 6 }));
    for (let i = 0; i < 90; i++) step(1 / 60, 0);
  };
  const step = (dt, push) => { for (const g of strings) { for (const q of g.p) { if (q.pin) continue; const vx = (q.x - q.ox) * .985, vy = (q.y - q.oy) * .985; q.ox = q.x; q.oy = q.y; q.x += vx + push * dt * 6; q.y += vy + 1100 * dt * dt - Math.abs(push) * dt * 1.4; if (hand && !grab) { const dx = q.x - hand.x, dy = q.y - hand.y, d = Math.hypot(dx, dy); if (d < 58) { q.x += dx / (d || 1) * (58 - d) * .2; q.y += dy / (d || 1) * (58 - d) * .2; } } }
    for (let k = 0; k < 9; k++) { if (grab?.g === g) { const q = g.p[grab.i]; if (!q.pin) { q.x = mix(q.x, hand.x, .5); q.y = mix(q.y, hand.y, .5); } } for (let i = 1; i < g.p.length; i++) { const a = g.p[i - 1], b = g.p[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - g.gap) / d / ((a.pin ? 0 : 1) + (b.pin ? 0 : 1) || 1); if (!a.pin) { a.x += dx * f; a.y += dy * f; } if (!b.pin) { b.x -= dx * f; b.y -= dy * f; } } } } };
  const shed = (x, y, n, up = 0) => { for (let i = 0; i < n; i++) petals.push({ x: x + (Math.random() - .5) * 30, y: y + (Math.random() - .5) * 20, vx: (Math.random() - .5) * (60 + up), vy: -Math.random() * (30 + up), a: Math.random() * 6, s: 5 + Math.random() * 5, w: Math.random() * 6, c: [C.sun, C.red, C.pink, "#f7c150"][i % 4], floor: H - 4 - Math.random() * 22 }); if (petals.length > 160) petals.splice(0, petals.length - 160); };
  // A temple bell: a few pure tones that fade at their own speed. It sounds only after a press.
  const ring = (b, i) => { b.swing = 1; const last = b.g.p.at(-1); last.ox -= 14; try { sound ??= new AudioContext(); sound.resume(); const t = sound.currentTime, base = [784, 988, 659][i % 3]; for (const [m, v, d] of [[1, .10, 2.4], [2.01, .05, 1.6], [2.74, .035, 1.1], [5.4, .015, .5]]) { const o = sound.createOscillator(), g = sound.createGain(); o.frequency.value = base * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(sound.destination); o.start(t); o.stop(t + d); } } catch { /* no sound here */ } };

  const tiles = (ctx, w) => {
    const rows = 4, s = roof / rows * 1.28, step = roof / rows; ctx.fillStyle = "#8f3214"; ctx.fillRect(0, top, w, roof + 3);
    for (let r = rows - 1; r >= 0; r--) for (let i = -1; i * s < w + s; i++) { const x = i * s + (r % 2 ? s / 2 : 0), y = top + r * step; ctx.fillStyle = CLAY[(i * 5 + r * 3 + 99) % 3]; ctx.beginPath(); ctx.moveTo(x - s / 2 + 1, y - 4); ctx.lineTo(x + s / 2 - 1, y - 4); ctx.lineTo(x + s / 2 - 1, y + step * .72); ctx.arc(x, y + step * .72, s / 2 - 1, 0, Math.PI); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = "#9c3817"; const k = s * 1.5; for (let i = -1; i * k < w + k; i++) { ctx.beginPath(); ctx.roundRect(i * k + 1.5, top - s * .34, k - 3, s * .58, s * .29); ctx.fill(); }
  };
  const wood = (ctx, w, h) => {
    const y = top + roof + 6; for (const m of [0, 1]) { ctx.save(); if (m) { ctx.translate(w, 0); ctx.scale(-1, 1); } const p = post;
      ctx.fillStyle = "#156761"; ctx.beginPath(); ctx.moveTo(p, y + beam); ctx.quadraticCurveTo(p * 1.15, y + beam + p * 1.5, p * .78, y + beam + p * 2.1); ctx.lineTo(p * .78, y + beam); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(p * .78, y + beam); ctx.lineTo(p * 2.5, y + beam); ctx.quadraticCurveTo(p * 1.2, y + beam + p * .2, p * .78, y + beam + p * 1.8); ctx.fill();
      ctx.fillStyle = C.teal; ctx.fillRect(0, y, p * .78, h - y); ctx.fillStyle = C.sun; for (const q of [.2, .27, .9]) ctx.fillRect(0, y + (h - y) * q, p * .78, p * .1); ctx.fillStyle = CREAM; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(p * .39, y + (h - y) * (.42 + i * .1), p * .085, 0, 7); ctx.fill(); }
      ctx.fillStyle = "#156761"; ctx.fillRect(0, h - p * .42, p, p * .42); ctx.restore(); }
    ctx.fillStyle = "#8a2f12"; ctx.fillRect(0, y - 6, w, beam + 6); const n = Math.round(w / (beam * 2.2)), d = w / n; for (let i = 0; i < n; i++) { const x = (i + .5) * d, r = beam * .24; ctx.fillStyle = i % 2 ? C.sun : C.pink; ctx.beginPath(); ctx.moveTo(x, y + beam / 2 - r); ctx.lineTo(x + r, y + beam / 2); ctx.lineTo(x, y + beam / 2 + r); ctx.lineTo(x - r, y + beam / 2); ctx.fill(); }
  };
  const parrot = (ctx, b, t) => {
    const fly = b.go < 1, u = ease(b.go), x = mix(b.from, b.to, u) * W, y = top - 13 - (fly ? Math.sin(u * Math.PI) * (top - 44) : 0), k = W > 900 ? 1 : .8; let side = fly ? Math.sign(b.to - b.from) : b.side, nod = 0;
    if (!fly) { if (hand) side = b.side = hand.x > x ? 1 : -1; nod = Math.max(0, Math.sin(t * 1.3 + b.hop)) ** 12 * .35; } b.x = x; b.y = y - 22 * k;
    ctx.save(); ctx.translate(x, y); ctx.scale(side * k, k); if (fly) ctx.rotate(.5 - u * .7);
    ctx.fillStyle = "#17703c"; ctx.beginPath(); ctx.moveTo(-10, -10); ctx.quadraticCurveTo(-26, 6, -34, 26); ctx.quadraticCurveTo(-16, 18, -2, -4); ctx.fill();
    ctx.fillStyle = b.c; ctx.beginPath(); ctx.ellipse(-2, -18, 13, 21, .32, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(5, -38); ctx.rotate(nod); ctx.beginPath(); ctx.arc(0, 0, 12, 0, 7); ctx.fill(); ctx.fillStyle = C.pink; ctx.beginPath(); ctx.ellipse(-3, 10, 10, 2.6, .25, 0, 7); ctx.fill(); ctx.fillStyle = C.red; ctx.beginPath(); ctx.moveTo(8, -6); ctx.quadraticCurveTo(23, -5, 16, 9); ctx.quadraticCurveTo(13, 3, 8, 4); ctx.fill(); ctx.fillStyle = CREAM; ctx.beginPath(); ctx.arc(3, -3, 3.8, 0, 7); ctx.fill(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(4, -3, 2, 0, 7); ctx.fill(); ctx.restore();
    ctx.fillStyle = "#17703c"; ctx.beginPath(); if (fly) { const f = Math.sin(t * 26); ctx.moveTo(4, -26); ctx.quadraticCurveTo(-14, -30 - 44 * f, -34, -22 - 40 * f); ctx.quadraticCurveTo(-22, -10 - 10 * f, -6, -10); } else ctx.ellipse(-7, -17, 7, 16, .42, 0, 7); ctx.fill(); ctx.restore();
  };
  const bell = (ctx, b, t, dt) => {
    const g = b.g, q = g.p.at(-1), a = g.p.at(-2), r = size * .74; b.swing *= Math.exp(-dt * 1.5); b.x = q.x; b.y = q.y + r * 1.1; ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(Math.atan2(q.y - a.y, q.x - a.x) - Math.PI / 2 + Math.sin(t * 15) * b.swing * .28);
    ctx.fillStyle = "#9a6410"; ctx.beginPath(); ctx.arc(Math.sin(t * 15 + 1) * b.swing * r * .4, r * 2.02, r * .22, 0, 7); ctx.fill(); ctx.fillStyle = BRASS; ctx.beginPath(); ctx.moveTo(-r * .2, r * .3); ctx.bezierCurveTo(-r * .85, r * .5, -r * .6, r * 1.3, -r * 1.02, r * 1.86); ctx.quadraticCurveTo(0, r * 2.14, r * 1.02, r * 1.86); ctx.bezierCurveTo(r * .6, r * 1.3, r * .85, r * .5, r * .2, r * .3); ctx.fill();
    ctx.strokeStyle = SHINE; ctx.lineWidth = r * .14; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(-r * .34, r * .72); ctx.quadraticCurveTo(-r * .36, r * 1.2, -r * .52, r * 1.56); ctx.stroke(); ctx.restore();
    if (b.swing > .06) { ctx.strokeStyle = BRASS; ctx.lineWidth = 3; for (const n of [0, 1]) { const u = (t * 1.4 + n * .5) % 1; ctx.globalAlpha = (1 - u) * b.swing * .7; for (const m of [-1, 1]) { ctx.beginPath(); ctx.arc(b.x, b.y, r * (1.5 + u * 1.5), m < 0 ? Math.PI - .5 : -.5, m < 0 ? Math.PI + .5 : .5); ctx.stroke(); } } ctx.globalAlpha = 1; }
  };

  const s = stage(canvas, (ctx, w, h, t, dt) => {
    if (Math.abs(w - W) > 2 || Math.abs(h - H) > 2) build(w, h); if (dt) step(Math.min(dt, 1 / 40), clamp(speed() * .012 + Math.sin(t * .9) * .25, -4, 4));
    ctx.fillStyle = "#fbe3b1"; ctx.fillRect(0, top + 10, w, h); wood(ctx, w, h); tiles(ctx, w);
    for (const b of birds) { if (b.go < 1) b.go = Math.min(1, b.go + dt / 1.5); parrot(ctx, b, t); }
    for (const g of strings) g.p.forEach((q, i) => { const last = g.drop && !g.bell && i === g.p.length - 1; if (last) { const a = g.p[i - 1]; ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(Math.atan2(q.y - a.y, q.x - a.x) - Math.PI / 2); ctx.fillStyle = C.green; for (const r of [-.42, 0, .42]) { ctx.save(); ctx.rotate(r); ctx.beginPath(); ctx.moveTo(0, -8); ctx.quadraticCurveTo(g.size * .34, g.size * .6, 0, g.size * 1.35); ctx.quadraticCurveTo(-g.size * .34, g.size * .6, 0, -8); ctx.fill(); ctx.restore(); } ctx.restore(); } if (g.bell && i === g.p.length - 1) bell(ctx, bells.find(b => b.g === g), t, dt); const z = g.size; ctx.drawImage(flowers[g.drop ? (i % 2 ? 2 : 0) : (i % 4 === 3 ? 1 : 0)], q.x - z / 2, q.y - z / 2, z, z); });
    for (const p of petals) { if (p.y < p.floor) { p.vy = Math.min(p.vy + 260 * dt, 95); p.vx *= 1 - dt; p.x += (p.vx + Math.sin(t * 2.4 + p.w) * 34) * dt; p.y += p.vy * dt; p.a += dt * 2; } ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.beginPath(); ctx.ellipse(0, 0, p.s, p.s * .55, 0, 0, 7); ctx.fill(); ctx.restore(); }
  });

  const place = e => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const what = p => { const b = bells.findIndex(b => Math.hypot(b.x - p.x, b.y - p.y) < size * 1.3); if (b >= 0) return { bell: b }; const bird = birds.find(b => b.go === 1 && Math.hypot(b.x - p.x, b.y - p.y) < 46); if (bird) return { bird }; let best = null, d = size * .8; for (const g of strings) g.p.forEach((q, i) => { const n = Math.hypot(q.x - p.x, q.y - p.y); if (n < d) { d = n; best = { g, i }; } }); return best && { string: best }; };
  const flee = b => { b.from = b.to; b.to = clamp(b.from + (b.from > .5 ? -1 : 1) * (.22 + Math.random() * .25), .08, .92); const o = birds.find(x => x !== b); if (Math.abs(o.to - b.to) < .09) b.to = clamp(b.to + (b.to > .5 ? -.13 : .13), .08, .92); b.go = 0; };
  let brushed = 0;
  box.addEventListener("pointermove", e => { const p = place(e), fast = hand ? Math.hypot(p.x - hand.x, p.y - hand.y) : 0; hand = p; if (calm.matches) return; const w = what(p); canvas.style.cursor = grab ? "grabbing" : w ? w.string ? "grab" : "pointer" : ""; if (w?.string && fast > 7 && performance.now() - brushed > 90) { brushed = performance.now(); shed(p.x, p.y, 2); } if (w?.bird && e.pointerType === "mouse") flee(w.bird); });
  canvas.addEventListener("pointerdown", e => { const p = hand = place(e), w = what(p); if (w?.bell >= 0) { ring(bells[w.bell], w.bell); shed(p.x, p.y - size, 5); } else if (w?.bird) flee(w.bird); else if (w?.string) { grab = w.string; shed(p.x, p.y, 7, 60); canvas.setPointerCapture(e.pointerId); } else shed(p.x, p.y, 10, 130); });
  for (const n of ["pointerup", "pointercancel"]) canvas.addEventListener(n, e => { grab = null; if (e.pointerType !== "mouse") hand = null; }); box.addEventListener("pointerleave", () => { if (!grab) hand = null; });
  return s;
}
