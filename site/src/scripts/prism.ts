// The Prism. Questions come in one after another as pulses of Ink, unresolved.
// Each is caught by a slab of dichroic glass, launched onto one of several
// Routes, the lines it could take, which light up in their colour only while
// it passes, and caught again by a second slab, which lets it go as one
// colour: its Answer. Questions arrive at uneven intervals, and no two in a
// row take the same Route.
//
// It plays by its own clock, never by scroll, and its canvas scrolls with the
// page, so a fast scroll can't make it lag or jitter.

// A loop of arrivals, each a time in seconds and the Route it takes. The gaps
// are uneven, with singles, pairs, runs and long pauses, and the Routes are
// shuffled, so the pattern is hard to spot. No two in a row share a Route,
// including from the end of one loop to the start of the next.
const ARRIVALS: [number, number][] = [
  [0, 1], [0.7, 3], [4.1, 0], [6.6, 4], [7.2, 2], [7.5, 3], [9.4, 1], [13.8, 0],
  [16.9, 4], [17.3, 1], [21.5, 3], [22.1, 2], [22.6, 0], [23, 4], [27.7, 3], [31.2, 1],
  [33, 2], [33.4, 4], [38.6, 0], [40.9, 2], [41.8, 1], [42.1, 3], [47.3, 0], [49.5, 4],
];
const CYCLE = 53;
// Each Question takes a little longer to cross on the outer Routes.
const TRAVEL = 2.0;
// Up to this many questions in flight at once.
const PULSES = 6;
// How long, in seconds, the Prism takes to draw itself in.
const INTRO = 1.1;
// The Still: a moment with several questions on different Routes.
const STILL = 23.2;
// Where the slabs stand, as a share of the canvas's width either side of its
// centre.
const EDGE = 0.25;
// How long a question's streak is: where its head was this long ago, as a
// share of its crossing.
const LAG = 0.045;

// How fast a question moves at each place across the canvas (0 to 1): it
// comes in steadily, all but stops in the first slab, is launched out of it,
// crosses fast, brakes hard into the second slab and leaves at an easy pace.
function pace(x: number) {
  const step = (a: number, b: number) => {
    const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
    return t * t * (3 - 2 * t);
  };
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const split = 0.5 - EDGE;
  const merge = 0.5 + EDGE;
  let v = mix(0.8, 0.12, step(split - 0.07, split));
  v = mix(v, 1.4, step(split + 0.012, split + 0.07));
  v = mix(v, 0.12, step(merge - 0.11, merge - 0.012));
  return mix(v, 0.9, step(merge + 0.01, merge + 0.14));
}

// Where a question is at each moment of its crossing, worked out once from
// its pace: PLACES[i] is where it is at time i / (STEPS - 1).
const STEPS = 512;
const PLACES = (() => {
  const from = -0.04;
  const to = 1.06;
  const n = 4096;
  const times = [0];
  for (let i = 0; i < n; i++) times.push(times[i] + 1 / pace(from + ((i + 0.5) / n) * (to - from)));
  const places = new Float32Array(STEPS);
  let j = 0;
  for (let i = 0; i < STEPS; i++) {
    const t = (i / (STEPS - 1)) * times[n];
    while (j < n - 1 && times[j + 1] < t) j++;
    const s = (t - times[j]) / (times[j + 1] - times[j]);
    places[i] = from + ((j + Math.min(s, 1)) / n) * (to - from);
  }
  return places;
})();

function journey(t: number) {
  const f = Math.min(Math.max(t, 0), 1) * (STEPS - 1);
  const i = Math.min(Math.floor(f), STEPS - 2);
  return PLACES[i] + (PLACES[i + 1] - PLACES[i]) * (f - i);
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
  // Device pixels to a CSS pixel, so lines keep their weight at any density.
  uniform float uRatio;
  uniform vec3 uLight[5];
  uniform float uTime;
  uniform float uGlint;
  // How far the Prism has drawn itself in, from 0 to 1.
  uniform float uIntro;
  // Per question: where its head is across the canvas (0 to 1), its Route,
  // how strongly it shows, and where its streak's tail is.
  uniform vec4 uPulse[${PULSES}];
  out vec4 outColour;

  const vec3 INK = vec3(0.047, 0.047, 0.063);
  // A slab: its face's half-size, its corner, its thickness seen on its
  // inner side, and the width of the bevel round its face.
  const vec2 FACE = vec2(0.021, 0.3);
  const float CORNER = 0.006;
  const float DEPTH = 0.016;
  const float BEVEL = 0.009;
  // How far the glass shifts what is seen through it, as a slab does.
  const vec2 SHIFT = vec2(0.0, -0.0075);

  // One CSS pixel and one device pixel, in canvas heights.
  float px;
  float dev;
  float aspect;
  // How far up and down the slabs have risen as the Prism draws in.
  float rise;
  // How far across the lines have drawn in.
  float reach;
  float xSplit;
  float xMerge;
  // Where the Routes part and where they meet again: the slabs' inner faces.
  float fanStart;
  float fanEnd;
  float spread;
  // A Bead's radius: never under three CSS pixels, so it stays a ring on a phone.
  float bead;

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

  // A line of the given half-width, antialiased over one device pixel.
  float line(float d, float w) {
    return 1.0 - smoothstep(w - dev, w + dev, d);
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
    float u = (x - fanStart) / (fanEnd - fanStart);
    return smoother(u / 0.36) * smoother((1.0 - u) / 0.36);
  }

  float offset(int k) {
    return (float(k) - 2.0) * spread;
  }

  float routeDistance(vec2 p, int k) {
    float o = offset(k);
    float slope = o * (bend(p.x + 0.002) - bend(p.x - 0.002)) / 0.004;
    return abs(p.y - o * bend(p.x)) / sqrt(1.0 + slope * slope);
  }

  // What a question leaves on its line: a glow that fades behind it.
  float wake(float behind) {
    return behind > 0.0 ? exp(-behind / 0.12) * (1.0 - smoothstep(0.2, 0.42, behind)) : 0.0;
  }

  // How far across the canvas, from 0 to 1, a point is.
  float across(float x) {
    return x / aspect + 0.5;
  }

  // The diagram under the glass: hairlines of Ink, and the questions on them.
  vec3 scene(vec2 p) {
    float g = across(p.x);
    float fade = smoothstep(0.0, 0.16, g) * (1.0 - smoothstep(0.84, 1.0, g));
    float inner = smoothstep(fanStart - dev, fanStart + dev, p.x) * (1.0 - smoothstep(fanEnd - dev, fanEnd + dev, p.x));
    float before = (1.0 - smoothstep(fanStart - dev, fanStart + dev, p.x)) * fade;
    float after = smoothstep(fanEnd - dev, fanEnd + dev, p.x) * fade;
    float axis = abs(p.y);
    float drawn = 1.0 - smoothstep(-0.03, 0.0, g - reach);
    vec3 colour = vec3(1.0);

    float route[5];
    for (int k = 0; k < 5; k++) route[k] = routeDistance(p, k);
    float rail = (before + after) * line(axis, 0.5 * px);
    for (int k = 0; k < 5; k++) rail = max(rail, inner * line(route[k], 0.5 * px));
    colour = mix(colour, INK, 0.16 * rail * drawn);

    float gSplit = across(xSplit);
    for (int i = 0; i < ${PULSES}; i++) {
      vec4 pulse = uPulse[i];
      if (pulse.z <= 0.0) continue;
      int k = int(pulse.y + 0.5);
      vec3 c = deep(light(pulse.y / 4.0));
      // How far behind the head this point is, and how long the streak is,
      // in canvas heights: the streak runs back to where the head was a
      // moment ago, so it stretches when the question is fast and gathers
      // to a point when it is slow.
      float behind = (pulse.x - g) * aspect;
      float span = max((pulse.x - pulse.w) * aspect, 2.0 * px);
      float streak = behind >= 0.0 ? pow(clamp(1.0 - behind / span, 0.0, 1.0), 1.4) : 0.0;
      float head = max(streak, gauss(behind, 2.2 * px)) * pulse.z;
      float hot = gauss(behind, 4.0 * px) * pulse.z;
      float trail = wake(behind) * pulse.z;

      // While it is held in the first slab, every Route it could take glows
      // at its start; only the one it takes carries it on.
      float choosing = gauss((pulse.x - gSplit) * aspect, 0.04) * pulse.z * inner;
      float near = exp(-max(p.x - fanStart, 0.0) / 0.1);
      for (int j = 0; j < 5; j++) {
        if (j == k) continue;
        vec3 cj = deep(light(float(j) / 4.0));
        colour = mix(colour, cj, 0.6 * choosing * near * line(route[j], 0.6 * px));
        colour = mix(colour, cj, 0.14 * choosing * near * gauss(route[j], 0.008));
      }

      // In: a pulse of Ink, its edges dispersed a little, cool above and warm
      // below, by the light it is about to become.
      colour = mix(colour, INK, 0.25 * trail * before * line(axis, 0.5 * px));
      colour = mix(colour, deep(light(0.05)), gauss(p.y - 1.7 * px, 0.8 * px) * 0.6 * head * before);
      colour = mix(colour, deep(light(0.95)), gauss(p.y + 1.7 * px, 0.8 * px) * 0.6 * head * before);
      colour = mix(colour, INK, line(axis, mix(0.75, 1.4, hot) * px) * head * before);

      // Along its Route, which lights in its colour behind it and fades.
      float d = route[k];
      colour = mix(colour, c, 0.85 * trail * inner * line(d, 0.7 * px));
      colour = mix(colour, c, gauss(d, 0.009) * (0.2 + 0.25 * hot) * head * inner);
      colour = mix(colour, mix(c, vec3(1.0), 0.45 * hot), line(d, mix(1.0, 1.8, hot) * px) * head * inner);

      // Out, as its Answer.
      colour = mix(colour, c, 0.85 * trail * after * line(axis, 0.7 * px));
      colour = mix(colour, c, gauss(p.y, 0.009) * (0.2 + 0.25 * hot) * head * after);
      colour = mix(colour, mix(c, vec3(1.0), 0.45 * hot), line(axis, mix(1.0, 1.8, hot) * px) * head * after);
    }

    // Each Route's Steps: one, two or three to a Route, rings of Ink that fill
    // with the Route's colour as a question reaches them, then fade.
    for (int k = 0; k < 5; k++) {
      int steps = k == 2 ? 3 : (k == 1 || k == 3 ? 2 : 1);
      vec3 c = deep(light(float(k) / 4.0));
      for (int s = 0; s < 3; s++) {
        if (s >= steps) break;
        float u = steps == 1 ? 0.5 : (steps == 2 ? 0.4 + 0.2 * float(s) : 0.34 + 0.16 * float(s));
        float x = mix(fanStart, fanEnd, u);
        vec2 q = p - vec2(x, offset(k));
        if (dot(q, q) > 0.0009) continue;
        float gStep = across(x);
        float lit = 0.0;
        for (int i = 0; i < ${PULSES}; i++) {
          if (int(uPulse[i].y + 0.5) != k) continue;
          float behind = (uPulse[i].x - gStep) * aspect;
          lit = max(lit, (behind > 0.0 ? exp(-behind / 0.14) : gauss(behind, 0.012)) * uPulse[i].z);
        }
        float shown = 1.0 - smoothstep(-0.03, 0.0, gStep - reach);
        float r = length(q) - bead;
        float body = 1.0 - smoothstep(-dev, dev, r);
        vec3 beaded = mix(colour, c, exp(-max(r, 0.0) / 0.009) * (1.0 - body) * 0.35 * lit);
        vec3 fill = mix(vec3(1.0), c, lit);
        fill = mix(fill, vec3(1.0), gauss(length(q - vec2(-0.3, 0.3) * bead), 0.3 * bead) * 0.55 * lit);
        beaded = mix(beaded, fill, body);
        beaded = mix(beaded, mix(INK, c, lit), line(abs(r + 0.5 * px), 0.5 * px) * mix(0.32, 0.9, lit));
        colour = mix(colour, beaded, shown);
      }
    }
    return colour;
  }

  // The slab's face, as a rounded box.
  float faceDistance(vec2 q) {
    return roundBox(q, vec2(FACE.x, FACE.y * rise), CORNER);
  }

  // A slab of dichroic glass, standing straight. q is measured from its
  // centre, mirrored so that its inner side, the one the Routes face, is on
  // the right. turn mirrors back to the page.
  //
  // Seen against white, dichroic glass shows the colour it lets through, and
  // the colour it reflects only where it is seen at a glancing angle: round
  // its bevelled edges and down its side. Its thin film is uneven, so those
  // colours pool and drift, and turn with the pointer. The glass shifts what
  // is behind it and squeezes it into its bevels, splitting it into colours
  // there; its far face shows faintly through its near one; and a question
  // passing through lights it from inside, the light running to its ends.
  vec3 slab(vec2 p, vec2 q, float turn, float flash, vec3 tint, float seed) {
    // Keep passing Questions visible without making the whole slab flash.
    flash *= 0.12;
    float h = FACE.y * rise;
    float along = q.y / max(h, 1e-4);
    float film = fbm(vec2(along * 1.4 + seed, uTime * 0.06 + seed)) + 0.25 * along + 0.4 * uGlint;
    float wave = 0.5 + 0.5 * cos(6.2832 * film);
    vec3 passed = deep(light(wave));
    vec3 reflected = deep(light(1.0 - wave));
    // Through the face itself the film is faint: the glass is all but clear.
    vec3 clear = light(wave);

    // The side: the slab's thickness, seen edge-on on its inner side, its
    // ends slanting away as they recede.
    float sx = (q.x - FACE.x) / DEPTH;
    float sideEdge = max(max(-sx * DEPTH, (sx - 1.0) * DEPTH), abs(q.y) - (h - CORNER - 0.35 * DEPTH * clamp(sx, 0.0, 1.0)));
    float face = faceDistance(q);
    float whole = min(face, sideEdge);
    vec3 colour;

    if (face < 0.0) {
      // Through the face, the diagram is shifted; in the bevel it is pulled
      // in from beyond the edge, and splits into colours.
      float depth = clamp(-face / BEVEL, 0.0, 1.0);
      float slope = (1.0 - depth) * (1.0 - depth);
      vec2 e = vec2(0.0005, 0.0);
      vec2 n = normalize(vec2(faceDistance(q + e.xy) - faceDistance(q - e.xy), faceDistance(q + e.yx) - faceDistance(q - e.yx)) + 1e-6);
      vec2 bent = vec2(n.x * turn, n.y) * slope * 0.022;
      vec2 base = p + SHIFT * rise;
      if (slope > 0.002) {
        colour = vec3(scene(base + bent).r, scene(base + 1.25 * bent).g, scene(base + 1.5 * bent).b);
      } else {
        colour = scene(base);
      }
      // The colour it lets through, deepest where the film is thickest.
      float body = smoothstep(0.2, 0.8, fbm(vec2(along * 1.1 - seed, uTime * 0.05 + 3.0)));
      colour *= mix(vec3(1.0), clear, 0.05 + 0.16 * body);
      // The face catches the light along the top of the slab and is darker
      // towards its foot, as a tall pane is under a light above it.
      colour *= 1.0 - 0.05 * smoothstep(0.2, -1.0, along);
      // As the slab settles, one glint runs down its face.
      float sweep = 1.25 - 2.6 * clamp((uIntro - 0.55) / 0.45, 0.0, 1.0);
      colour = mix(colour, vec3(1.0), gauss(along - sweep - 0.06 * q.x / FACE.x, 0.12) * 0.8 * step(uIntro, 0.999));

      // The bevel: dark where the glass turns away, coloured by what it
      // reflects, and lit along its upper edges.
      float lit = max(dot(n, normalize(vec2(-0.35 * turn, 1.0))), 0.0);
      colour = mix(colour, colour * 0.8, slope * (1.0 - lit) * 0.6);
      colour = mix(colour, reflected, slope * slope * 0.55);
      colour = mix(colour, vec3(1.0), smoothstep(0.3, 0.8, slope) * lit * 0.85);
      // A hairline of light just inside the bevel, where it meets the face,
      // brightest along the top and the side the light comes from.
      colour = mix(colour, vec3(1.0), line(abs(face + BEVEL), 0.45 * px) * (0.25 + 0.65 * lit));

      // The far face, seen faintly through the near one.
      vec2 back = q - vec2(DEPTH, -0.004);
      float far = roundBox(back, vec2(FACE.x, h - 0.35 * DEPTH), CORNER);
      colour = mix(colour, INK, line(abs(far), 0.4 * px) * 0.07 * depth);

      // A question passing: it glows where it crosses, and the light it
      // carries runs along the glass to the slab's ends.
      vec2 gq = q / vec2(0.03, 0.045);
      float glow = flash * exp(-dot(gq, gq));
      colour = mix(colour, mix(tint, vec3(1.0), 0.35), glow * 0.55);
      float ends = gauss(abs(q.y) - h + 0.012, 0.016) * flash;
      colour = mix(colour, tint, ends * 0.45 + slope * flash * 0.35);
    } else {
      // The side: the film seen edge-on, the colour it lets through at its
      // most saturated, deepening across the thickness.
      colour = mix(vec3(1.0), passed, 0.4 + 0.45 * sx);
      colour = mix(colour, reflected, 0.25 * smoothstep(0.4, -0.8, along));
      colour *= 1.0 - 0.18 * sx;
      colour = mix(colour, tint, (gauss(abs(q.y) - h + 0.012, 0.02) * 0.6 + 0.25) * flash);
      // The corner where the face meets the side catches the light.
      colour = mix(colour, vec3(1.0), line(sx * DEPTH, 0.6 * px) * 0.9);
    }

    float inside = 1.0 - smoothstep(-dev, dev, whole);
    // A clean edge of Ink, so the glass holds its shape on white.
    float edge = line(abs(whole), 0.45 * px) * mix(0.3, 0.16, smoothstep(-1.0, 1.0, along));
    if (inside < 1.0) colour = mix(scene(p), colour, inside);
    // Outside it, a soft shadow below the light, and the colour the glass
    // lets through cast on the page beyond it.
    if (inside < 1.0) {
      vec2 sq = q - vec2(0.5 * DEPTH + 0.006 * turn, -0.012);
      float shade = roundBox(sq, vec2(FACE.x + 0.5 * DEPTH, h), 0.02);
      colour *= 1.0 - 0.06 * (1.0 - smoothstep(-0.01, 0.035, shade)) * (1.0 - inside) * rise;
      // Light runs left to right, so each slab casts on its right.
      float past = turn > 0.0 ? q.x - FACE.x - DEPTH : -q.x - FACE.x;
      // It gathers into a bright seam just off the glass, as a caustic does.
      float pool = (0.5 * exp(-max(past, 0.0) / 0.018) + gauss(past - 0.006, 0.0025)) * smoothstep(0.0, 0.002, past);
      pool *= 1.0 - smoothstep(h - 0.08, h, abs(q.y));
      colour = mix(colour, passed, pool * (0.12 + 0.3 * flash) * (1.0 - inside) * rise);
    }
    return mix(colour, INK, edge);
  }

  void main() {
    aspect = uSize.x / uSize.y;
    vec2 p = (gl_FragCoord.xy - 0.5 * uSize) / uSize.y;
    dev = 1.0 / uSize.y;
    px = uRatio * dev;
    xSplit = -${EDGE} * aspect;
    xMerge = ${EDGE} * aspect;
    fanStart = xSplit + FACE.x + DEPTH;
    fanEnd = xMerge - FACE.x - DEPTH;
    bead = max(0.0062, 3.0 * px);
    spread = min(0.12, 0.3 * (fanEnd - fanStart) / 2.0);

    // Drawing in: the lines run out from the left, then the slabs rise.
    float ease = 1.0 - pow(2.0, -10.0 * clamp(uIntro / 0.7, 0.0, 1.0));
    reach = 1.1 * ease;
    float r = clamp((uIntro - 0.25) / 0.75, 0.0, 1.0);
    rise = 1.0 - pow(1.0 - r, 4.0);

    float splitFlash = 0.0;
    float mergeFlash = 0.0;
    vec3 splitTint = vec3(1.0);
    vec3 mergeTint = vec3(1.0);
    for (int i = 0; i < ${PULSES}; i++) {
      vec4 pulse = uPulse[i];
      if (pulse.z <= 0.0) continue;
      vec3 c = deep(light(pulse.y / 4.0));
      float s = gauss((pulse.x - across(xSplit)) * aspect, 0.035) * pulse.z;
      if (s > splitFlash) {
        splitFlash = s;
        splitTint = c;
      }
      float m = gauss((pulse.x - across(xMerge)) * aspect, 0.035) * pulse.z;
      if (m > mergeFlash) {
        mergeFlash = m;
        mergeTint = c;
      }
    }

    // Only pixels near a slab pay for the glass.
    vec3 colour;
    bool left = p.x < 0.0;
    float turn = left ? 1.0 : -1.0;
    vec2 q = p - vec2(left ? xSplit : xMerge, 0.0);
    q.x *= turn;
    if (rise > 0.0 && abs(q.x) < FACE.x + DEPTH + 0.12 && abs(q.y) < FACE.y * rise + 0.05) {
      colour = left ? slab(p, q, turn, splitFlash, splitTint, 0.0) : slab(p, q, turn, mergeFlash, mergeTint, 2.1);
    } else {
      colour = scene(p);
    }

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
    ratio: at("uRatio"),
    time: at("uTime"),
    glint: at("uGlint"),
    intro: at("uIntro"),
    pulse: at("uPulse"),
  };
  gl.uniform3fv(at("uLight"), readLight());

  const phone = matchMedia("(max-width: 767px), (pointer: coarse)").matches;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let clock = 0;
  let tilt = 0;
  let pointer = 0;
  let ratio = 1;
  const pulses = new Float32Array(PULSES * 4);

  // Which questions are in flight at a moment, worked out from the clock
  // alone, so the stream has no state and the Still is just one moment of it.
  // The live stream starts empty: its first question sets off as the Prism
  // finishes drawing in.
  function requests(seconds: number, fromStart: boolean) {
    pulses.fill(0);
    let slot = 0;
    const longest = TRAVEL * 1.2;
    const firstCycle = Math.floor((seconds - longest) / CYCLE);
    const lastCycle = Math.floor(seconds / CYCLE);
    for (let cycle = firstCycle; cycle <= lastCycle; cycle++) {
      for (const [offset, route] of ARRIVALS) {
        if (slot >= PULSES) break;
        const arrival = cycle * CYCLE + offset;
        if ((fromStart && arrival < 0) || arrival > seconds) continue;
        const t = (seconds - arrival) / (TRAVEL * (1 + 0.06 * Math.abs(route - 2)));
        if (t > 1) continue;
        pulses.set([journey(t), route, Math.min(t / 0.05, 1), journey(t - LAG)], slot * 4);
        slot++;
      }
    }
  }

  function draw() {
    const still = reduced.matches;
    const seconds = still ? STILL : clock;
    requests(still ? seconds : seconds - INTRO, !still);
    gl!.viewport(0, 0, canvas.width, canvas.height);
    gl!.uniform2f(u.size, canvas.width, canvas.height);
    gl!.uniform1f(u.ratio, ratio);
    gl!.uniform1f(u.time, seconds);
    gl!.uniform1f(u.glint, 0.6 * Math.sin(seconds * 0.35) + tilt);
    gl!.uniform1f(u.intro, still ? 1 : Math.min(seconds / INTRO, 1));
    gl!.uniform4fv(u.pulse, pulses);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
  }

  // Drawn at the screen's own density, up to three, unless that would cost
  // more than about two million pixels a frame.
  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    ratio = Math.min(devicePixelRatio, 3, Math.sqrt(2.2e6 / Math.max(w * h, 1)));
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    // Resizing clears the canvas, so draw again at once rather than next frame.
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
