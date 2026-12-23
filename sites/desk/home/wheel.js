// A peacock with one feather for each language the assistant can write. Turn its tail, or press a voice and it speaks.
import { C, CREAM, INK, calm, clamp, letter, stage } from "./art.js";
import { TONGUES } from "./wheel-names.js";
const N = TONGUES.length, STEP = Math.PI * 2 / N, HUES = [C.pink, C.sun, C.teal, C.blue, C.red];

export function wheel(canvas, own, english, { level, scrolled }) {
  let turn = 0, spin = 0, goal = null, held = null, px = 0, pt = 0, now = -1, R = 0, cy = 0, sound = new Float32Array(N), press = 0, gaze = .5, look = .5;
  const top = () => ((Math.round(-turn / STEP) % N) + N) % N, name = () => { const i = top(); if (i === now) return; now = i; own.textContent = TONGUES[i][1]; english.textContent = TONGUES[i][2]; own.classList.remove("in"); void own.offsetWidth; own.classList.add("in"); };
  const s = stage(canvas, (ctx, w, h, t, dt) => {
    R = clamp(w * .47, 300, 640); cy = R + 26; ctx.translate(w / 2, cy);
    if (held === null) { if (goal !== null) { turn += (goal - turn) * Math.min(1, dt * 5); if (Math.abs(goal - turn) < .002) goal = null; } else { spin += (-.05 - spin) * Math.min(1, dt * 1.2); turn += (spin + scrolled()) * dt; } }
    name(); const loud = level(); press += (loud.on - press) * Math.min(1, dt * 6);
    const base = Math.min(cy, h) - cy, plume = (a, r, wide, hue, inner) => { ctx.save(); ctx.rotate(a + Math.PI / 2); ctx.fillStyle = hue; ctx.beginPath(); ctx.moveTo(0, -r * .40); ctx.bezierCurveTo(-wide * .5, -r * .60, -wide * 1.08, -r * .76, -wide, -r * .87); ctx.bezierCurveTo(-wide * .93, -r * .965, -wide * .5, -r, 0, -r); ctx.bezierCurveTo(wide * .5, -r, wide * .93, -r * .965, wide, -r * .87); ctx.bezierCurveTo(wide * 1.08, -r * .76, wide * .5, -r * .60, 0, -r * .40); ctx.fill(); inner(); ctx.restore(); };
    ctx.beginPath(); ctx.arc(0, 0, R * .74, 0, 7); ctx.fillStyle = "#14655f"; ctx.fill();
    for (let i = 0; i < N; i++) {
      const a = i * STEP + turn - Math.PI / 2, off = Math.abs(((i * STEP + turn + Math.PI * 41) % (Math.PI * 2)) - Math.PI) / STEP; sound[i] += ((loud.on ? loud.at(off) : 0) - sound[i]) * Math.min(1, dt * 16);
      const r = R * (.93 + .085 * sound[i]) - (press * R * .02), big = off < .5 ? 1.16 : 1;
      plume(a, r, R * .1, HUES[i % 5], () => { ctx.fillStyle = "#ffffff30"; ctx.beginPath(); ctx.ellipse(0, -r * .845, R * .078, R * .098, 0, 0, 7); ctx.fill(); ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(0, -r * .84, R * .064 * big, R * .072 * big, 0, 0, 7); ctx.fill(); ctx.translate(0, -r * .84); ctx.fillStyle = CREAM; letter(ctx, TONGUES[i][0], R * .078 * big); });
    }
    // two rows of short feathers, with an eye in each
    for (const [r, n, w2, c, eye] of [[.66, N, .058, "#1f8a4c", C.sun], [.47, 17, .056, "#2aa198", C.pink]]) for (let i = 0; i < n; i++) { const a = (i + .5) * Math.PI * 2 / n + turn * (r > .6 ? 1 : .7) - Math.PI / 2, k = R * r * (1 + (loud.on ? loud.at(i % 5) * .05 : 0)); plume(a, k, R * w2, c, () => { ctx.fillStyle = eye; ctx.beginPath(); ctx.arc(0, -k * .87, R * .026, 0, 7); ctx.fill(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0, -k * .87, R * .013, 0, 7); ctx.fill(); }); }
    // the bird itself. It looks at the hand, and its beak follows the voice
    look += (clamp(gaze, -1, 1) - look) * Math.min(1, dt * 5); const u = R / 640 * .78, say = loud.on ? loud.at(1) : 0; ctx.translate(0, base); ctx.scale(u, u); const hx = look * 26, hy = -262 - Math.sin(t * 1.6) * 3 - say * 8, side = look < -.05 ? -1 : 1;
    ctx.fillStyle = "#2a50ad"; ctx.beginPath(); ctx.moveTo(-112, 40); ctx.bezierCurveTo(-124, -70, -62, -112, -36 + hx * .5, -178); ctx.bezierCurveTo(-26 + hx * .8, -210, -28 + hx, hy + 20, -30 + hx, hy); ctx.lineTo(30 + hx, hy); ctx.bezierCurveTo(28 + hx, hy + 20, 26 + hx * .8, -210, 36 + hx * .5, -178); ctx.bezierCurveTo(62, -112, 124, -70, 112, 40); ctx.fill();
    ctx.strokeStyle = "#7f9be0"; ctx.lineWidth = 5; ctx.lineCap = "round"; for (let y = 0; y < 3; y++) for (let x = -y - 1; x <= y + 1; x++) { ctx.beginPath(); ctx.arc(x * 32, -108 + y * 36, 11, .3, Math.PI - .3); ctx.stroke(); }
    for (let i = -2; i <= 2; i++) { const a = i * .3 + look * .12 + Math.sin(t * 2 + i) * .03, x = hx + Math.sin(a) * 82, y = hy - Math.cos(a) * 82; ctx.strokeStyle = "#7f9be0"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(hx + Math.sin(a) * 26, hy - Math.cos(a) * 26); ctx.lineTo(x, y); ctx.stroke(); ctx.fillStyle = HUES[i + 2]; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill(); }
    ctx.fillStyle = "#2a50ad"; ctx.beginPath(); ctx.arc(hx, hy, 35, 0, 7); ctx.fill(); ctx.save(); ctx.translate(hx, hy); ctx.scale(side, 1); ctx.fillStyle = C.sun; const open = say * 13; ctx.beginPath(); ctx.moveTo(25, -11); ctx.lineTo(72, 2 - open * .4); ctx.lineTo(27, 5); ctx.fill(); ctx.fillStyle = "#d9850a"; ctx.beginPath(); ctx.moveTo(27, 4); ctx.lineTo(62, 5 + open); ctx.lineTo(23, 15); ctx.fill(); ctx.fillStyle = CREAM; ctx.beginPath(); ctx.ellipse(9, -6, 14, 11, 0, 0, 7); ctx.fill(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(12, -6, Math.sin(t * .8) > .985 ? 1.5 : 7, 0, 7); ctx.fill(); ctx.restore();
  });
  canvas.addEventListener("pointermove", e => { const r = canvas.getBoundingClientRect(); gaze = (e.clientX - r.left - r.width / 2) / (r.width * .3); });
  const angle = e => { const r = canvas.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - cy, e.clientX - r.left - r.width / 2); };
  canvas.addEventListener("pointerdown", e => { held = e.pointerId; px = angle(e); pt = performance.now(); goal = null; spin = 0; canvas.setPointerCapture(held); });
  canvas.addEventListener("pointermove", e => { if (held === null) return; let d = angle(e) - px; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; const n = performance.now(); turn += d; spin = clamp(d / Math.max(.008, (n - pt) / 1000), -5, 5); px = angle(e); pt = n; if (calm.matches) s.repaint(); });
  for (const n of ["pointerup", "pointercancel"]) canvas.addEventListener(n, () => { held = null; });
  return { to(en) { const i = TONGUES.findIndex(x => x[2] === en), want = -i * STEP, near = want + Math.round((turn - want) / (Math.PI * 2)) * Math.PI * 2; goal = near; if (calm.matches) { turn = near; goal = null; s.repaint(); } }, hold(on) { if (!on) goal = null; } };
}

// The five recorded voices. The sound itself moves the feathers.
export function voices(buttons, spinTo) {
  let audio = null, meter = null, data = null, playing = null, ctx = null;
  const stop = () => { audio?.pause(); audio = null; if (playing) { playing.setAttribute("aria-pressed", "false"); playing = null; } };
  for (const b of buttons) b.addEventListener("click", async () => {
    const same = playing === b; stop(); if (same) return; playing = b; b.setAttribute("aria-pressed", "true"); spinTo(b.dataset.tongue);
    const a = audio = new Audio(`home/voice/${b.value}.mp3`); a.onended = () => { if (audio === a) stop(); };
    try { ctx ??= new AudioContext(); await ctx.resume(); meter = ctx.createAnalyser(); meter.fftSize = 128; meter.smoothingTimeConstant = .7; ctx.createMediaElementSource(a).connect(meter); meter.connect(ctx.destination); data = new Uint8Array(meter.frequencyBinCount); } catch { meter = null; }
    a.play().catch(() => { if (audio === a) stop(); });
  });
  return { stop, get playing() { return playing; }, level() { if (!playing || !meter) return { on: 0, at: () => 0 }; meter.getByteFrequencyData(data); return { on: 1, at: off => data[Math.min(30, 1 + Math.round(off * 3))] / 255 }; } };
}
