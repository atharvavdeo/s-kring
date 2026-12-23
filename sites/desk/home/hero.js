// The opening. Rain falls, the umbrella opens, and an auto, a heart and a temple find room under it. Drag the umbrella to spin it.
import { C, CREAM, INK, auto, back, calm, clamp, ease, heart, mix, shaft, stage, temple, tip, umbrella } from "./art.js";
const RX = 356, RY = 262, GLOBE = 548, DOWN = 698; // the banner's own measures
const LAND = [[-1.9, .95, .30, 5], [-.75, .72, .36, 4], [.5, .98, .27, 6], [1.55, .74, .38, 5], [2.75, .9, .33, 4]];

export function hero(canvas, box) {
  const acts = box.querySelector(".acts"); let top = 74, turn = .02, spin = 0, held = null, tilt = 0, lean = 0, wind = 0, blow = 0, sx = 0, sy = 0, k = 1, wide = true, drops = [], bits = [], begun = calm.matches ? 9 : 0;
  const place = (w, h) => {
    wide = w >= 900; k = wide ? Math.min(w * .248 / RX, h * .40 / RY) : Math.min(w * .40 / RX, h * .44 / RY, Math.max(.26, (h * .87 - acts.offsetTop - acts.offsetHeight - 16) / 461));
    sx = wide ? w * .73 : w / 2; sy = h - 165 * k - (wide ? h * .165 : h * .13);
    top = wide ? 74 : acts.offsetTop + acts.offsetHeight + 6;
    const n = Math.round(clamp(w / 26, 20, 58)); while (drops.length < n) drops.push(fresh(w, h, true)); drops.length = n;
  };
  const fresh = (w, h, any) => { const z = Math.random(); return { x: Math.random() * (w + 260) - 130, y: any ? Math.random() * h : -30 - Math.random() * 160, z, s: mix(4.5, 9.5, z), v: mix(250, 430, z) }; };
  const tear = (ctx, x, y, s, a, c) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(0, -s * 1.7); ctx.bezierCurveTo(s * .55, -s * .8, s * .85, -s * .4, s * .85, .1 * s); ctx.arc(0, .1 * s, s * .85, 0, Math.PI); ctx.bezierCurveTo(-s * .85, -s * .4, -s * .55, -s * .8, 0, -s * 1.7); ctx.fillStyle = c; ctx.fill(); ctx.restore(); };
  const splash = (x, y, side, hue) => { for (let i = 0; i < 3; i++) bits.push({ x, y, vx: side * (30 + Math.random() * 90), vy: -60 - Math.random() * 110, r: 1.6 + Math.random() * 2, t: 0, c: hue }); if (bits.length > 90) bits.splice(0, 3); };

  function globe(ctx, t) {
    ctx.save(); ctx.beginPath(); ctx.arc(0, DOWN, GLOBE, 0, 7); ctx.fillStyle = C.teal; ctx.fill(); ctx.clip();
    const day = t * .05; ctx.strokeStyle = "#5fb3a6"; ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) { const x = GLOBE * Math.sin(((day + i * Math.PI / 6) % Math.PI) - Math.PI / 2); ctx.beginPath(); ctx.ellipse(0, DOWN, Math.abs(x), GLOBE, 0, x < 0 ? Math.PI / 2 : -Math.PI / 2, x < 0 ? Math.PI * 1.5 : Math.PI / 2); ctx.stroke(); }
    for (const y of [.42, .74]) { const r = GLOBE * Math.cos(Math.asin(y)); ctx.beginPath(); ctx.ellipse(0, DOWN - GLOBE * y, r, r * .10, 0, 0, Math.PI); ctx.stroke(); }
    ctx.fillStyle = C.sun; // land shapes, made up, so no border is claimed
    for (const [lon0, lat0, size, k2] of LAND) {
      const at = ((lon0 + day + Math.PI) % (Math.PI * 2)) - Math.PI; if (Math.abs(at) > Math.PI / 2 + size * 1.6) continue; ctx.beginPath();
      for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, r = size * (1 + .22 * Math.sin(a * k2 + lon0 * 3) + .1 * Math.sin(a * 2 + lat0 * 9)), lat = clamp(lat0 + r * .55 * Math.sin(a), -1.4, 1.4), lon = clamp(at + r * 1.25 * Math.cos(a), -Math.PI / 2, Math.PI / 2); ctx[i ? "lineTo" : "moveTo"](GLOBE * Math.cos(lat) * Math.sin(lon), DOWN - GLOBE * Math.sin(lat)); }
      ctx.fill();
    }
    ctx.restore();
  }
  const on = (ctx, dx, lift, scale, fn) => { const a = Math.asin(dx / GLOBE); ctx.save(); ctx.translate(dx, DOWN - GLOBE * Math.cos(a) + lift); ctx.rotate(a); ctx.scale(scale, scale); fn(); ctx.restore(); };

  const s = stage(canvas, (ctx, w, h, t, dt) => {
    place(w, h); begun = calm.matches ? 9 : begun + dt; const b = begun;
    const u = b > 9 ? 1 : b < .75 ? 0 : 1 - Math.exp(-(b - .75) * 5.2) * Math.cos((b - .75) * 9), full = clamp(u);
    if (held === null) { spin += (.10 - spin) * Math.min(1, dt * 1.1); turn += spin * dt; }
    blow += (wind - blow) * Math.min(1, dt * 2); lean += (tilt - lean) * Math.min(1, dt * 4);
    const rx = mix(26, RX, u), ry = mix(400, RY, u), rise = ease(b / 1.1), hem = sy + (1 - rise) * h * .34, foot = 176;
    // ---- rain, kept clear of the words and the menu
    const cos = Math.cos(lean), sin = Math.sin(lean), clear = wide ? w * .47 : 0;
    for (const d of drops) {
      d.y += d.v * dt; d.x += blow * d.v * dt; const gone = () => Object.assign(d, fresh(w, h));
      const lx = (d.x - sx) / k, ly = (d.y - hem) / k, ux = lx * cos + ly * sin, uy = -lx * sin + ly * cos;
      if (u > .5 && uy < 8 && (ux / (rx + 6)) ** 2 + (uy / (ry + 6)) ** 2 < 1) { if (dt) splash(d.x, d.y, ux < 0 ? -1 : 1, C.rain); gone(); continue; }
      if (lx ** 2 + (ly - DOWN) ** 2 < (GLOBE - 6) ** 2) { if (dt) splash(d.x, d.y, Math.random() < .5 ? -1 : 1, "#bfe0dc"); gone(); continue; }
      if (d.y > h + 30) { gone(); continue; }
      const seen = clamp((d.y - top) / 40) * (wide ? clamp((d.x - clear) / (w * .07)) : 1); if (seen > .02) { ctx.globalAlpha = seen; tear(ctx, d.x, d.y, d.s, -Math.atan(blow), C.rain); }
    }
    ctx.globalAlpha = 1;
    // ---- the world
    ctx.save(); ctx.translate(sx, hem); ctx.scale(k, k); globe(ctx, t);
    const pop = d => calm.matches ? 1 : back((b - d) / .7), beat = Math.max(0, Math.sin(t * 5.2)) ** 8 + .6 * Math.max(0, Math.sin(t * 5.2 - .9)) ** 8;
    if (b > 1) { const go = ease((b - 1) / 1.8); on(ctx, mix(-470, -205, go), 3, 1, () => auto(ctx, go * 14 + t * 2.4, Math.sin(t * 9) * .9)); }
    if (b > 1.35) on(ctx, 90, 6, Math.max(0, pop(1.35)), () => heart(ctx, beat));
    if (b > 1.55) on(ctx, 226, 6, Math.max(0, pop(1.55)) * .96, () => temple(ctx, t));
    // ---- the umbrella leans around the hand that holds it
    ctx.translate(0, foot); ctx.rotate(lean); ctx.translate(0, -foot - Math.sin(t * 1.1) * 3);
    shaft(ctx, { ry, foot }); umbrella(ctx, { rx, ry, turn, letters: clamp((full - .8) * 5) * (b > 9 ? 1 : ease((b - 1.1) / .6)) }); tip(ctx, ry); ctx.restore();
    // ---- drops that bounced
    for (const p of bits) { p.t += dt; p.vy += 520 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const a = 1 - p.t / .6; if (a <= 0) continue; ctx.globalAlpha = a * (wide ? clamp((p.x - clear) / (w * .05)) : 1); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * k + .6, 0, 7); ctx.fill(); }
    bits = bits.filter(p => p.t < .6); ctx.globalAlpha = 1;
  });

  const over = e => { const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left - sx) / k, y = (e.clientY - r.top - sy) / k; return y < 20 && y > -RY - 30 && (x / (RX + 20)) ** 2 + (y / (RY + 20)) ** 2 < 1.1; };
  let px = 0, pt = 0;
  box.addEventListener("pointermove", e => {
    if (e.pointerType === "mouse") { const r = canvas.getBoundingClientRect(), m = (e.clientX - r.left - sx) / r.width; tilt = clamp(m * .22, -.09, .09); wind = clamp(m * .5, -.22, .22); }
    if (held !== null) { const dx = (e.clientX - px) / (RX * k), now = performance.now(); turn += dx; spin = clamp(mix(spin, dx / Math.max(.008, (now - pt) / 1000), .5), -9, 9); px = e.clientX; pt = now; if (calm.matches) s.repaint(); }
    else canvas.style.cursor = over(e) ? "grab" : "";
  });
  canvas.addEventListener("pointerdown", e => { if (!over(e)) return; held = e.pointerId; px = e.clientX; pt = performance.now(); spin = 0; canvas.setPointerCapture(held); canvas.style.cursor = "grabbing"; });
  for (const n of ["pointerup", "pointercancel"]) canvas.addEventListener(n, () => { held = null; canvas.style.cursor = ""; });
  box.addEventListener("pointerleave", () => { tilt = wind = 0; });
  return s;
}
