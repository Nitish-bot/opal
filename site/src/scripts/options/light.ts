// Option 2: abstract, light only. The Beam enters white through a soft Ink
// haze (white light can't show on white without one), passes through a glass
// pane and fans into every band of Light, then narrows to one: the Answer.
// A Step is a glass pane. After the prism and beam in Vercel's hero.
import { Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3 } from "three";
import { gradient, readLight } from "../light";
import { stageRenderer } from "../prototype/gl";
import type { Mount } from "../prototype/story";

const vertex = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragment = /* glsl */ `
  ${gradient}
  uniform float uTime;
  uniform float uAspect;
  uniform float uPx;
  uniform float uWhite;
  uniform float uSpread;
  uniform float uSettle;
  uniform float uLock;
  uniform float uSkew;
  uniform float uAnswerAt;
  uniform vec3 uAnswer;
  uniform vec2 uPaneX;
  uniform vec2 uPaneOn;
  uniform vec2 uStep;
  varying vec2 vUv;

  const vec3 INK = vec3(0.047, 0.047, 0.063);
  const float HALF_HEIGHT = 0.3;

  float gauss(float d, float w) {
    return exp(-d * d / (w * w));
  }

  float roundBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  // A pane of glass seen at an angle: a thin slab, sheared with the pointer.
  float pane(vec2 p, float x) {
    return roundBox(vec2(p.x - x - uSkew * p.y, p.y), vec2(0.016, HALF_HEIGHT), 0.012);
  }

  void main() {
    vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
    float half_ = 0.5 * uAspect;
    float fade = smoothstep(-half_, -half_ + 0.2, p.x) * (1.0 - smoothstep(half_ - 0.2, half_, p.x));
    vec3 colour = vec3(1.0);

    float d[2];
    d[0] = pane(p, uPaneX.x);
    d[1] = pane(p, uPaneX.y);
    float inside[2];
    for (int i = 0; i < 2; i++) {
      inside[i] = (1.0 - smoothstep(-uPx, uPx, d[i])) * uPaneOn[i];
      // Each pane casts a soft shadow of Ink below it.
      vec2 s = p - vec2(uPaneX[i] + 0.05, -HALF_HEIGHT - 0.06);
      colour = mix(colour, INK, 0.07 * uPaneOn[i] * exp(-s.x * s.x / 0.006 - s.y * s.y / 0.0004));
    }

    // Glass bends what's behind it a little.
    float y = p.y + 0.01 * (inside[0] + inside[1]);
    float x0 = uPaneX.x;
    float x1 = mix(half_ + 0.3, uPaneX.y, uPaneOn.y);

    // The Beam, white, until it has split.
    float before = 1.0 - smoothstep(x0 - 0.004, x0 + 0.004, p.x);
    float white = uWhite * fade * mix(1.0 - max(uSpread, uSettle), 1.0, before);
    colour = mix(colour, INK, gauss(y, 0.045) * 0.09 * white);
    vec3 fringe = light(fract(p.x * 0.9 - uTime * 0.08));
    colour = mix(colour, fringe, gauss(abs(y) - 0.0075, 0.003) * 0.4 * white);
    colour = mix(colour, vec3(1.0), gauss(y, 0.004 + uPx) * white);

    // Past the first pane it fans into every band of Light, and then all but
    // the Answer's band fade as that band settles back on the axis.
    float between = smoothstep(x0, x0 + 0.01, p.x) * (1.0 - smoothstep(x1 - 0.004, x1 + 0.004, p.x));
    float fan = min(max(p.x - x0, 0.0) * 0.5, 0.17);
    for (int k = 0; k < 5; k++) {
      float t = float(k) / 4.0;
      float answer = 1.0 - step(0.01, abs(t - uAnswerAt));
      float yk = (t - 0.5) * 2.0 * fan * uSpread * (1.0 - answer * uSettle);
      float shown = mix(uSpread * (1.0 - uSettle), max(uSpread, uSettle), answer);
      float width = 0.005 + 0.006 * answer * uSettle;
      float band = gauss(y - yk, width) * 0.85 + gauss(y - yk, width * 6.0) * 0.22;
      colour = mix(colour, light(t) * 0.94, band * shown * between * fade);
    }

    // Past the Review pane the Answer runs on: faint until the Review window
    // opens, then crisp once it ends.
    float after = smoothstep(x1, x1 + 0.01, p.x) * uPaneOn.y;
    float through = uSettle * mix(0.3, 1.0, max(uStep.y, uLock));
    float locked = gauss(y, 0.007 + 0.004 * uLock) * 0.9 + gauss(y, 0.05) * 0.2;
    colour = mix(colour, uAnswer * 0.94, locked * through * after * fade);

    // The panes, over the light they bend.
    for (int i = 0; i < 2; i++) {
      float on = uPaneOn[i];
      float shine = 1.0 - smoothstep(-HALF_HEIGHT, HALF_HEIGHT, p.y);
      colour = mix(colour, INK, 0.03 * inside[i]);
      colour = mix(colour, vec3(1.0), 0.35 * inside[i] * shine);
      float rim = 1.0 - smoothstep(0.0, 1.4 * uPx, abs(d[i]));
      colour = mix(colour, INK, rim * 0.3 * on);
      float inner = 1.0 - smoothstep(0.0, 1.2 * uPx, abs(d[i] + 2.5 * uPx));
      colour = mix(colour, vec3(1.0), inner * 0.9 * on);
      // A lit Step glows around its pane: the Panel with every band, as it
      // weighs the Outcomes, the Review with the Answer.
      vec3 glow = i == 0 ? light(fract(p.y * 1.4 + uTime * 0.25)) : uAnswer;
      float halo = exp(-max(d[i], 0.0) / 0.018) * (1.0 - inside[i]);
      colour = mix(colour, glow * 0.95, halo * 0.55 * uStep[i] * on);
    }

    // Written so that, over the white page, it shows exactly this colour.
    float alpha = 1.0 - min(min(colour.r, colour.g), colour.b);
    gl_FragColor = vec4(colour - (1.0 - alpha), alpha);
  }
`;

const mount: Mount = (stage, lite) => {
  const { renderer, clear, target } = stageRenderer(stage, lite);
  const light = readLight();
  const uniforms = {
    uLight: { value: light },
    uTime: { value: 0 },
    uAspect: { value: 1 },
    uPx: { value: 0.002 },
    uWhite: { value: 1 },
    uSpread: { value: 0 },
    uSettle: { value: 0 },
    uLock: { value: 0 },
    uSkew: { value: 0.12 },
    uAnswerAt: { value: 0.5 },
    uAnswer: { value: new Vector3() },
    uPaneX: { value: new Vector2() },
    uPaneOn: { value: new Vector2() },
    uStep: { value: new Vector2() },
  };
  const quad = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms }));
  quad.frustumCulled = false;
  const scene = new Scene().add(quad);
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  let anchors: [number, number][] = [];

  return {
    draw({ rect, time, pointer, story }) {
      target(rect);
      const aspect = rect.width / rect.height;
      const r = story.routes;
      // One pane in the Hero; in Routes it moves aside for the Review's.
      const x0 = aspect * (-0.04 - 0.18 * r);
      const x1 = aspect * 0.2;
      const skew = 0.12 + pointer.x * 0.12;

      uniforms.uTime.value = time;
      uniforms.uAspect.value = aspect;
      uniforms.uPx.value = 1 / rect.height;
      uniforms.uWhite.value = story.white;
      uniforms.uSpread.value = story.spread;
      uniforms.uSettle.value = story.settle;
      uniforms.uLock.value = story.lock;
      uniforms.uSkew.value = skew;
      uniforms.uAnswerAt.value = story.answer / 4;
      uniforms.uAnswer.value.copy(light[story.answer]);
      uniforms.uPaneX.value.set(x0, x1);
      uniforms.uPaneOn.value.set(1, r);
      uniforms.uStep.value.set(...story.steps);
      renderer.render(scene, camera);

      // The Panel's Callout meets its pane's top, the Review's its foot.
      anchors = [
        [(x0 + skew * 0.3) / aspect + 0.5, 0.2],
        [(x1 - skew * 0.3) / aspect + 0.5, 0.8],
      ];
    },
    anchors: () => anchors,
    hide: clear,
  };
};

export default mount;
