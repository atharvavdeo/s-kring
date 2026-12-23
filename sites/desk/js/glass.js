// The living background. One small shader draws water ripples, polar rings, caustics and a glowing
// filament, each fading in and out on its own clock, so the picture never repeats. It also knows
// where the glass panels are, and bends the light at their edges, and where the words are: there
// every line fades out and only soft colour moves. No library, nothing to download.
//
// It rests when the tab is hidden, holds still for people who ask for less motion, lowers its own
// detail on slow devices, and leaves a plain CSS background when there is no graphics chip to draw it.
const PANELS = 10, DROPS = 6;

const SHADER = `precision highp float;
uniform vec2 R; uniform float T, L, S; uniform vec2 M; uniform vec4 Q; uniform vec3 D[${DROPS}]; uniform vec4 G[${PANELS}]; uniform float C[${PANELS}]; uniform float A[${PANELS}]; uniform int N;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
float mist(vec2 p) { return .56 * noise(p) + .3 * noise(p * 2.1 + 3.7) + .14 * noise(p * 4.3 + 9.1); }
vec3 scene(vec2 p, float soft, float lines) {
  float wide = R.x / R.y;
  // Three clocks that never line up, so no two minutes look the same.
  float a = .5 + .5 * sin(T * .071), b = .5 + .5 * sin(T * .053 + 1.2), c = .5 + .5 * sin(T * .043 + .6);
  vec2 q = p; float wave = 0.;
  for (int i = 0; i < ${DROPS}; i++) { float age = T - D[i].z; if (age < 0. || age > 5.) continue; vec2 v = p - D[i].xy; float d = length(v), f = sin(d * 46. - age * 9.) * exp(-13. * abs(d - age * .32)) * exp(-age * .9); q += v / (d + .001) * f * .03; wave += f; }
  q += .07 * (vec2(noise(p * 1.7 + T * .06), noise(p * 1.7 - T * .05 + 7.)) - .5);
  float m = mist(q * 1.25 + vec2(T * .021, -T * .016)), k = mist(q * 2.3 - vec2(T * .019, T * .012) + m);
  vec2 o = vec2(wide * (.7 + .16 * sin(T * .037)), .42 + .2 * cos(T * .049)) + .05 * (M - .5), v = q - o; float r = length(v), turn = atan(v.y, v.x);
  float ring = pow(max(.0001, .5 + .5 * cos(r * (34. + 14. * a) - T * .5 + .9 * sin(turn * 3. + T * .13) + 3. * m)), mix(18., 3., soft)) * smoothstep(.03, .22, r) * exp(-r * 1.15) * (.35 + .65 * b);
  float net = pow(max(.0001, 1. - abs(2. * k - 1.)), mix(16., 7., soft)) * (.25 + .75 * a);
  float line = .56 + .17 * sin(p.x * 1.5 + T * .15) + .07 * sin(p.x * 3.7 - T * .23) + .05 * m, gap = abs(q.y - line), wire = (.0022 + .004 * soft) / (gap + .0022 + .03 * soft) * (.45 + .55 * c), haze = exp(-gap * 9.) * (.3 + .7 * c);
  ring *= lines; net *= lines; wire *= lines; wave *= mix(.35, 1., lines); haze *= mix(.55, 1., lines);
  vec3 dark = mix(vec3(.026, .046, .034), vec3(.135, .225, .150), smoothstep(.12, .88, m)); dark += vec3(.150, .150, .030) * smoothstep(.42, .95, k); dark += vec3(.42, .62, .46) * ring * .34; dark += vec3(.50, .62, .34) * net * .13; dark += vec3(1., .88, .30) * (wire * .62 + haze * .075); dark += vec3(.8, .9, .6) * wave * .30;
  vec3 light = mix(vec3(.700, .805, .860), vec3(.945, .968, .972), smoothstep(.12, .88, m)); light = mix(light, vec3(.990, .870, .770), .60 * smoothstep(.46, .95, k)); light += vec3(1.) * ring * .13; light += vec3(1.) * net * .06; light = mix(light, vec3(.945, .440, .110), clamp(wire * .85 + haze * .10, 0., .85)); light += vec3(1.) * wave * .24;
  return mix(dark, light, L);
}
void main() {
  vec2 px = vec2(gl_FragCoord.x, R.y - gl_FragCoord.y) / S, size = R / S, bend = vec2(0.); float soft = 0., rim = 0., shade = 0., into = 0.;
  for (int i = 0; i < ${PANELS}; i++) {
    if (i >= N) break;
    vec2 halfway = G[i].zw * .5, at = px - G[i].xy - halfway; float corner = min(C[i], min(halfway.x, halfway.y)); vec2 e = abs(at) - halfway + corner; float d = length(max(e, 0.)) + min(max(e.x, e.y), 0.) - corner;
    if (d > 0.) { shade = max(shade, A[i] * exp(-d / 26.)); continue; }
    vec2 n = sign(at) * (max(e.x, e.y) > 0. ? normalize(max(e, 0.) + 1e-4) : (e.x > e.y ? vec2(1, 0) : vec2(0, 1)));
    // A thick rounded edge: light bends hard at the rim and passes straight through the middle.
    float edge = clamp(1. + d / 30., 0., 1.); edge = edge * edge * edge; into = smoothstep(0., -max(1., 2.4 / S), d) * A[i]; bend = -n * edge * 64. * into; soft = 1. - .55 * edge; shade = A[i];
    rim = into * (smoothstep(5., 0., abs(d + 2.5)) * .35 * (.25 + .75 * pow(abs(dot(n, vec2(-.55, -.83))), 2.)) + edge * .10);
  }
  vec2 half_ = Q.zw * .5, away = max(abs(px - Q.xy - half_) - half_, 0.); float lines = soft > 0. ? 0. : smoothstep(10., 170., length(away));
  vec3 c = scene((px + bend) / size.y, soft, lines);
  c = c * (1. - shade * (1. - into) * mix(.34, .085, L)) + rim * mix(.36, .55, L);
  gl_FragColor = vec4(c + (hash(px + fract(T)) - .5) / 170., 1.);
}`;

export class Living {
  constructor(canvas, { panels = "[data-glass]", words = "main > :not([hidden])", light = true, still = false } = {}) {
    Object.assign(this, { canvas, panels, words, light, still, drops: [], next: 0, mouse: [.5, .5], shown: light ? 1 : 0, clock: 40 + Math.random() * 400, last: 0, detail: .75, slow: 0, until: 0, frame: 0, settled: new WeakMap() });
    canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); cancelAnimationFrame(this.frame); });
    canvas.addEventListener("webglcontextrestored", () => this.start());
    // Something moved on the page: draw at once, even when the picture is held still.
    const wake = () => this.wake();
    addEventListener("resize", wake); addEventListener("scroll", wake, { passive: true, capture: true });
    document.addEventListener("visibilitychange", () => document.hidden ? cancelAnimationFrame(this.frame) : this.wake());
    document.addEventListener("visibilitychange", () => { if (!document.hidden) this.loop(); });
    this.ok = this.start();
  }
  start() {
    const gl = this.gl = this.canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: true }); if (!gl) return false;
    const part = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); return s; }, p = gl.createProgram();
    gl.attachShader(p, part(gl.VERTEX_SHADER, "attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }")); gl.attachShader(p, part(gl.FRAGMENT_SHADER, SHADER)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { this.gl = null; return false; }
    gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const place = gl.getAttribLocation(p, "p"); gl.enableVertexAttribArray(place); gl.vertexAttribPointer(place, 2, gl.FLOAT, false, 0, 0);
    this.at = Object.fromEntries(["R", "T", "L", "S", "M", "Q", "D", "G", "C", "A", "N"].map(n => [n, gl.getUniformLocation(p, n)]));
    this.draw(); requestAnimationFrame(() => document.documentElement.classList.add("living")); this.wake(); this.loop(); return true;
  }
  wake(ms = 700) { this.until = performance.now() + ms; if (this.still) this.loop(); }
  setLight(on) { this.light = on; this.wake(1200); }
  setStill(on) { this.still = on; this.wake(); this.loop(); }
  // A drop on the water, in page pixels. A bigger moment sends more than one.
  drop(x, y, again = 0) { if (this.still) return; this.drops[this.next++ % DROPS] = [x / innerHeight, y / innerHeight, this.clock]; if (again) setTimeout(() => this.drop(x, y, again - 1), 240); }
  point(x, y) { this.mouse = [x / innerWidth, y / innerHeight]; }
  // Too slow even at the lowest detail: hand over to the plain background for good.
  stop() { cancelAnimationFrame(this.frame); this.gl = null; document.documentElement.classList.remove("living"); }
  // Another look is on: draw nothing until this one is back.
  rest(on) { this.resting = on; document.documentElement.classList.toggle("living", !on && !!this.gl); this.wake(); this.loop(); }
  loop() {
    cancelAnimationFrame(this.frame); if (!this.gl || this.resting || document.hidden) return; this.last = performance.now();
    const tick = now => {
      const busy = now < this.until; if (this.still && !busy) return void (this.last = 0);
      this.frame = requestAnimationFrame(tick);
      // 30 pictures a second is enough for slow water. Full speed only while the page moves.
      const gone = now - this.last; if (!busy && gone < 31) return;
      const step = Math.min(gone, 60) / 1000; this.last = now; if (!this.still) this.clock += step;
      this.shown += ((this.light ? 1 : 0) - this.shown) * (this.still ? 1 : Math.min(1, step * 5));
      if (gone > 90 && step) { this.slow += gone > 400 ? 6 : 1; if (this.slow > 12) { this.slow = 0; if (this.detail <= .35) return this.stop(); this.detail -= .2; } } else this.slow = Math.max(0, this.slow - .2);
      this.draw();
    };
    this.frame = requestAnimationFrame(tick);
  }
  draw() {
    const { gl, at, canvas } = this, scale = Math.min(devicePixelRatio || 1, 1.6) * this.detail, w = Math.round(innerWidth * scale), h = Math.round(innerHeight * scale);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    const boxes = new Float32Array(PANELS * 4), round = new Float32Array(PANELS), amount = new Float32Array(PANELS); let n = 0;
    for (const e of document.querySelectorAll(this.panels)) {
      if (n === PANELS) break; const b = e.getBoundingClientRect(); if (!b.width || b.bottom < 0 || b.top > innerHeight || b.right < 0 || b.left > innerWidth) continue;
      // While a panel flies in, its glass waits, so the bent edge never trails behind the panel.
      const flying = e.getAnimations().some(a => a.animationName || a.transitionProperty === "transform" && e.matches(".assistant")), last = this.settled.get(e) || 0; amount[n] = flying ? 0 : this.still ? 1 : Math.min(1, last + .06); this.settled.set(e, amount[n]);
      boxes.set([b.left, b.top, b.width, b.height], n * 4); round[n++] = Number(e.dataset.glass) || 28;
    }
    const text = [...document.querySelectorAll(this.words)].map(e => e.getBoundingClientRect()).filter(b => b.width), x = Math.min(...text.map(b => b.left)), y = Math.min(...text.map(b => b.top)); if (text.length) gl.uniform4f(at.Q, x, y, Math.max(...text.map(b => b.right)) - x, Math.max(...text.map(b => b.bottom)) - y); else gl.uniform4f(at.Q, 0, 0, 0, 0);
    const drops = new Float32Array(DROPS * 3).fill(-99); this.drops.forEach((d, i) => drops.set(d, i * 3));
    gl.uniform2f(at.R, w, h); gl.uniform1f(at.S, scale); gl.uniform1f(at.T, this.clock); gl.uniform1f(at.L, this.shown); gl.uniform2f(at.M, ...this.mouse);
    gl.uniform3fv(at.D, drops); gl.uniform4fv(at.G, boxes); gl.uniform1fv(at.C, round); gl.uniform1fv(at.A, amount); gl.uniform1i(at.N, n); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
