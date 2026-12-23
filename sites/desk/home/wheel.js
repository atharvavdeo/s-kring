// The umbrella from above: one panel for each language the assistant can write. Drag it, or press a voice.
import { C, CREAM, INK, calm, clamp, letter, stage } from "./art.js";
import { TONGUES } from "./wheel-names.js";
const N = TONGUES.length, STEP = Math.PI * 2 / N, HUES = [C.pink, C.sun, C.teal, C.blue, C.red];

export function wheel(canvas, own, english, { level, scrolled }) {
  let turn = 0, spin = 0, goal = null, held = null, px = 0, pt = 0, now = -1, R = 0, cy = 0, sound = new Float32Array(N), press = 0;
  const top = () => ((Math.round(-turn / STEP) % N) + N) % N, name = () => { const i = top(); if (i === now) return; now = i; own.textContent = TONGUES[i][1]; english.textContent = TONGUES[i][2]; own.classList.remove("in"); void own.offsetWidth; own.classList.add("in"); };
  const s = stage(canvas, (ctx, w, h, t, dt) => {
    R = clamp(w * .47, 300, 640); cy = R + 26; ctx.translate(w / 2, cy);
    if (held === null) { if (goal !== null) { turn += (goal - turn) * Math.min(1, dt * 5); if (Math.abs(goal - turn) < .002) goal = null; } else { spin += (-.05 - spin) * Math.min(1, dt * 1.2); turn += (spin + scrolled()) * dt; } }
    name(); const loud = level(); press += (loud.on - press) * Math.min(1, dt * 6);
    for (let i = 0; i < N; i++) {
      const a = i * STEP + turn - Math.PI / 2, off = Math.abs(((i * STEP + turn + Math.PI * 41) % (Math.PI * 2)) - Math.PI) / STEP; sound[i] += ((loud.on ? loud.at(off) : 0) - sound[i]) * Math.min(1, dt * 16);
      const r = R * (.93 + .085 * sound[i]) - (press * R * .02), x1 = Math.cos(a - STEP / 2), y1 = Math.sin(a - STEP / 2), x2 = Math.cos(a + STEP / 2), y2 = Math.sin(a + STEP / 2), q = r * Math.cos(STEP / 2) * .955;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r * x1, r * y1); ctx.quadraticCurveTo(q * Math.cos(a), q * Math.sin(a), r * x2, r * y2); ctx.closePath(); ctx.fillStyle = HUES[i % 5]; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = "round"; ctx.stroke();
      ctx.save(); ctx.rotate(a + Math.PI / 2); ctx.translate(0, -r * .82); const big = off < .5 ? 1.22 : 1; ctx.fillStyle = CREAM; letter(ctx, TONGUES[i][0], R * .098 * big); ctx.restore();
    }
    for (const [r, c] of [[.60, "#ffffff14"], [.34, "#ffffff14"]]) { ctx.beginPath(); ctx.arc(0, 0, R * r, 0, 7); ctx.fillStyle = c; ctx.fill(); }
    ctx.beginPath(); ctx.arc(0, 0, R * .055, 0, 7); ctx.fillStyle = CREAM; ctx.fill();
  });
  const angle = e => { const r = canvas.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - cy, e.clientX - r.left - r.width / 2); };
  canvas.addEventListener("pointerdown", e => { held = e.pointerId; px = angle(e); pt = performance.now(); goal = null; spin = 0; canvas.setPointerCapture(held); });
  canvas.addEventListener("pointermove", e => { if (held === null) return; let d = angle(e) - px; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; const n = performance.now(); turn += d; spin = clamp(d / Math.max(.008, (n - pt) / 1000), -5, 5); px = angle(e); pt = n; if (calm.matches) s.repaint(); });
  for (const n of ["pointerup", "pointercancel"]) canvas.addEventListener(n, () => { held = null; });
  return { to(en) { const i = TONGUES.findIndex(x => x[2] === en), want = -i * STEP, near = want + Math.round((turn - want) / (Math.PI * 2)) * Math.PI * 2; goal = near; if (calm.matches) { turn = near; goal = null; s.repaint(); } }, hold(on) { if (!on) goal = null; } };
}

// The five recorded voices. The sound itself moves the panels.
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
