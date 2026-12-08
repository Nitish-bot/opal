// The Prism. Requests come in one after another as pulses of white light, a
// Question with every Outcome still possible. Each splits at a mirror onto one
// of several lines of Light, the Routes it could take, passes that Route's
// Steps, and leaves through a second mirror as one colour: its Answer. The
// stream never stops, and no two requests in a row take the same Route.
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
  // Route, and how strongly it shows.
  uniform vec3 uPulse[${PULSES}];
  out vec4 outColour;

  const vec3 INK = vec3(0.047, 0.047, 0.063);
  const vec2 MIRROR = vec2(0.011, 0.25);
  const vec2 STEP = vec2(0.0045, 0.028);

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

  // How far a line has bent out from the axis: none at either mirror, all of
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

  // A pulse: a bright, rounded head at "head" and a tail that fades behind it.
  float comet(float g, float head) {
    float behind = head - g;
    return behind > 0.0 ? exp(-behind / 0.06) * (1.0 - smoothstep(0.12, 0.2, behind)) : gauss(behind, 0.004);
  }

  // Silvered glass, straight up: shaded across its width like a polished edge,
  // with a glint that drifts along it and a faint sheen of Light. No outline:
  // its shading alone shapes it.
  vec3 mirror(vec3 colour, vec2 q, vec2 size, float flash, vec3 tint) {
    // Small mirrors keep their glow close.
    float reach = min(0.018, size.y * 0.3);
    float d = roundBox(q, size, size.x * 0.6);
    float body = 1.0 - smoothstep(-px, px, d);
    float across = clamp(q.x / size.x, -1.0, 1.0);
    float along = q.y / size.y;
    // Chrome-like bands across it: darker edges, a sharp highlight left of
    // centre, a soft dip, then a second, gentler highlight.
    float tone = 0.74 + 0.2 * smoothstep(1.0, 0.55, abs(across));
    tone += 0.08 * gauss(across + 0.42, 0.16);
    tone -= 0.05 * gauss(across - 0.15, 0.25);
    tone += 0.03 * gauss(across - 0.6, 0.15);
    // A glint that drifts along it.
    tone += 0.05 * gauss(along - uGlint, 0.18) * (1.0 - abs(across));
    tone += 0.025 * along;
    vec3 glass = vec3(tone * 0.97, tone * 0.98, tone);
    // A thin film of Light only at its rim.
    vec3 film = light(0.5 + 0.5 * along + 0.15 * sin(uTime * 0.3));
    glass = mix(glass, film * tone, 0.22 * smoothstep(0.6, 1.0, abs(across)));
    glass = mix(glass, tint, 0.3 * flash);
    float halo = exp(-max(d, 0.0) / reach) * (1.0 - body);
    colour = mix(colour, tint, halo * 0.55 * flash);
    return mix(colour, glass, body * 0.92);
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
    float before = (1.0 - smoothstep(xSplit - px, xSplit + px, p.x)) * fade;
    float between = smoothstep(xSplit, xSplit + 0.004, p.x) * (1.0 - smoothstep(xMerge - 0.004, xMerge, p.x));
    float after = smoothstep(xMerge - px, xMerge + px, p.x) * fade;
    vec3 colour = vec3(1.0);

    // The paths, faint while no request is on them: hairlines of Ink, each
    // Route tinted with its band of Light.
    colour = mix(colour, INK, 0.06 * (before + after) * line(abs(p.y), 0.5 * px));
    for (int k = 0; k < 5; k++) {
      float d = routeDistance(p, k);
      vec3 c = light(float(k) / 4.0);
      colour = mix(colour, c * 0.9, 0.35 * between * line(d, 0.6 * px));
      colour = mix(colour, INK, 0.035 * between * line(d, 0.5 * px));
    }

    // The requests.
    float splitFlash = 0.0;
    float mergeFlash = 0.0;
    vec3 mergeTint = vec3(1.0);
    for (int i = 0; i < ${PULSES}; i++) {
      vec3 pulse = uPulse[i];
      if (pulse.z <= 0.0) continue;
      float head = pulse.x;
      int k = int(pulse.y);
      vec3 c = light(pulse.y / 4.0);
      float tail = comet(g, head) * pulse.z;

      // In, as white light on a haze of Ink, with a fringe of every colour.
      float white = tail * before;
      // White light, dispersed a little at its edges as by a prism: cool
      // above, warm below, around a white core.
      float haze = (head > g ? exp(-(head - g) / 0.06) : gauss(head - g, 0.015)) * pulse.z * before;
      colour = mix(colour, INK, gauss(p.y, 0.018) * 0.13 * haze);
      colour = mix(colour, light(0.15), gauss(p.y - 0.0042, 0.0016) * 0.7 * white);
      colour = mix(colour, light(0.8), gauss(p.y + 0.0042, 0.0016) * 0.7 * white);
      colour = mix(colour, vec3(1.0), line(abs(p.y), 0.0027) * white);

      // Along its Route, in that Route's colour.
      float d = routeDistance(p, k);
      float along = tail * between;
      float hot = gauss(g - head, 0.012);
      colour = mix(colour, c, gauss(d, 0.014) * (0.5 + 0.25 * hot) * along);
      colour = mix(colour, c * mix(0.84, 0.78, hot), line(d, mix(1.3, 2.0, hot) * px) * along);

      // Out, as its Answer.
      float out_ = tail * after;
      colour = mix(colour, c, gauss(p.y, 0.014) * (0.5 + 0.25 * hot) * out_);
      colour = mix(colour, c * mix(0.84, 0.78, hot), line(abs(p.y), mix(1.4, 2.0, hot) * px) * out_);

      splitFlash = max(splitFlash, gauss(head - gSplit, 0.025) * pulse.z);
      float m = gauss(head - gMerge, 0.025) * pulse.z;
      if (m > mergeFlash) {
        mergeFlash = m;
        mergeTint = c;
      }
    }

    // Each Route's Steps: small mirrors, one, two or three to a Route, that
    // catch a request's light as it passes.
    for (int k = 0; k < 5; k++) {
      int steps = k == 2 ? 3 : (k == 1 || k == 3 ? 2 : 1);
      vec3 c = light(float(k) / 4.0);
      for (int s = 0; s < 3; s++) {
        if (s >= steps) break;
        float u = steps == 1 ? 0.5 : (steps == 2 ? 0.4 + 0.2 * float(s) : 0.34 + 0.16 * float(s));
        float x = mix(xSplit, xMerge, u);
        float gStep = x / aspect + 0.5;
        float flash = 0.0;
        for (int i = 0; i < ${PULSES}; i++) {
          if (int(uPulse[i].y) == k) flash = max(flash, gauss(uPulse[i].x - gStep, 0.03) * uPulse[i].z);
        }
        colour = mirror(colour, p - vec2(x, offset(k)), STEP, flash, c);
      }
    }

    // The two mirrors: the first flares with every colour as a request
    // splits, the second with the colour of the Answer leaving it.
    vec3 spectrum = light(0.5 + 0.5 * sin(p.y * 9.0 + uTime));
    colour = mirror(colour, p - vec2(xSplit, 0.0), MIRROR, splitFlash, spectrum);
    colour = mirror(colour, p - vec2(xMerge, 0.0), MIRROR, mergeFlash, mergeTint);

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
  const pulses = new Float32Array(PULSES * 3);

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
      // the right one, fading in and out at the ends.
      pulses.set([-0.06 + t * 1.3, route, Math.min(t / 0.06, 1)], slot * 3);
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
    gl!.uniform3fv(u.pulse, pulses);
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
