// Option 4: a real opal, milky with play-of-colour, and no Beam. Every
// Outcome shows as cells of Light that flash as the stone turns; the Answer
// is the moment they all settle into one band. A Step is a zone of the opal:
// the Panel's half weighs the Outcomes, the Review's half then takes the
// Answer and holds it.
//
// Play-of-colour follows how GIA describes it: tiny cells of colour, each
// flashing at its own viewing angle as the stone moves.
import { Group, Mesh, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, SphereGeometry, Vector3 } from "three";
import { gradient, readLight } from "../light";
import { stageRenderer } from "../prototype/gl";
import type { Mount } from "../prototype/story";

const vertex = /* glsl */ `
  varying vec3 vObject;
  varying vec3 vWorld;
  varying vec3 vNormal;

  void main() {
    vObject = position;
    vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;

const fragment = /* glsl */ `
  ${gradient}
  uniform float uTime;
  uniform float uSpread;
  uniform float uSettle;
  uniform float uLock;
  uniform float uRoutes;
  uniform vec3 uAnswer;
  uniform vec2 uStep;
  varying vec3 vObject;
  varying vec3 vWorld;
  varying vec3 vNormal;

  const vec3 INK = vec3(0.047, 0.047, 0.063);

  vec3 hash3(vec3 p) {
    p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)));
    return fract(sin(p) * 43758.5453);
  }

  // The cell this point sits in: its random seed and how close its edge is.
  vec4 cells(vec3 p) {
    vec3 cell = floor(p);
    float nearest = 8.0;
    float second = 8.0;
    vec3 seed = vec3(0.0);
    for (int x = -1; x <= 1; x++)
    for (int y = -1; y <= 1; y++)
    for (int z = -1; z <= 1; z++) {
      vec3 c = cell + vec3(x, y, z);
      vec3 h = hash3(c);
      float d = length(c + h - p);
      if (d < nearest) {
        second = nearest;
        nearest = d;
        seed = h;
      } else if (d < second) {
        second = d;
      }
    }
    return vec4(seed, second - nearest);
  }

  void main() {
    vec3 view = normalize(cameraPosition - vWorld);
    vec3 normal = normalize(vNormal);
    float facing = max(dot(normal, view), 0.0);
    float rim = pow(1.0 - facing, 2.5);

    // A milky body, cooler and greyer at its thin edges so it reads on white.
    vec3 colour = mix(vec3(0.975, 0.978, 0.99), vec3(0.83, 0.86, 0.92), rim);

    // In Routes the Panel's half weighs the Outcomes and the Review's half
    // waits, then takes the Answer.
    float panelHalf = 1.0 - smoothstep(-0.25, 0.25, vObject.x);
    float spread = uSpread * mix(1.0, panelHalf, uRoutes);
    float settle = uSettle * mix(1.0, mix(1.0, max(uStep.y, uLock), 1.0 - panelHalf), uRoutes);

    // Play-of-colour: small soft patches, each flashing when the light off it
    // meets the eye. A deeper layer of larger patches gives the stone depth.
    vec3 warp = vObject * 5.5 + 0.55 * sin(vObject.yzx * 4.0 + vObject.zxy * 2.3 + uTime * 0.12);
    vec3 key = normalize(vec3(0.2, 0.9, 0.6));
    float hue = 0.0;
    for (int layer = 0; layer < LAYERS; layer++) {
      float depth = float(layer);
      vec4 cell = cells(warp * (1.0 - 0.45 * depth) + depth * 7.3);
      vec3 facet = normalize(cell.xyz * 2.0 - 1.0 + normal * 1.2);
      float flash = pow(max(dot(reflect(-view, facet), key), 0.0), 4.0);
      hue = fract(cell.x * 1.7 + dot(view, facet) * 0.5 + uTime * 0.03);
      // Settled, the seams between patches melt into one glow.
      float soft = mix(smoothstep(0.0, 0.35, cell.w), 1.0, 0.75 * settle);
      float play = mix((0.35 + 1.0 * spread) * flash, 0.25 + 0.75 * flash, settle) * soft;
      vec3 fire = mix(light(hue), uAnswer, settle);
      colour = mix(colour, fire * 0.95, clamp(play * (0.6 + 0.5 * facing) * (1.0 - 0.4 * depth), 0.0, 0.9));
    }

    // A Step's zone brightens while it's lit.
    float zone = mix(panelHalf * uStep.x, (1.0 - panelHalf) * uStep.y, step(0.5, uStep.y)) * uRoutes;
    colour = mix(colour, mix(light(fract(hue + 0.3)), uAnswer, settle), zone * 0.18 * facing);

    // Softboxes above and to the left catch the polished dome.
    vec3 r = reflect(-view, normal);
    float spec = smoothstep(0.93, 0.985, dot(r, normalize(vec3(-0.35, 1.0, 0.45))));
    spec += 0.6 * smoothstep(0.96, 0.99, dot(r, normalize(vec3(0.8, 0.5, 0.6))));
    colour = mix(colour, vec3(1.0), spec);
    colour = mix(colour, INK, 0.12 * pow(rim, 2.0));

    gl_FragColor = vec4(colour, 1.0);
  }
`;

const groundVertex = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const groundFragment = /* glsl */ `
  uniform vec3 uAnswer;
  uniform float uSettle;
  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * vec2(5.0, 4.0);
    float shadow = exp(-dot(p, p) * 1.8) * 0.2;
    // Settled, the opal throws a little of its colour onto the ground.
    vec3 colour = mix(vec3(0.047, 0.047, 0.063), uAnswer, uSettle * 0.5);
    gl_FragColor = vec4(colour, shadow);
  }
`;

// An oval cabochon: a polished dome on a shallow base.
function cabochon(lite: boolean) {
  const geometry = new SphereGeometry(1, lite ? 96 : 160, lite ? 48 : 96);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    position.setXYZ(i, position.getX(i) * 1.3, y > 0 ? y * 0.58 : y * 0.16, position.getZ(i));
  }
  geometry.computeVertexNormals();
  return geometry;
}

// Points on the dome for the Panel's and the Review's Callouts.
const STEPS = [new Vector3(-0.7, 0.42, 0.3), new Vector3(0.7, 0.42, 0.3)];

const mount: Mount = (stage, lite) => {
  const { renderer, clear, target } = stageRenderer(stage, lite);
  const light = readLight();
  const answer = { value: new Vector3() };
  const settle = { value: 0 };
  const uniforms = {
    uLight: { value: light },
    uTime: { value: 0 },
    uSpread: { value: 0 },
    uSettle: settle,
    uLock: { value: 0 },
    uRoutes: { value: 0 },
    uAnswer: answer,
    uStep: { value: [0, 0] },
  };
  const opal = new Mesh(cabochon(lite), new ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms, defines: { LAYERS: lite ? 1 : 2 } }));
  const holder = new Group().add(opal);
  const ground = new Mesh(
    new PlaneGeometry(5, 4),
    new ShaderMaterial({
      vertexShader: groundVertex,
      fragmentShader: groundFragment,
      uniforms: { uAnswer: answer, uSettle: settle },
      transparent: true,
      depthWrite: false,
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.55;
  const scene = new Scene().add(holder, ground);
  const camera = new PerspectiveCamera(26, 1, 0.1, 50);
  const projected = new Vector3();
  let anchors: [number, number][] = [];

  return {
    draw({ rect, time, pointer, story }) {
      target(rect);
      const aspect = rect.width / rect.height;
      camera.aspect = aspect;
      const span = Math.max(3.1 / aspect, 2.3);
      const distance = span / (2 * Math.tan((camera.fov * Math.PI) / 360));
      camera.position.set(0, distance * 0.42, distance);
      camera.lookAt(0, -0.1, 0);
      camera.updateProjectionMatrix();

      uniforms.uTime.value = time;
      uniforms.uSpread.value = story.spread;
      settle.value = story.settle;
      uniforms.uLock.value = story.lock;
      uniforms.uRoutes.value = story.routes;
      answer.value.copy(light[story.answer]);
      uniforms.uStep.value = [...story.steps];

      // It rocks gently so its cells flash; in Routes it holds steadier.
      const rock = 1 - 0.6 * story.routes;
      holder.position.y = Math.sin(time * 0.8) * 0.04;
      holder.rotation.set(0.1 + pointer.y * 0.3 + Math.sin(time * 0.37) * 0.08 * rock, Math.sin(time * 0.25) * 0.5 * rock + pointer.x * 0.7, 0);
      holder.updateMatrixWorld();
      renderer.render(scene, camera);

      anchors = STEPS.map((step) => {
        projected.copy(step).applyMatrix4(opal.matrixWorld).project(camera);
        return [(projected.x + 1) / 2, (1 - projected.y) / 2];
      });
    },
    anchors: () => anchors,
    hide: clear,
  };
};

export default mount;
