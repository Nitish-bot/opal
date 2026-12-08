// The Prism. Questions come in one after another as pulses of Ink, unresolved.
// Each passes through a slab of dichroic glass onto one of several Routes, the
// lines it could take, which light up in their colour only while it passes,
// and leaves through a second slab as one colour: its Answer. The stream never
// stops, and no two questions in a row take the same Route.
//
// It plays by its own clock, never by scroll, and its canvas scrolls with the
// page, so a fast scroll can't make it lag or jitter.

// A new question every INTERVAL seconds, each taking TRAVEL seconds to cross,
// a little longer on the outer Routes.
const INTERVAL = 0.6;
const TRAVEL = 2.4;
const ROUTES = [1, 3, 0, 2, 4, 1, 4, 2, 0, 3];
// Up to this many questions in flight at once.
const PULSES = 6;
// How long, in seconds, the Prism takes to draw itself in.
const INTRO = 1.4;
// The Still: a moment with several questions on different Routes.
const STILL = 21.7;
// Where the slabs stand, as a share of the canvas's width either side of its
// centre.
const EDGE = 0.27;
// How a question moves: (time, place, speed) keys joined by cubic Hermite
// curves, so it eases a little as it crosses each slab, as light slows in
// glass, and picks up speed between. Place 0 to 1 spans the canvas.
const KEYS = [
  [0, -0.06, 1.5],
  [0.22, 0.5 - EDGE, 0.8],
  [0.68, 0.5 + EDGE, 0.8],
  [1, 1.24, 1.9],
];

// Where a question is, and how fast it moves, at time t from 0 to 1.
function journey(t: number) {
  let i = 0;
  while (i < KEYS.length - 2 && t > KEYS[i + 1][0]) i++;
  const [t0, p0, v0] = KEYS[i];
  const [t1, p1, v1] = KEYS[i + 1];
  const h = t1 - t0;
  const s = (t - t0) / h;
  const s2 = s * s;
  const s3 = s2 * s;
  const place = (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * h * v0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * h * v1;
  const speed = ((6 * s2 - 6 * s) * p0 + (3 * s2 - 4 * s + 1) * h * v0 + (6 * s - 6 * s2) * p1 + (3 * s2 - 2 * s) * h * v1) / h;
  return [place, speed];
}

const vertex = /* glsl */ `#version 300 es
  void main() {
    // One triangle that covers the canvas.
    vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
    gl_Position = vec4(p, 0.0, 1.0);
  }
`;

const fragment = /* glsl */ `#version 300 es
  precision highp float;

  uniform vec2 uSize;
  uniform vec3 uLight[5];
  uniform float uTime;
  uniform float uGlint;
  // How far the Prism has drawn itself in, from 0 to 1.
  uniform float uIntro;
  // Per question: how far its head has come across the canvas (0 to 1), its
  // Route, how strongly it shows, and how fast it moves.
  uniform vec4 uPulse[${PULSES}];
  out vec4 outColour;

  const vec3 INK = vec3(0.047, 0.047, 0.063);
  // A slab's face, and its thickness, seen on its right.
  const vec2 FACE = vec2(0.0065, 0.31);
  const float DEPTH = 0.0045;
  const float BEAD = 0.0062;

  float px;
  // How far up and down the slabs have risen as the Prism draws in.
  float rise;
  // Where the slabs stand.
  float xSplit;
  float xMerge;
  float spread;

  // The Light gradient, from cyan at 0 to peach at 1.
  vec3 light(float t) {
    t = clamp(t, 0.0, 1.0) * 4.0;
    int i = int(min(floor(t), 3.0));
    return mix(uLight[i], uLight[i + 1], smoothstep(0.0, 1.0, t - float(i)));
  }

  // Light's colours deepened, so they hold their own on white.
  vec3 deep(vec3 c) {
    return pow(c, vec3(2.4));
  }

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0)), u.x), u.y);
  }

  float fbm(vec2 p) {
    return 0.65 * noise(p) + 0.35 * noise(p * 2.03 + 7.1);
  }

  float gauss(float d, float w) {
    return exp(-d * d / (w * w));
  }

  // A line of the given half-width, antialiased over one pixel.
  float line(float d, float w) {
    return 1.0 - smoothstep(w - px, w + px, d);
  }

  float smoother(float t) {
    t = clamp(t, 0.0, 1.0);
    return t * t * t * (t * (6.0 * t - 15.0) + 10.0);
  }

  float roundBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  // How far a Route has bent out from the axis: none at either slab, all of
  // its offset between them.
  float bend(float x) {
    float u = (x - xSplit) / (xMerge - xSplit);
    return smoother(u / 0.34) * smoother((1.0 - u) / 0.34);
  }

  float offset(int k) {
    return (float(k) - 2.0) * spread;
  }

  // How far p is from Route k, measured across the line.
  float routeDistance(vec2 p, int k) {
    float o = offset(k);
    float f = o * bend(p.x);
    float slope = o * (bend(p.x + 0.002) - bend(p.x - 0.002)) / 0.004;
    return abs(p.y - f) / sqrt(1.0 + slope * slope);
  }

  // A pulse: a bright, rounded head and a tail that fades behind it, drawn
  // out when it moves fast and gathered in as it slows.
  float comet(float behind, float speed) {
    float len = max(0.04 * speed, 0.02);
    return behind > 0.0 ? exp(-behind / len) * (1.0 - smoothstep(2.0 * len, 3.4 * len, behind)) : gauss(behind, 0.004);
  }

  // What a question leaves on its line: a glow that fades behind it.
  float wake(float behind) {
    return behind > 0.0 ? exp(-behind / 0.14) * (1.0 - smoothstep(0.25, 0.45, behind)) : 0.0;
  }

  // A slab of dichroic glass. Its face is clear glass under a thin film whose
  // thickness drifts unevenly, so its colours pool and shift, turning with
  // the angle it is seen from, here the pointer. Its side shows the film
  // edge-on, at its most saturated, so the slab always reads on white,
  // whatever colour its face has turned. A question crossing it glows softly
  // where it passes.
  vec3 slab(vec3 colour, vec2 q, float flash, vec3 tint, float seed) {
    float along = q.y / FACE.y;
    float fade = 1.0 - smoothstep(0.5, 1.0, abs(along));
    float thickness = fbm(vec2(along * 1.7 + seed, uTime * 0.05 + seed)) + 0.2 * along + 0.35 * uGlint;
    float wave = cos(6.2832 * thickness);
    vec3 reflected = deep(light(0.5 + 0.5 * wave));
    vec3 passed = deep(light(0.5 - 0.5 * wave));
    float film = smoothstep(0.25, 0.75, fbm(vec2(along * 1.2 - seed, uTime * 0.04 + 3.0)));

    // The passed colour, cast faintly beside it.
    float beside = q.x - FACE.x - DEPTH;
    float spill = exp(-beside / 0.016) * smoothstep(0.0, 0.004, beside) * fade * fade * rise;
    colour = mix(colour, passed, spill * 0.08);

    float whole = roundBox(q - vec2(0.5 * DEPTH, 0.0), vec2(FACE.x + 0.5 * DEPTH, FACE.y * rise), 0.0015);
    float inside = 1.0 - smoothstep(-px, px, whole);
    float isSide = smoothstep(FACE.x - px, FACE.x + px, q.x);

    // The face: glass, faintly cool, under the film.
    vec3 face = mix(vec3(0.935, 0.95, 0.975), reflected, 0.2 + 0.4 * film);
    // The side: the film edge-on.
    vec3 side = mix(vec3(1.0), passed, 0.7 + 0.3 * film);
    colour = mix(colour, mix(face, side, isSide), inside);

    // Glass edges: a faint line where light bends round them, and a line of
    // white where the face catches the light.
    colour = mix(colour, INK, (1.0 - smoothstep(0.0, 1.2 * px, abs(whole))) * 0.14);
    colour = mix(colour, INK, line(abs(q.x - FACE.x), 0.5 * px) * inside * 0.08);
    colour = mix(colour, vec3(1.0), line(abs(q.x + FACE.x - 2.0 * px), 0.6 * px) * inside * 0.9);
    // A glint that drifts slowly along the face.
    colour = mix(colour, vec3(1.0), gauss(along - 1.2 * sin(uTime * 0.17 + seed), 0.1) * inside * (1.0 - isSide) * 0.45);

    // A question crossing: a soft glow where it passes, gone well before the
    // slab's ends.
    vec2 g = q / vec2(0.026, 0.04);
    float glow = flash * exp(-dot(g, g));
    colour = mix(colour, tint, glow * 0.3 * (1.0 - inside));
    colour = mix(colour, mix(tint, vec3(1.0), 0.3), glow * 0.65 * inside);
    return colour;
  }

  // A Step: a small ring of Ink on its Route that fills with the Route's
  // colour as a question reaches it, then fades.
  vec3 bead(vec3 colour, vec2 q, float lit, vec3 c) {
    float d = length(q) - BEAD;
    float body = 1.0 - smoothstep(-px, px, d);
    colour = mix(colour, c, exp(-max(d, 0.0) / 0.009) * (1.0 - body) * 0.35 * lit);
    vec3 fill = mix(vec3(1.0), c, lit);
    fill = mix(fill, vec3(1.0), gauss(length(q - vec2(-0.3, 0.3) * BEAD), 0.3 * BEAD) * 0.55 * lit);
    colour = mix(colour, fill, body);
    float ring = 1.0 - smoothstep(0.0, 1.2 * px, abs(d + 0.6 * px));
    return mix(colour, mix(INK, c, lit), ring * mix(0.3, 0.9, lit));
  }

  void main() {
    float aspect = uSize.x / uSize.y;
    vec2 p = (gl_FragCoord.xy - 0.5 * uSize) / uSize.y;
    px = 1.0 / uSize.y;
    xSplit = -${EDGE} * aspect;
    xMerge = ${EDGE} * aspect;
    spread = min(0.125, 0.22 * (xMerge - xSplit) / 2.0);

    float g = p.x / aspect + 0.5;
    float gSplit = xSplit / aspect + 0.5;
    float gMerge = xMerge / aspect + 0.5;
    float fade = smoothstep(0.0, 0.12, g) * (1.0 - smoothstep(0.88, 1.0, g));
    float before = (1.0 - smoothstep(xSplit - px, xSplit + px, p.x)) * fade;
    float between = smoothstep(xSplit, xSplit + 0.004, p.x) * (1.0 - smoothstep(xMerge - 0.004, xMerge, p.x));
    float after = smoothstep(xMerge - px, xMerge + px, p.x) * fade;
    float axis = abs(p.y);
    vec3 colour = vec3(1.0);

    // Drawing in: the lines run out from the left, then the slabs rise.
    float drawn = 1.0 - smoothstep(-0.04, 0.0, g - 1.1 * smoother(uIntro / 0.75));
    rise = smoother((uIntro - 0.3) / 0.6);

    // At rest, the whole Prism is hairlines of Ink.
    float route[5];
    for (int k = 0; k < 5; k++) route[k] = routeDistance(p, k);
    float rail = (before + after) * line(axis, 0.55 * px);
    for (int k = 0; k < 5; k++) rail = max(rail, between * line(route[k], 0.55 * px));
    colour = mix(colour, INK, 0.14 * rail * drawn);

    float splitFlash = 0.0;
    float mergeFlash = 0.0;
    vec3 splitTint = vec3(1.0);
    vec3 mergeTint = vec3(1.0);
    for (int i = 0; i < ${PULSES}; i++) {
      vec4 pulse = uPulse[i];
      if (pulse.z <= 0.0) continue;
      float behind = pulse.x - g;
      int k = int(pulse.y);
      vec3 c = deep(light(pulse.y / 4.0));
      float head = comet(behind, pulse.w) * pulse.z;
      float hot = gauss(behind, 0.012);
      float trail = wake(behind) * pulse.z;

      // As it enters the glass, every Route it could take glows at its start
      // for a moment; only the one it takes carries it on.
      float choosing = gauss(pulse.x - gSplit - 0.015, 0.035) * pulse.z * between;
      float near = exp(-max(g - gSplit, 0.0) / 0.07);
      for (int j = 0; j < 5; j++) {
        if (j == k) continue;
        vec3 cj = deep(light(float(j) / 4.0));
        colour = mix(colour, cj, 0.55 * choosing * near * line(route[j], 0.7 * px));
        colour = mix(colour, cj, 0.12 * choosing * near * gauss(route[j], 0.008));
      }

      // In: a pulse of Ink, its edges dispersed a little, cool above and warm
      // below, by the light it is about to become.
      float inbound = head * before;
      colour = mix(colour, INK, 0.3 * trail * before * line(axis, 0.6 * px));
      colour = mix(colour, deep(light(0.05)), gauss(p.y - 0.0032, 0.0013) * 0.55 * inbound);
      colour = mix(colour, deep(light(0.95)), gauss(p.y + 0.0032, 0.0013) * 0.55 * inbound);
      colour = mix(colour, INK, line(axis, mix(0.9, 1.5, hot) * px) * inbound);

      // Along its Route, which lights in its colour behind it and fades.
      float d = route[k];
      colour = mix(colour, c, 0.85 * trail * between * line(d, 0.75 * px));
      colour = mix(colour, c, gauss(d, 0.009) * (0.22 + 0.2 * hot) * head * between);
      colour = mix(colour, mix(c, vec3(1.0), 0.4 * hot), line(d, mix(1.1, 1.9, hot) * px) * head * between);

      // Out, as its Answer.
      colour = mix(colour, c, 0.85 * trail * after * line(axis, 0.75 * px));
      colour = mix(colour, c, gauss(p.y, 0.009) * (0.22 + 0.2 * hot) * head * after);
      colour = mix(colour, mix(c, vec3(1.0), 0.4 * hot), line(axis, mix(1.1, 1.9, hot) * px) * head * after);

      float s = gauss(pulse.x - gSplit, 0.022) * pulse.z;
      if (s > splitFlash) {
        splitFlash = s;
        splitTint = c;
      }
      float m = gauss(pulse.x - gMerge, 0.022) * pulse.z;
      if (m > mergeFlash) {
        mergeFlash = m;
        mergeTint = c;
      }
    }

    // Each Route's Steps: one, two or three to a Route.
    for (int k = 0; k < 5; k++) {
      int steps = k == 2 ? 3 : (k == 1 || k == 3 ? 2 : 1);
      vec3 c = deep(light(float(k) / 4.0));
      for (int s = 0; s < 3; s++) {
        if (s >= steps) break;
        float u = steps == 1 ? 0.5 : (steps == 2 ? 0.4 + 0.2 * float(s) : 0.34 + 0.16 * float(s));
        float x = mix(xSplit, xMerge, u);
        float gStep = x / aspect + 0.5;
        float lit = 0.0;
        for (int i = 0; i < ${PULSES}; i++) {
          if (int(uPulse[i].y) != k) continue;
          float behind = uPulse[i].x - gStep;
          lit = max(lit, (behind > 0.0 ? exp(-behind / 0.12) : gauss(behind, 0.012)) * uPulse[i].z);
        }
        vec3 beaded = bead(colour, p - vec2(x, offset(k)), lit, c);
        colour = mix(colour, beaded, 1.0 - smoothstep(-0.04, 0.0, gStep - 1.1 * smoother(uIntro / 0.75)));
      }
    }

    colour = slab(colour, p - vec2(xSplit, 0.0), splitFlash, splitTint, 0.0);
    colour = slab(colour, p - vec2(xMerge, 0.0), mergeFlash, mergeTint, 2.1);

    // Written so that, over the white page, it shows exactly this colour.
    float alpha = 1.0 - min(min(colour.r, colour.g), colour.b);
    outColour = vec4(colour - (1.0 - alpha), alpha);
  }
`;

// The five colours of Light, read from the page so CSS stays their one source.
function readLight() {
  const style = getComputedStyle(document.documentElement);
  return ["cyan", "sky", "lilac", "pink", "peach"].flatMap((name) => {
    const hex = parseInt(style.getPropertyValue(`--light-${name}`).trim().slice(1), 16);
    return [(hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
  });
}

// Route k's colour as the shader draws it: its band of Light, deepened.
function routeColour(light: number[], k: number) {
  const rgb = [0, 1, 2].map((c) => Math.round(Math.pow(light[k * 3 + c], 2.4) * 255));
  return `rgb(${rgb.join(" ")})`;
}

function compile(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? "compile");
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "link");
  return program;
}

export function mount(root: HTMLElement, canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: true });
  if (!gl) throw new Error("No WebGL 2");
  const program = compile(gl);
  gl.useProgram(program);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const u = {
    size: at("uSize"),
    time: at("uTime"),
    glint: at("uGlint"),
    intro: at("uIntro"),
    pulse: at("uPulse"),
  };
  const light = readLight();
  gl.uniform3fv(at("uLight"), light);
  const colours = [0, 1, 2, 3, 4].map((k) => routeColour(light, k));

  const phone = matchMedia("(max-width: 767px), (pointer: coarse)").matches;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  let clock = 0;
  let tilt = 0;
  let pointer = 0;
  let answered = -1;
  const pulses = new Float32Array(PULSES * 4);

  // Which questions are in flight at a moment, worked out from the clock
  // alone, so the stream has no state and the Still is just one moment of it.
  // Returns the Route of the latest Answer out.
  // The live stream starts empty: its first question sets off as the Prism
  // finishes drawing in.
  function requests(seconds: number, fromStart: boolean) {
    pulses.fill(0);
    let slot = 0;
    let latest = -1;
    const longest = TRAVEL * 1.2;
    const first = fromStart ? 0 : -Infinity;
    for (let n = Math.max(first, Math.ceil((seconds - longest) / INTERVAL)); n * INTERVAL <= seconds && slot < PULSES; n++) {
      const route = ROUTES[((n % ROUTES.length) + ROUTES.length) % ROUTES.length];
      const t = (seconds - n * INTERVAL) / (TRAVEL * (1 + 0.08 * Math.abs(route - 2)));
      if (t < 0 || t > 1) continue;
      const [place, speed] = journey(t);
      pulses.set([place, route, Math.min(t / 0.06, 1), speed], slot * 4);
      if (place > 0.5 + EDGE) latest = route;
      slot++;
    }
    return latest;
  }

  function draw() {
    const still = reduced.matches;
    const seconds = still ? STILL : clock;
    const latest = requests(still ? seconds : seconds - INTRO, !still);
    // The Answer label glows in the colour of the latest Answer.
    if (latest >= 0 && latest !== answered) {
      answered = latest;
      root.style.setProperty("--answer", colours[latest]);
    }
    gl!.viewport(0, 0, canvas.width, canvas.height);
    gl!.uniform2f(u.size, canvas.width, canvas.height);
    gl!.uniform1f(u.time, seconds);
    gl!.uniform1f(u.glint, 0.6 * Math.sin(seconds * 0.35) + tilt);
    gl!.uniform1f(u.intro, still ? 1 : Math.min(seconds / INTRO, 1));
    gl!.uniform4fv(u.pulse, pulses);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
  }

  // Resizing clears the canvas, so draw again at once rather than next frame.
  function resize() {
    const ratio = Math.min(devicePixelRatio, phone ? 1.5 : 2);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    draw();
  }
  const resizer = new ResizeObserver(resize);
  resizer.observe(canvas);

  if (!phone) {
    addEventListener("pointermove", (event) => (pointer = event.clientX / innerWidth - 0.5), { passive: true });
  }

  // Runs only while the Prism is on screen and motion is allowed. The clock
  // stops with it, so the loop carries on where it left off.
  let visible = false;
  let frame = 0;
  let last = 0;
  function tick(now: number) {
    // A long gap, such as a background tab, counts as one frame.
    const dt = Math.min((now - last) / 1000, 1 / 20);
    last = now;
    clock += dt;
    tilt += (pointer - tilt) * (1 - Math.exp(-dt * 3));
    draw();
    frame = requestAnimationFrame(tick);
  }
  function run() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (visible && !reduced.matches) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    } else draw();
  }
  const watcher = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  });
  watcher.observe(root);
  reduced.addEventListener("change", run);

  // Without its context it can't draw again, so it stops for good and the
  // Stand-in shows.
  canvas.addEventListener("webglcontextlost", () => {
    cancelAnimationFrame(frame);
    resizer.disconnect();
    watcher.disconnect();
    reduced.removeEventListener("change", run);
    root.dataset.state = "stand-in";
  });

  resize();
  root.dataset.state = reduced.matches ? "still" : "live";
}
