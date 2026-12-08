// The Stone: one live opal in the Hero. A Beam enters it white, with every
// Outcome still possible, and leaves as one band of Light: the Answer.
import {
  Group,
  LatheGeometry,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";

const LIGHT = ["cyan", "sky", "lilac", "pink", "peach"];

// The Beam bends where it meets the Answer's Facet, at the Stone's centre.
const BEAM_IN = new Vector2(1, -0.2).normalize();
const BEAM_OUT = new Vector2(1, 0.08).normalize();
const BEAM_LENGTH = 12;

// A frame that shows the play of colour well, for the Still.
const STILL_TIME = 7.4;

const shared = /* glsl */ `
  uniform vec3 uLight[5];
  uniform float uTime;

  // The Light gradient, from cyan at 0 to peach at 1. Every colour drawn
  // comes from here, so nothing falls outside it.
  vec3 light(float t) {
    t = clamp(t, 0.0, 1.0) * 4.0;
    int i = int(min(floor(t), 3.0));
    return mix(uLight[i], uLight[i + 1], smoothstep(0.0, 1.0, t - float(i)));
  }

  // Runs along the gradient and back, so colours never jump from peach to cyan.
  float bounce(float t) {
    return abs(fract(t * 0.5) * 2.0 - 1.0);
  }
`;

const stoneVertex = /* glsl */ `
  varying vec3 vWorld;
  varying vec3 vLocal;

  void main() {
    vLocal = position;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const stoneFragment = /* glsl */ `
  ${shared}
  uniform vec3 uAnswer;
  uniform vec2 uIn;
  uniform vec2 uOut;
  varying vec3 vWorld;
  varying vec3 vLocal;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1) * 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  // Simplex noise by Ian McEwan and Ashima Arts (MIT), for organic patches.
  vec4 permute(vec4 x) {
    return mod(((x * 34.0) + 10.0) * x, 289.0);
  }

  float noise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    vec3 i = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - 0.5;
    i = mod(i, 289.0);
    vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0))
      + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    vec4 j = p - 49.0 * floor(p / 49.0);
    vec4 x_ = floor(j / 7.0);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = (x_ * 2.0 + 0.5) / 7.0 - 1.0;
    vec4 y = (y_ * 2.0 + 0.5) / 7.0 - 1.0;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = inversesqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x;
    p1 *= norm.y;
    p2 *= norm.z;
    p3 *= norm.w;
    vec4 m = max(0.5 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 0.5 + 52.5 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }

  float fbm(vec3 p) {
    return 0.55 * noise(p) + 0.3 * noise(p * 2.03 + 1.7) + 0.15 * noise(p * 4.01 + 3.1);
  }

  // How brightly the Beam, seen through the Stone, lights the point p.
  float beam(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a;
    vec2 ba = b - a;
    float d = length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
    return exp(-d * d * 30.0);
  }

  void main() {
    // Flat normals, so every facet catches the light on its own.
    vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
    vec3 nLocal = normalize(cross(dFdx(vLocal), dFdy(vLocal)));
    vec3 v = normalize(cameraPosition - vWorld);
    float facing = max(dot(n, v), 0.0);
    float facet = hash(floor(nLocal * 6.0 + 0.5));

    // Play of colour: patches of Light that shift as the Stone turns.
    vec3 p = vLocal * 1.3;
    float hue = fbm(p + vec3(0.0, 0.0, uTime * 0.04)) * 1.6
      + facing * 1.3 + facet * 0.35 + dot(nLocal, vec3(0.4, 0.6, 0.2));
    float patches = smoothstep(0.4, 0.62, fbm(p * 1.6 + 11.0 + uTime * 0.02));
    vec3 colour = mix(vec3(0.98, 0.985, 1.0), light(bounce(hue)), 0.35 + 0.6 * patches);

    vec3 key = normalize(vec3(-0.45, 0.85, 0.6));
    colour *= (0.84 + 0.16 * dot(n, key)) * (0.93 + 0.07 * facet);

    // Deeper Light at the edges gives the Stone its outline on a white page.
    vec3 deep = pow(light(bounce(hue + 0.6)), vec3(1.9));
    colour = mix(colour, deep, pow(1.0 - facing, 2.2) * 0.7);

    vec3 r = reflect(-v, n);
    float glint = pow(max(dot(r, key), 0.0), 90.0)
      + 0.6 * pow(max(dot(r, normalize(vec3(0.75, 0.25, 0.65))), 0.0), 60.0)
      + smoothstep(0.7, 0.98, r.y) * 0.2;
    colour += glint;

    // The Beam inside: white as it enters, the Answer's band as it leaves.
    vec2 q = vWorld.xy;
    float pulse = 0.75 + 0.25 * sin(q.x * 9.0 - uTime * 3.0);
    colour = mix(colour, vec3(1.0), beam(q, -uIn * 1.3, vec2(0.0)) * 0.35);
    colour = mix(colour, uAnswer, beam(q, vec2(0.0), uOut * 1.3) * 0.45 * pulse);

    gl_FragColor = vec4(min(colour, 1.0), 1.0);
  }
`;

const beamVertex = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const beamFragment = /* glsl */ `
  ${shared}
  uniform vec3 uAnswer;
  uniform vec2 uSize;
  uniform bool uLeaving;
  varying vec2 vUv;

  void main() {
    float across = (vUv.y - 0.5) * 2.0;
    float core = exp(-across * across * 90.0);
    float halo = exp(-across * across * 10.0);
    float x = gl_FragCoord.x / uSize.x;

    if (uLeaving) {
      float flow = 0.8 + 0.2 * sin(vUv.x * 70.0 - uTime * 4.0);
      vec3 colour = mix(uAnswer, vec3(1.0), core * 0.6);
      gl_FragColor = vec4(colour, (halo * flow + core * 0.8) * (1.0 - smoothstep(0.62, 1.0, x)));
    } else {
      // White at its core, with every band of Light still in it.
      vec3 fringe = light(bounce(vUv.x * 7.0 - uTime * 0.25 + across * 0.8));
      vec3 colour = mix(fringe, vec3(1.0), core);
      gl_FragColor = vec4(colour, (halo * 0.9 + core) * smoothstep(0.0, 0.35, x));
    }
  }
`;

function readLight(): Vector3[] {
  const style = getComputedStyle(document.documentElement);
  return LIGHT.map((name) => {
    const hex = parseInt(style.getPropertyValue(`--light-${name}`).trim().slice(1), 16);
    return new Vector3((hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);
  });
}

// A faceted cabochon: a domed crown over a shallow base, flattened into an oval.
function stoneGeometry(segments: number) {
  const profile: Vector2[] = [];
  for (let i = 0; i <= 3; i++) {
    const angle = (i / 3) * (Math.PI / 2);
    profile.push(new Vector2(Math.sin(angle), -0.04 - 0.38 * Math.cos(angle)));
  }
  for (let i = 0; i <= 6; i++) {
    const angle = (i / 6) * (Math.PI / 2);
    profile.push(new Vector2(Math.cos(angle), 0.04 + 0.7 * Math.sin(angle) ** 0.85));
  }
  return new LatheGeometry(profile, segments).scale(1.18, 1, 0.86);
}

function beamMesh(direction: Vector2, leaving: boolean, uniforms: object) {
  const material = new ShaderMaterial({
    vertexShader: beamVertex,
    fragmentShader: beamFragment,
    uniforms: { ...uniforms, uLeaving: { value: leaving } },
    transparent: true,
    depthWrite: false,
  });
  const mesh = new Mesh(new PlaneGeometry(BEAM_LENGTH, 0.5), material);
  const side = leaving ? 1 : -1;
  mesh.position.set((direction.x * BEAM_LENGTH * side) / 2, (direction.y * BEAM_LENGTH * side) / 2, 0);
  mesh.rotation.z = Math.atan2(direction.y, direction.x);
  return mesh;
}

export function mount(root: HTMLElement) {
  const canvas = root.querySelector("canvas")!;
  const lite = matchMedia("(max-width: 767px), (pointer: coarse)").matches;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, lite ? 1.5 : 2));
  // A GPU that rejects the shaders would draw nothing, so show the Stand-in.
  let failed = false;
  renderer.debug.onShaderError = () => {
    failed = true;
    root.dataset.state = "stand-in";
  };

  const light = readLight();
  const time = { value: STILL_TIME };
  const size = { value: new Vector2() };
  const shared = { uLight: { value: light }, uTime: time, uAnswer: { value: light[2] }, uSize: size };

  const scene = new Scene();
  const camera = new PerspectiveCamera(28, 1, 0.1, 50);

  const stone = new Mesh(
    stoneGeometry(lite ? 18 : 26),
    new ShaderMaterial({
      vertexShader: stoneVertex,
      fragmentShader: stoneFragment,
      uniforms: { ...shared, uIn: { value: BEAM_IN }, uOut: { value: BEAM_OUT } },
    }),
  );
  const holder = new Group();
  holder.add(stone);
  scene.add(holder, beamMesh(BEAM_IN, false, shared), beamMesh(BEAM_OUT, true, shared));

  // Fit the Stone to about half the canvas, whatever its shape.
  function resize() {
    const { width, height } = root.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    renderer.getDrawingBufferSize(size.value);
    camera.aspect = width / height;
    const fit = Math.max(2.4 / 0.6 / camera.aspect, 2.4 / 0.72);
    camera.position.set(0, 0.25, fit / (2 * Math.tan((camera.fov * Math.PI) / 360)));
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }

  const pointer = new Vector2();
  const tilt = new Vector2();
  if (!lite) {
    addEventListener("pointermove", (event) => {
      pointer.set(event.clientX / innerWidth - 0.5, event.clientY / innerHeight - 0.5);
    });
  }

  function draw(seconds: number) {
    time.value = seconds;
    tilt.lerp(pointer, 0.05);
    // The Stone rocks gently, crown towards the viewer, so its colours play.
    holder.rotation.set(
      1.34 + Math.sin(seconds * 0.37) * 0.14 + tilt.y * 0.3,
      Math.sin(seconds * 0.23) * 0.45 + tilt.x * 0.6,
      -0.12 + Math.sin(seconds * 0.17) * 0.06,
    );
    renderer.render(scene, camera);
  }

  let visible = true;
  let frame = 0;
  let last = 0;
  const start = performance.now() - STILL_TIME * 1000;

  function loop(now: number) {
    frame = requestAnimationFrame(loop);
    // Phones draw at 30 frames a second.
    if (lite && now - last < 32) return;
    last = now;
    draw((now - start) / 1000);
  }

  function update() {
    cancelAnimationFrame(frame);
    if (failed) return;
    if (reduced.matches) {
      draw(STILL_TIME);
      if (!failed) root.dataset.state = "still";
    } else {
      if (visible && !document.hidden) frame = requestAnimationFrame(loop);
      root.dataset.state = "live";
    }
  }

  new ResizeObserver(() => {
    resize();
    if (reduced.matches) draw(STILL_TIME);
  }).observe(root);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(root);
  document.addEventListener("visibilitychange", update);
  reduced.addEventListener("change", update);
  canvas.addEventListener("webglcontextlost", () => {
    cancelAnimationFrame(frame);
    root.dataset.state = "stand-in";
  });

  resize();
  update();
}
