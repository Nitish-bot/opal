// The Stone: one live, cut, clear stone in the Hero. A Beam enters it white,
// with every Outcome still possible, and leaves as one band of Light: the Answer.
//
// Light inside the Stone is ray traced against its own facets, after
// N8Programs' MeshRefractionMaterial in drei. Its fire and the studio it
// reflects are drawn only from Ink, white and the Light gradient.
import {
  BackSide,
  BoxGeometry,
  BufferGeometry,
  CubeCamera,
  Float32BufferAttribute,
  Group,
  HalfFloatType,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  UnsignedByteType,
  Vector2,
  Vector3,
  WebGLCubeRenderTarget,
  WebGLRenderer,
  type CubeTexture,
} from "three";
import { MeshBVH, MeshBVHUniformStruct, SAH, shaderIntersectFunction, shaderStructs } from "three-mesh-bvh";
import { gradient, readLight } from "./light";

// The Beam runs level through the Stone's centre.
const BEAM_LENGTH = 12;

// A frame that shows the fire well, for the Still.
const STILL_TIME = 4.2;

const stoneVertex = /* glsl */ `
  uniform mat4 viewMatrixInverse;
  varying vec3 vWorld;
  varying vec3 vObject;
  varying vec3 vNormal;
  varying mat4 vModelInverse;

  void main() {
    vObject = position;
    vModelInverse = inverse(modelMatrix);
    vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
    vNormal = normalize((viewMatrixInverse * vec4(normalMatrix * normal, 0.0)).xyz);
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;

const stoneFragment = /* glsl */ `
  precision highp isampler2D;
  precision highp usampler2D;
  ${gradient}
  ${shaderStructs}
  ${shaderIntersectFunction}

  uniform BVH bvh;
  uniform samplerCube envMap;
  uniform vec3 uAnswer;
  uniform float ior;
  uniform float spread;
  uniform float uTime;
  uniform float uTint;
  uniform float uExit;
  uniform vec3 uStepAt[2];
  uniform float uStep[2];
  uniform vec2 resolution;
  uniform vec2 uOffset;
  uniform mat4 modelMatrix;
  uniform mat4 viewMatrixInverse;
  uniform mat4 projectionMatrixInverse;
  varying vec3 vWorld;
  varying vec3 vObject;
  varying vec3 vNormal;
  varying mat4 vModelInverse;

  // Follows a ray into the Stone, bouncing off its facets until it can leave.
  vec3 trace(vec3 direction, vec3 normal, float eta) {
    vec3 ray = refract(direction, normal, 1.0 / eta);
    vec3 origin = (vModelInverse * vec4(vWorld + ray * 0.001, 1.0)).xyz;
    ray = normalize((vModelInverse * vec4(ray, 0.0)).xyz);
    for (int i = 0; i < BOUNCES; i++) {
      uvec4 face = uvec4(0u);
      vec3 faceNormal = vec3(0.0, 0.0, 1.0);
      vec3 barycoord = vec3(0.0);
      float side = 1.0;
      float dist = 0.0;
      bvhIntersectFirstHit(bvh, origin, ray, face, faceNormal, barycoord, side, dist);
      vec3 hit = origin + ray * max(dist - 0.001, 0.0);
      vec3 out_ = refract(ray, faceNormal, eta);
      if (length(out_) != 0.0) {
        ray = out_;
        break;
      }
      ray = reflect(ray, faceNormal);
      origin = hit + ray * 0.01;
    }
    return normalize((modelMatrix * vec4(ray, 0.0)).xyz);
  }

  // Samples the studio with the mip level of a ray that never bent, so facet
  // edges don't sparkle with aliasing.
  vec3 studio(vec3 direction, vec3 steady) {
    return textureGrad(envMap, direction, dFdx(steady), dFdy(steady)).rgb;
  }

  void main() {
    vec2 uv = (gl_FragCoord.xy - uOffset) / resolution;
    vec3 steady = (projectionMatrixInverse * vec4(uv * 2.0 - 1.0, 0.0, 1.0)).xyz;
    steady = normalize((viewMatrixInverse * vec4(steady, 0.0)).xyz);
    vec3 view = normalize(vWorld - cameraPosition);
    vec3 normal = normalize(vNormal);

    // Fire: rays split by how far they bend, each band coloured by Light.
    // Where they agree the Stone stays white; where they part, Light shows.
    vec3 low = trace(view, normal, ior * (1.0 - spread));
    vec3 high = trace(view, normal, ior * (1.0 + spread));
    vec3 sum = vec3(0.0);
    vec3 weight = vec3(0.0);
    for (int k = 0; k < SAMPLES; k++) {
      float t = (float(k) + 0.5) / float(SAMPLES);
      vec3 band = light(t);
      sum += min(studio(normalize(mix(low, high, t)), steady), vec3(1.0)) * band;
      weight += band;
    }
    vec3 colour = sum / weight;
    // Lift the fire's colour along its own hue, so Light reads against white.
    float luma = dot(colour, vec3(0.299, 0.587, 0.114));
    colour = max(mix(vec3(luma), colour, 1.7), 0.0);
    // Once the Answer is settled, the fire leans to its colour.
    colour = mix(colour, colour * (0.45 + 0.7 * uAnswer), uTint);

    // The surface reflects the studio too, most at grazing angles.
    float fresnel = 0.17 + 0.83 * pow(1.0 - max(dot(-view, normal), 0.0), 5.0);
    colour = mix(colour, studio(reflect(view, normal), steady), fresnel);

    // The Answer's band of Light, where the Beam leaves the Stone.
    vec2 exit = vWorld.xy - vec2(0.9, 0.0);
    colour = mix(colour, uAnswer, exp(-dot(exit, exit) * 7.0) * uExit);

    // A Step glows on its Facets: the Panel shimmers with every band of
    // Light as it weighs the Outcomes, the Review holds the Answer's colour.
    vec3 weighing = light(fract(dot(vObject, vec3(1.3, 0.7, 0.4)) + uTime * 0.35));
    for (int i = 0; i < 2; i++) {
      vec3 d = vObject - uStepAt[i];
      float glow = exp(-dot(d, d) * 4.0) * uStep[i];
      colour = mix(colour, i == 0 ? weighing : uAnswer, glow * 0.85);
    }

    gl_FragColor = vec4(min(colour, 1.0), 1.0);
  }
`;

const studioFragment = /* glsl */ `
  varying vec3 vDirection;

  void main() {
    float y = normalize(vDirection).y;
    vec3 ink = vec3(0.047, 0.047, 0.063);
    vec3 colour = mix(vec3(0.3), vec3(1.0), smoothstep(0.35, 0.8, y));
    colour = mix(colour, ink, 1.0 - smoothstep(-0.7, -0.1, y));
    gl_FragColor = vec4(colour, 1.0);
  }
`;

const studioVertex = /* glsl */ `
  varying vec3 vDirection;

  void main() {
    vDirection = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const groundVertex = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// The Stone's soft shadow, tightening as it floats lower.
const groundFragment = /* glsl */ `
  uniform float uLift;
  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * vec2(6.0, 4.0) * vec2(1.0, 1.6);
    float shadow = exp(-dot(p, p) * (1.6 + uLift)) * (0.22 - uLift * 0.1);
    gl_FragColor = vec4(0.047, 0.047, 0.063, shadow);
  }
`;

const beamVertex = groundVertex;

const beamFragment = /* glsl */ `
  ${gradient}
  uniform float uTime;
  uniform vec3 uAnswer;
  uniform vec2 uSize;
  uniform vec2 uOffset;
  uniform bool uLeaving;
  uniform float uStrength;
  varying vec2 vUv;

  void main() {
    float across = (vUv.y - 0.5) * 2.0;
    float x = (gl_FragCoord.x - uOffset.x) / uSize.x;
    if (uLeaving) {
      // One band of Light: the Answer.
      float core = exp(-across * across * 40.0);
      float halo = exp(-across * across * 6.0);
      float fade = smoothstep(0.0, 0.03, vUv.x) * (1.0 - smoothstep(0.7, 1.0, x));
      vec3 colour = mix(uAnswer, vec3(1.0), core * 0.35);
      gl_FragColor = vec4(colour, (halo * 0.55 + core * 0.9) * fade * uStrength);
    } else {
      // White light, a hairline with every band of Light still in it.
      float core = exp(-across * across * 400.0);
      float edge = exp(-across * across * 60.0);
      float fade = smoothstep(0.0, 0.3, x) * (1.0 - smoothstep(0.97, 1.0, vUv.x));
      vec3 fringe = light(fract(vUv.x * 3.0 - uTime * 0.12 + across));
      vec3 colour = mix(fringe, vec3(1.0), core);
      gl_FragColor = vec4(colour, (edge * 0.95 + core) * fade * uStrength);
    }
  }
`;

// A brilliant cut, stretched into an oval: an octagonal table, star, kite
// and upper girdle facets on the crown, and lower girdle and main facets
// meeting at the culet.
function cutGeometry() {
  const at = (radius: number, angle: number, y: number) =>
    new Vector3(Math.cos(angle) * radius * 1.22, y, Math.sin(angle) * radius);
  const step = Math.PI / 8;
  const table = (i: number) => at(0.56, i * 2 * step, 0.34);
  const star = (i: number) => at(0.8, (i * 2 + 1) * step, 0.2);
  const girdle = (j: number) => at(1, j * step, 0);
  const lower = (i: number) => at(0.3, i * 2 * step, -0.64);
  const culet = new Vector3(0, -0.86, 0);
  const top = new Vector3(0, 0.34, 0);

  const faces: Vector3[][] = [];
  for (let i = 0; i < 8; i++) {
    faces.push([top, table(i), table(i + 1)]);
    faces.push([table(i), table(i + 1), star(i)]);
    faces.push([table(i), star(i - 1), girdle(2 * i)], [table(i), girdle(2 * i), star(i)]);
    faces.push([star(i), girdle(2 * i), girdle(2 * i + 1)], [star(i), girdle(2 * i + 1), girdle(2 * i + 2)]);
    faces.push([girdle(2 * i), girdle(2 * i + 1), lower(i)]);
    faces.push([girdle(2 * i + 1), lower(i + 1), lower(i)]);
    faces.push([girdle(2 * i + 1), girdle(2 * i + 2), lower(i + 1)]);
    faces.push([lower(i), lower(i + 1), culet]);
  }

  // Wind every face outwards; the cut is convex.
  const positions: number[] = [];
  const edge1 = new Vector3();
  const edge2 = new Vector3();
  for (const [a, b, c] of faces) {
    const normal = edge1.subVectors(b, a).cross(edge2.subVectors(c, a));
    const centre = a.clone().add(b).add(c);
    const [p, q, r] = normal.dot(centre) < 0 ? [a, c, b] : [a, b, c];
    positions.push(p.x, p.y, p.z, q.x, q.y, q.z, r.x, r.y, r.z);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

// The studio the Stone reflects: white above, Ink below, softboxes, and a
// few panels of Light. Rendered once into a cube map.
function studio(renderer: WebGLRenderer, light: Vector3[], size: number): CubeTexture {
  const scene = new Scene();
  scene.add(
    new Mesh(
      new SphereGeometry(10, 32, 16),
      new ShaderMaterial({ vertexShader: studioVertex, fragmentShader: studioFragment, side: BackSide }),
    ),
  );
  const box = (w: number, h: number, colour: Vector3, position: [number, number, number]) => {
    const mesh = new Mesh(new BoxGeometry(w, h, 0.1), new MeshBasicMaterial());
    mesh.material.color.setRGB(colour.x, colour.y, colour.z);
    mesh.position.set(...position);
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
  };
  // A ring of alternating white and Ink cards, as jewellers light a stone on
  // white, gives the facets crisp edges; a softbox above lights the table.
  const white = new Vector3(3, 3, 3);
  const ink = new Vector3(0.047, 0.047, 0.063);
  box(7, 1.4, white, [0, 6, 0.5]);
  box(2.4, 2.4, ink, [0, 2.5, 6.5]);
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    box(2.6, 5, i % 2 ? ink : white, [Math.cos(angle) * 6, 0.8, Math.sin(angle) * 6]);
  }
  // Small bright lamps: as their light splits, they flash as fire.
  for (let i = 0; i < 14; i++) {
    const angle = i * 2.39996;
    box(0.22, 0.22, new Vector3(6, 6, 6), [Math.cos(angle) * 5.6, -0.6 + ((i * 7) % 11) * 0.28, Math.sin(angle) * 5.6]);
  }
  light.forEach((colour, i) => {
    const angle = (i / 5) * Math.PI * 2 + 0.3;
    box(1.6, 1.2, colour.clone().multiplyScalar(1.4), [Math.cos(angle) * 5, -2.2, Math.sin(angle) * 5]);
  });

  // Half floats keep the bright lamps above white; a GPU that can't render
  // them gets an 8-bit studio, a little dimmer, rather than an empty one.
  const floats = renderer.extensions.has("EXT_color_buffer_half_float") || renderer.extensions.has("EXT_color_buffer_float");
  const type = floats ? HalfFloatType : UnsignedByteType;
  const target = new WebGLCubeRenderTarget(size, { type, generateMipmaps: true, minFilter: LinearMipmapLinearFilter });
  new CubeCamera(0.1, 20, target).update(renderer, scene);
  return target.texture;
}

function beamMesh(direction: Vector2, leaving: boolean, uniforms: object) {
  const material = new ShaderMaterial({
    vertexShader: beamVertex,
    fragmentShader: beamFragment,
    uniforms: { ...uniforms, uLeaving: { value: leaving }, uStrength: { value: 1 } },
    transparent: true,
    depthWrite: false,
  });
  const mesh = new Mesh(new PlaneGeometry(BEAM_LENGTH, leaving ? 0.36 : 0.3), material);
  const side = leaving ? 1 : -1;
  mesh.position.set((direction.x * BEAM_LENGTH * side) / 2, (direction.y * BEAM_LENGTH * side) / 2, 0);
  mesh.rotation.z = Math.atan2(direction.y, direction.x);
  return mesh;
}

// Builds the Stone, its shadow and the Beam into one scene. The Hero mounts
// it as it is; the Stone options also drive the uniforms it returns.
export function createStone(renderer: WebGLRenderer, lite: boolean) {
  const light = readLight();
  const answer = { value: light[2].clone() };
  const time = { value: STILL_TIME };
  // The drawing-buffer size and corner of the view the Stone is drawn in.
  const size = { value: new Vector2() };
  const offset = { value: new Vector2() };
  const shared = { uLight: { value: light }, uTime: time, uAnswer: answer, uSize: size, uOffset: offset };

  const scene = new Scene();
  const camera = new PerspectiveCamera(26, 1, 0.1, 50);

  const geometry = cutGeometry();
  const bvh = new MeshBVHUniformStruct();
  bvh.updateFrom(new MeshBVH(geometry, { strategy: SAH, maxLeafSize: 1 }));
  const viewMatrixInverse = { value: new Matrix4() };
  const projectionMatrixInverse = { value: new Matrix4() };
  const uniforms = {
    uLight: shared.uLight,
    uAnswer: answer,
    uTime: time,
    bvh: { value: bvh },
    envMap: { value: studio(renderer, light, lite ? 128 : 256) },
    ior: { value: 2.4 },
    spread: { value: 0.03 },
    uTint: { value: 0 },
    uExit: { value: 0.4 },
    uStepAt: { value: [new Vector3(), new Vector3()] },
    uStep: { value: [0, 0] },
    resolution: size,
    uOffset: offset,
    viewMatrixInverse,
    projectionMatrixInverse,
  };
  const stone = new Mesh(
    geometry,
    new ShaderMaterial({
      vertexShader: stoneVertex,
      fragmentShader: stoneFragment,
      defines: { BOUNCES: lite ? 3 : 4, SAMPLES: lite ? 4 : 7 },
      uniforms,
    }),
  );
  const holder = new Group();
  holder.add(stone);

  const lift = { value: 0 };
  const ground = new Mesh(
    new PlaneGeometry(6, 4),
    new ShaderMaterial({
      vertexShader: groundVertex,
      fragmentShader: groundFragment,
      uniforms: { uLift: lift },
      transparent: true,
      depthWrite: false,
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -1.25;

  const entering = beamMesh(new Vector2(1, 0), false, shared);
  const leaving = beamMesh(new Vector2(1, 0), true, shared);
  scene.add(holder, ground, entering, leaving);

  // Fits the Stone to a view of this aspect, leaving room either side for the Beam.
  function fit(aspect: number) {
    camera.aspect = aspect;
    const span = Math.max(2.5 / 0.62 / aspect, 2.1 / 0.8);
    const distance = span / (2 * Math.tan((camera.fov * Math.PI) / 360));
    camera.position.set(0, distance * 0.28, distance);
    camera.lookAt(0, -0.15, 0);
    camera.updateProjectionMatrix();
  }

  function render(seconds: number) {
    time.value = seconds;
    camera.updateMatrixWorld();
    viewMatrixInverse.value.copy(camera.matrixWorld);
    projectionMatrixInverse.value.copy(camera.projectionMatrixInverse);
    renderer.render(scene, camera);
  }

  return {
    scene,
    camera,
    stone,
    holder,
    light,
    uniforms,
    size,
    offset,
    lift,
    beams: { entering: entering.material.uniforms.uStrength, leaving: leaving.material.uniforms.uStrength },
    fit,
    render,
  };
}

export function mount(root: HTMLElement) {
  const canvas = root.querySelector("canvas")!;
  const lite = matchMedia("(max-width: 767px), (pointer: coarse)").matches;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, lite ? 1.5 : 2));
  // A GPU that rejects the shaders, or loses the context, draws nothing, so
  // stop drawing and show the Stand-in.
  let failed = false;
  let frame = 0;
  function fail() {
    failed = true;
    cancelAnimationFrame(frame);
    root.dataset.state = "stand-in";
  }
  renderer.debug.onShaderError = fail;

  const { holder, lift, size, fit, render } = createStone(renderer, lite);

  function resize() {
    const { width, height } = root.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    renderer.getDrawingBufferSize(size.value);
    fit(width / height);
  }

  const pointer = new Vector2();
  const tilt = new Vector2();
  if (!lite) {
    addEventListener("pointermove", (event) => {
      pointer.set(event.clientX / innerWidth - 0.5, event.clientY / innerHeight - 0.5);
    });
  }

  function draw(seconds: number) {
    // The Still keeps one pose, whatever the pointer does.
    if (reduced.matches) tilt.set(0, 0);
    else tilt.lerp(pointer, 0.05);
    // The Stone floats and turns slowly, so its facets catch the studio.
    const bob = Math.sin(seconds * 0.8) * 0.05;
    lift.value = bob;
    holder.position.y = bob;
    holder.rotation.set(0.62 + tilt.y * 0.3, seconds * 0.22 + tilt.x * 0.8, 0.08);
    render(seconds);
  }

  let visible = true;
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
    if (reduced.matches && !failed) draw(STILL_TIME);
  }).observe(root);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(root);
  document.addEventListener("visibilitychange", update);
  reduced.addEventListener("change", update);
  canvas.addEventListener("webglcontextlost", fail);

  resize();
  update();
}
