// The Prism. A beam of white light, a Question with every Outcome still
// possible, splits at a glass pane into lines of Light: the Routes it could
// take. They pass their Steps, come back together at a second pane and leave
// as one colour, the Answer. It plays in a loop by its own clock, never by
// scroll, and its canvas scrolls with the page, so a fast scroll can't make it
// lag or jitter.

const LOOP = 8;
// The Answer's band of Light, loop by loop.
const ANSWERS = [2, 0, 3, 1, 4];
// The Still: every line lit, the Answer just through.
const STILL = 0.7;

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
  uniform float uFront;
  uniform float uTail;
  uniform float uHead;
  uniform float uAnswer;
  uniform float uSkew;
  uniform float uShimmer;
  out vec4 outColour;

  const vec3 INK = vec3(0.047, 0.047, 0.063);
  const float PANE = 0.25;
  // How much later the outermost lines arrive than the middle one: longer
  // routes take longer, and the Answer waits for every one.
  const float LAG = 0.06;
  const float EDGE = 0.025;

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

  // How late light reaches line k, a fraction "along" the way between panes.
  float lagOf(int k, float along) {
    return LAG * abs(float(k) - 2.0) / 2.0 * along;
  }

  // How lit a point is, given how far along the canvas it is and how late
  // light reaches it.
  float lit(float g, float lag) {
    return (1.0 - smoothstep(uFront - lag - EDGE, uFront - lag, g)) * smoothstep(uTail - lag - EDGE, uTail - lag, g);
  }

  // The bright head of light travelling along a line, with a short tail.
  float comet(float g, float lag) {
    float behind = uFront - lag - g;
    return (behind > 0.0 ? exp(-behind / 0.04) : gauss(behind, 0.004)) * uHead;
  }

  float pane(vec2 p, float x) {
    return roundBox(vec2(p.x - x - uSkew * p.y, p.y), vec2(0.014, PANE), 0.012);
  }

  void main() {
    float aspect = uSize.x / uSize.y;
    vec2 p = (gl_FragCoord.xy - 0.5 * uSize) / uSize.y;
    px = 1.0 / uSize.y;
    xSplit = -0.27 * aspect;
    xMerge = 0.27 * aspect;
    spread = min(0.1, 0.18 * (xMerge - xSplit) / 2.0);

    float g = p.x / aspect + 0.5;
    float gSplit = xSplit / aspect + 0.5;
    float gMerge = xMerge / aspect + 0.5;
    float fade = smoothstep(0.0, 0.12, g) * (1.0 - smoothstep(0.88, 1.0, g));
    vec3 colour = vec3(1.0);

    float dPane[2];
    dPane[0] = pane(p, xSplit);
    dPane[1] = pane(p, xMerge);
    for (int i = 0; i < 2; i++) {
      vec2 s = p - vec2((i == 0 ? xSplit : xMerge) + 0.05, -PANE - 0.05);
      colour = mix(colour, INK, 0.06 * exp(-s.x * s.x / 0.006 - s.y * s.y / 0.0003));
    }
    float inside = 1.0 - smoothstep(-px, px, min(dPane[0], dPane[1]));
    // Glass bends what's behind it a little.
    float y = p.y + 0.008 * inside;

    // The Beam: white on a soft haze of Ink, since white can't show on white
    // without one, with a fringe of every colour at its edges.
    float before = (1.0 - smoothstep(xSplit - px, xSplit + px, p.x)) * fade;
    float beam = lit(g, 0.0) * before;
    colour = mix(colour, INK, 0.07 * before * line(abs(y), 0.5 * px));
    colour = mix(colour, INK, gauss(y, 0.04) * 0.1 * beam);
    vec3 fringe = light(0.5 + 0.5 * sin(g * 9.0 - uTime * 0.8));
    colour = mix(colour, fringe, gauss(abs(y) - 0.006, 0.0025) * 0.55 * beam);
    colour = mix(colour, vec3(1.0), line(abs(y), 0.0035) * beam);
    colour = mix(colour, fringe, comet(g, 0.0) * gauss(y, 0.012) * 0.5 * before);
    colour = mix(colour, vec3(1.0), comet(g, 0.0) * line(abs(y), 0.004) * before);

    // The Routes: one line of Light each, from pane to pane.
    float between = smoothstep(xSplit, xSplit + 0.004, p.x) * (1.0 - smoothstep(xMerge - 0.004, xMerge, p.x));
    float along = clamp((g - gSplit) / (gMerge - gSplit), 0.0, 1.0);
    for (int k = 0; k < 5; k++) {
      float o = offset(k);
      float f = o * bend(p.x);
      float slope = o * (bend(p.x + 0.002) - bend(p.x - 0.002)) / 0.004;
      float d = abs(y - f) / sqrt(1.0 + slope * slope);
      float lag = lagOf(k, along);
      float on = lit(g, lag) * between;
      vec3 c = light(float(k) / 4.0);
      // A faint rail of Ink shows each Route while no light is on it.
      colour = mix(colour, INK, 0.07 * between * line(d, 0.5 * px));
      float shimmer = 1.0 - uShimmer * 0.15 + uShimmer * 0.15 * sin(g * 60.0 - uTime * 5.0 + float(k) * 1.7);
      colour = mix(colour, c, gauss(d, 0.012) * 0.3 * on);
      colour = mix(colour, c * 0.84, line(d, px) * on * shimmer);
      float head = comet(g, lag) * between;
      colour = mix(colour, c, gauss(d, 0.009) * 0.6 * head);
      colour = mix(colour, c * 0.8, line(d, 1.4 * px) * head);

      // Its Steps: small panes of glass, one, two or three to a Route, each
      // catching the Route's light as it passes.
      int steps = k == 2 ? 3 : (k == 1 || k == 3 ? 2 : 1);
      for (int s = 0; s < 3; s++) {
        if (s >= steps) break;
        float u = steps == 1 ? 0.5 : (steps == 2 ? 0.4 + 0.2 * float(s) : 0.34 + 0.16 * float(s));
        float x = mix(xSplit, xMerge, u);
        vec2 q = vec2(p.x - x - uSkew * (p.y - o), p.y - o);
        float dStep = roundBox(q, vec2(0.004, 0.026), 0.004);
        float gStep = x / aspect + 0.5;
        float onStep = lit(gStep, lagOf(k, u));
        float flash = gauss(uFront - lagOf(k, u) - gStep, 0.04) * uHead;
        float body = 1.0 - smoothstep(-px, px, dStep);
        colour = mix(colour, c, exp(-max(dStep, 0.0) / 0.01) * (1.0 - body) * (0.25 * onStep + 0.5 * flash));
        colour = mix(colour, vec3(1.0), 0.6 * body);
        colour = mix(colour, INK, 0.28 * (1.0 - smoothstep(0.0, 1.3 * px, abs(dStep))));
      }
    }

    // The Answer: one band of Light, once every Route has come in.
    vec3 answer = light(uAnswer / 4.0);
    float after = smoothstep(xMerge - px, xMerge + px, p.x) * fade;
    float through = lit(g, LAG) * after;
    colour = mix(colour, INK, 0.07 * after * line(abs(y), 0.5 * px));
    colour = mix(colour, answer, (gauss(y, 0.016) * 0.4 + gauss(y, 0.05) * 0.12) * through);
    colour = mix(colour, answer * 0.82, line(abs(y), 1.7 * px) * through);
    colour = mix(colour, answer, comet(g, LAG) * gauss(y, 0.012) * 0.7 * after);

    // The panes, over the light they bend. The first glows with every colour
    // as the Beam splits; the second with the Answer.
    float split = gauss(uFront - gSplit, 0.05) * uHead + 0.2 * lit(gSplit, 0.0);
    float merge = gauss(uFront - LAG - gMerge, 0.05) * uHead + 0.25 * lit(gMerge, LAG);
    for (int i = 0; i < 2; i++) {
      float d = dPane[i];
      float body = 1.0 - smoothstep(-px, px, d);
      float shine = 1.0 - smoothstep(-PANE, PANE, p.y);
      vec3 glow = i == 0 ? light(fract(p.y * 1.6 + uTime * 0.2)) : answer;
      float halo = exp(-max(d, 0.0) / 0.02) * (1.0 - body);
      colour = mix(colour, glow, halo * 0.6 * (i == 0 ? split : merge));
      colour = mix(colour, INK, 0.025 * body);
      colour = mix(colour, vec3(1.0), 0.4 * body * shine);
      colour = mix(colour, INK, 0.3 * (1.0 - smoothstep(0.0, 1.4 * px, abs(d))));
      colour = mix(colour, vec3(1.0), 0.9 * (1.0 - smoothstep(0.0, 1.2 * px, abs(d + 2.5 * px))));
    }

    // Written so that, over the white page, it shows exactly this colour.
    float alpha = 1.0 - min(min(colour.r, colour.g), colour.b);
    outColour = vec4(colour - (1.0 - alpha), alpha);
  }
`;

const ease = (from: number, to: number, x: number) => {
  const t = Math.min(Math.max((x - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};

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
    front: at("uFront"),
    tail: at("uTail"),
    head: at("uHead"),
    answer: at("uAnswer"),
    skew: at("uSkew"),
  };
  gl.uniform3fv(at("uLight"), readLight());

  const phone = matchMedia("(max-width: 767px), (pointer: coarse)").matches;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  // Phones draw the lines without their shimmer.
  gl.uniform1f(at("uShimmer"), phone ? 0 : 1);

  // The light travels from just off the left edge to just past the right,
  // plus the lag of the outermost Routes.
  const span = (x: number) => x * 1.15 - 0.05;

  let clock = 0;
  let tilt = 0;
  let pointer = 0;

  function draw() {
    const still = reduced.matches;
    const seconds = still ? STILL * LOOP : clock;
    const phase = (seconds % LOOP) / LOOP;
    const loop = Math.floor(seconds / LOOP);
    gl!.viewport(0, 0, canvas.width, canvas.height);
    gl!.uniform2f(u.size, canvas.width, canvas.height);
    gl!.uniform1f(u.time, seconds);
    gl!.uniform1f(u.front, span(ease(0.04, 0.62, phase)));
    gl!.uniform1f(u.tail, span(ease(0.8, 1, phase)));
    gl!.uniform1f(u.head, still ? 0 : ease(0.04, 0.1, phase) * (1 - ease(0.58, 0.66, phase)));
    gl!.uniform1f(u.answer, ANSWERS[loop % ANSWERS.length]);
    gl!.uniform1f(u.skew, 0.12 + tilt * 0.14);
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
