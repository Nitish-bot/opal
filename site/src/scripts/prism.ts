// The Prism. Requests come in one after another as pulses of white light, a
// Question with every Outcome still possible. Each splits at a pane of
// dichroic glass onto one of several lines of Light, the Routes it could
// take, passes that Route's Steps, and leaves through a second pane as one
// colour: its Answer. The stream never stops, and no two requests in a row
// take the same Route.
//
// It plays by its own clock, never by scroll, and its canvas scrolls with the
// page, so a fast scroll can't make it lag or jitter.

// A new request every INTERVAL seconds, each taking TRAVEL seconds to cross,
// a little longer on the outer Routes.
const INTERVAL = 0.75;
const TRAVEL = 3.2;
const ROUTES = [1, 3, 0, 2, 4, 1, 4, 2, 0, 3];
// Up to this many requests in flight at once.
const PULSES = 6;
// Where the panes stand, as a share of the canvas's width either side of its
// centre.
const EDGE = 0.27;
// How a request moves: (time, place, speed) keys joined by cubic Hermite
// curves, so it eases through each pane, as light slows in glass, and speeds
// along the open stretches between. Place 0 to 1 spans the canvas.
const KEYS = [
  [0, -0.06, 1.7],
  [0.24, 0.5 - EDGE, 0.35],
  [0.7, 0.5 + EDGE, 0.35],
  [1, 1.24, 2.2],
];

// Where a request is, and how fast it moves, at time t from 0 to 1.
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
// The Still: a moment with several requests on different Routes.
const STILL = 21.7;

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
  // Per request: how far its head has come across the canvas (0 to 1), its
  // Route, how strongly it shows, and how fast it moves.
  uniform vec4 uPulse[${PULSES}];
  out vec4 outColour;

  const vec3 INK = vec3(0.047, 0.047, 0.063);
  const vec2 PANE = vec2(0.012, 0.31);
  const float BEAD = 0.0078;

  float px;
  // Where the Beam splits, and where its lines merge again.
  float xSplit;
  float xMerge;
  float spread;

  // The Light gradient, from cyan at 0 to peach at 1.
  vec3 light(float t) {
    t = clamp(t, 0.0, 1.0) * 4.0;
    int i = int(min(floor(t), 3.0));
    return mix(uLight[i], uLight[i + 1], smoothstep(0.0, 1.0, t - float(i)));
  }

  // Light's colours deepened, so lines and beads hold their own on white.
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

  // How far a line has bent out from the axis: none at either pane, all of
  // its offset between them.
  float bend(float x) {
    float u = (x - xSplit) / (xMerge - xSplit);
    return smoother(u / 0.36) * smoother((1.0 - u) / 0.36);
  }

  float offset(int k) {
    return (float(k) - 2.0) * spread;
  }

  // How far p is from Route k's line, measured across the line.
  float routeDistance(vec2 p, int k) {
    float o = offset(k);
    float f = o * bend(p.x);
    float slope = o * (bend(p.x + 0.002) - bend(p.x - 0.002)) / 0.004;
    return abs(p.y - f) / sqrt(1.0 + slope * slope);
  }

  // A pulse: a bright, rounded head at "head" and a tail that fades behind
  // it, drawn out when it moves fast and gathered in as it slows.
  float comet(float g, float head, float speed) {
    float behind = head - g;
    float len = max(0.045 * speed, 0.014);
    return behind > 0.0 ? exp(-behind / len) * (1.0 - smoothstep(2.0 * len, 3.4 * len, behind)) : gauss(behind, 0.004);
  }

  // Dichroic glass: a clear pane under a thin film that reflects one band of
  // Light and passes the rest. The film's thickness drifts unevenly across the
  // pane, as a real coating's does, so its colours pool and shift rather than
  // band; and they turn with the angle it is seen from, here the pointer. It
  // casts its colours faintly to each side. No outline and no shadow.
  vec3 dichroic(vec3 colour, vec2 q, vec2 size, float flash, vec3 tint, float seed) {
    float d = roundBox(q, size, 0.003);
    float body = 1.0 - smoothstep(-px, px, d);
    float along = q.y / size.y;
    float across = clamp(q.x / size.x, -1.0, 1.0);
    float fade = 1.0 - smoothstep(0.5, 1.0, abs(along));
    float thickness = fbm(vec2(along * 1.7 + seed, uTime * 0.05 + seed)) + 0.2 * along + 0.25 * across + 0.35 * uGlint;
    float wave = cos(6.2832 * thickness);
    vec3 reflected = deep(light(0.5 + 0.5 * wave));
    vec3 passed = deep(light(0.5 - 0.5 * wave));
    // Where the film is thin the glass is nearly clear.
    float film = smoothstep(0.3, 0.75, fbm(vec2(along * 1.2 - seed, uTime * 0.04 + 3.0)));

    float spill = exp(-max(abs(q.x) - size.x, 0.0) / 0.016) * (1.0 - body) * fade;
    colour = mix(colour, q.x < 0.0 ? reflected : passed, spill * 0.12 * film);

    // The face is flat: one colour across it, shifting only along it.
    vec3 face = mix(reflected, passed, 0.3 + 0.1 * across);
    colour = mix(colour, mix(vec3(1.0), face, (0.16 + 0.5 * film) * mix(0.6, 1.0, fade)), body);

    // The edges: the lit side catches a line of white, the far side shows the
    // passed colour, as glass seen edge-on does.
    float lit = 1.0 - smoothstep(0.0, 1.4 * px, abs(q.x + size.x - 2.0 * px));
    float far = 1.0 - smoothstep(0.0, 1.2 * px, abs(q.x - size.x + 1.5 * px));
    colour = mix(colour, vec3(1.0), lit * body * 0.9);
    colour = mix(colour, passed * 0.92, far * body * 0.7 * fade);

    // A glint that drifts slowly along the pane.
    float glint = gauss(along - 1.2 * sin(uTime * 0.17 + seed), 0.1);
    colour = mix(colour, vec3(1.0), glint * body * 0.5);

    // A request passing: a soft glow where it crosses, gone well before the
    // pane's ends.
    vec2 g = q / vec2(0.028, 0.045);
    float glow = flash * exp(-dot(g, g));
    colour = mix(colour, tint, glow * 0.28 * (1.0 - body));
    colour = mix(colour, mix(tint, vec3(1.0), 0.35), glow * 0.6 * body);
    return colour;
  }

  // A Step: a small bead of tinted glass on its Route, that fills with light
  // as a request passes.
  vec3 bead(vec3 colour, vec2 q, float r, float flash, vec3 c) {
    float d = length(q) - r;
    float body = 1.0 - smoothstep(-px, px, d);
    colour = mix(colour, c, exp(-max(d, 0.0) / 0.01) * (1.0 - body) * 0.4 * flash);
    float rim = smoothstep(0.0, r, length(q));
    vec3 glass = mix(vec3(1.0), c, 0.45 + 0.4 * rim * rim + 0.15 * flash);
    glass = mix(glass, vec3(1.0), gauss(length(q - vec2(-0.3, 0.3) * r), 0.3 * r) * (0.85 - 0.3 * flash));
    return mix(colour, glass, body);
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
    vec3 colour = vec3(1.0);

    // The paths, quiet while no request is on them: a hairline of Ink in and
    // out, and each Route a line of its band of Light.
    colour = mix(colour, INK, 0.14 * (before + after) * line(abs(p.y), 0.7 * px));
    for (int k = 0; k < 5; k++) {
      float d = routeDistance(p, k);
      colour = mix(colour, deep(light(float(k) / 4.0)), 0.55 * between * line(d, 0.8 * px));
    }

    // The requests.
    float splitFlash = 0.0;
    float mergeFlash = 0.0;
    vec3 splitTint = vec3(1.0);
    vec3 mergeTint = vec3(1.0);
    for (int i = 0; i < ${PULSES}; i++) {
      vec4 pulse = uPulse[i];
      if (pulse.z <= 0.0) continue;
      float head = pulse.x;
      int k = int(pulse.y);
      vec3 c = deep(light(pulse.y / 4.0));
      float tail = comet(g, head, pulse.w) * pulse.z;

      // In, as white light on a haze of Ink, with a fringe of every colour.
      float white = tail * before;
      // White light, dispersed a little at its edges as by a prism: cool
      // above, warm below, around a white core.
      float haze = (head > g ? exp(-(head - g) / 0.06) : gauss(head - g, 0.015)) * pulse.z * before;
      colour = mix(colour, INK, gauss(p.y, 0.018) * 0.16 * haze);
      colour = mix(colour, deep(light(0.15)), gauss(p.y - 0.0042, 0.0016) * 0.85 * white);
      colour = mix(colour, deep(light(0.8)), gauss(p.y + 0.0042, 0.0016) * 0.85 * white);
      colour = mix(colour, vec3(1.0), line(abs(p.y), 0.0027) * white);

      // Along its Route, in that Route's colour.
      float d = routeDistance(p, k);
      float along = tail * between;
      float hot = gauss(g - head, 0.012);
      colour = mix(colour, c, gauss(d, 0.012) * (0.3 + 0.2 * hot) * along);
      colour = mix(colour, mix(c, vec3(1.0), 0.45 * hot), line(d, mix(1.3, 2.2, hot) * px) * along);

      // Out, as its Answer.
      float out_ = tail * after;
      colour = mix(colour, c, gauss(p.y, 0.012) * (0.3 + 0.2 * hot) * out_);
      colour = mix(colour, mix(c, vec3(1.0), 0.45 * hot), line(abs(p.y), mix(1.4, 2.2, hot) * px) * out_);

      float f = gauss(head - gSplit, 0.02) * pulse.z;
      if (f > splitFlash) {
        splitFlash = f;
        splitTint = c;
      }
      float m = gauss(head - gMerge, 0.02) * pulse.z;
      if (m > mergeFlash) {
        mergeFlash = m;
        mergeTint = c;
      }
    }

    // Each Route's Steps: beads, one, two or three to a Route.
    for (int k = 0; k < 5; k++) {
      int steps = k == 2 ? 3 : (k == 1 || k == 3 ? 2 : 1);
      vec3 c = deep(light(float(k) / 4.0));
      for (int s = 0; s < 3; s++) {
        if (s >= steps) break;
        float u = steps == 1 ? 0.5 : (steps == 2 ? 0.4 + 0.2 * float(s) : 0.34 + 0.16 * float(s));
        float x = mix(xSplit, xMerge, u);
        float gStep = x / aspect + 0.5;
        float flash = 0.0;
        for (int i = 0; i < ${PULSES}; i++) {
          if (int(uPulse[i].y) == k) flash = max(flash, gauss(uPulse[i].x - gStep, 0.03) * uPulse[i].z);
        }
        colour = bead(colour, p - vec2(x, offset(k)), BEAD, flash, c);
      }
    }

    // The two panes, each glowing softly in the colour of the Route a request
    // takes as it passes.
    colour = dichroic(colour, p - vec2(xSplit, 0.0), PANE, splitFlash, splitTint, 0.0);
    colour = dichroic(colour, p - vec2(xMerge, 0.0), PANE, mergeFlash, mergeTint, 2.1);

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
    pulse: at("uPulse"),
  };
  gl.uniform3fv(at("uLight"), readLight());

  const phone = matchMedia("(max-width: 767px), (pointer: coarse)").matches;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  let clock = 0;
  let tilt = 0;
  let pointer = 0;
  const pulses = new Float32Array(PULSES * 4);

  // Which requests are in flight at a moment, worked out from the clock alone,
  // so the stream has no state and the Still is just one moment of it.
  function requests(seconds: number) {
    pulses.fill(0);
    let slot = 0;
    const longest = TRAVEL * 1.2;
    for (let n = Math.ceil((seconds - longest) / INTERVAL); n * INTERVAL <= seconds && slot < PULSES; n++) {
      const route = ROUTES[((n % ROUTES.length) + ROUTES.length) % ROUTES.length];
      const t = (seconds - n * INTERVAL) / (TRAVEL * (1 + 0.1 * Math.abs(route - 2)));
      if (t < 0 || t > 1) continue;
      // The head runs from just off the left edge until its tail has left
      // the right one, fading in at the start.
      const [place, speed] = journey(t);
      pulses.set([place, route, Math.min(t / 0.06, 1), speed], slot * 4);
      slot++;
    }
  }

  function draw() {
    const seconds = reduced.matches ? STILL : clock;
    requests(seconds);
    gl!.viewport(0, 0, canvas.width, canvas.height);
    gl!.uniform2f(u.size, canvas.width, canvas.height);
    gl!.uniform1f(u.time, seconds);
    gl!.uniform1f(u.glint, 0.6 * Math.sin(seconds * 0.35) + tilt);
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
