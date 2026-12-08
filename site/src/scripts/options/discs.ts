// Option 3: flat, the Disc chain. A white Beam runs into a glass disc, whose
// rim swirls with every band of Light, settles into one, and leaves as that
// colour. A Step is a disc: one in the Hero, the Panel and the Review in Routes.
// CSS only, no WebGL.
import type { Mount } from "../prototype/story";

const BANDS = ["cyan", "sky", "lilac", "pink", "peach"];

const style = /* css */ `
  .chain {
    position: absolute;
    left: 0;
    top: 0;
    --ink: 12 12 16;
  }

  .chain > * {
    position: absolute;
  }

  /* White light on white: a bright core in a soft haze of Ink. */
  .beam {
    top: 50%;
    height: 2px;
    margin-top: -1px;
    background: #fff;
    box-shadow:
      0 0 0 1px rgb(var(--ink) / 0.05),
      0 -3px 4px -2px var(--light-cyan),
      0 3px 4px -2px var(--light-pink),
      0 0 22px 4px rgb(var(--ink) / 0.07);
  }

  .beam.in {
    left: 0;
    -webkit-mask: linear-gradient(90deg, transparent, #000 30%);
    mask: linear-gradient(90deg, transparent, #000 30%);
  }

  .photon {
    top: 50%;
    width: 10px;
    height: 10px;
    margin: -5px 0 0 -5px;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 0 0 1px rgb(var(--ink) / 0.1), 0 0 14px 4px var(--light-lilac);
  }

  /* The Answer, one band of Light leaving the disc. */
  .answer {
    top: 50%;
    height: 4px;
    margin-top: -2px;
    border-radius: 2px;
    background: var(--answer);
    box-shadow: 0 0 18px 3px var(--answer);
    transform-origin: left;
  }

  .answer.out {
    -webkit-mask: linear-gradient(90deg, #000 60%, transparent);
    mask: linear-gradient(90deg, #000 60%, transparent);
  }

  .disc {
    top: 50%;
    border-radius: 50%;
    background:
      radial-gradient(circle at 32% 28%, rgb(255 255 255 / 0.95), rgb(255 255 255 / 0.5) 42%, rgb(var(--ink) / 0.05) 78%),
      #fff;
    box-shadow:
      inset 0 0 0 1px rgb(var(--ink) / 0.1),
      inset 0 -14px 28px rgb(var(--ink) / 0.06),
      0 24px 40px -18px rgb(var(--ink) / 0.35);
  }

  /* Every Outcome: the rim swirls with all of Light. */
  .disc::before,
  .disc::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: 50%;
  }

  .disc::before {
    inset: -3px;
    background: conic-gradient(from var(--turn), ${BANDS.map((b) => `var(--light-${b})`).join(", ")}, var(--light-cyan));
    -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 9px), #000 calc(100% - 7px));
    mask: radial-gradient(farthest-side, transparent calc(100% - 9px), #000 calc(100% - 7px));
    filter: blur(3px);
    opacity: var(--spread);
  }

  /* The Answer: the disc glows with one band. */
  .disc::after {
    inset: 14%;
    background: radial-gradient(circle, var(--answer), transparent 70%);
    opacity: var(--settle);
  }
`;

const mount: Mount = (stage) => {
  const sheet = document.createElement("style");
  sheet.textContent = style;
  document.head.append(sheet);

  const chain = document.createElement("div");
  chain.className = "chain";
  chain.innerHTML = `
    <div class="beam in"></div>
    <div class="photon"></div>
    <div class="answer mid"></div>
    <div class="answer out"></div>
    <div class="disc"></div>
    <div class="disc"></div>
  `;
  stage.append(chain);
  const [beam, photon, mid, out, ...discs] = [...chain.children] as HTMLElement[];
  let anchors: [number, number][] = [];

  return {
    draw({ rect, time, pointer, story }) {
      chain.hidden = false;
      const { width, height } = rect;
      chain.style.transform = `translate(${rect.x}px, ${rect.y}px)`;
      chain.style.width = `${width}px`;
      chain.style.height = `${height}px`;
      const r = story.routes;
      const size = Math.min(width, height) * (0.36 - 0.08 * r);
      // One disc in the Hero; in Routes the Review's slides out from behind it.
      const xs = [width * (0.5 - 0.17 * r), width * (0.5 + 0.17 * r)];
      const lift = pointer.y * 8;

      discs.forEach((disc, i) => {
        // The Panel weighs the Outcomes; the Review only ever holds the Answer.
        const spread = i === 0 ? story.spread : 0.15 * story.steps[1];
        const settle = i === 0 ? story.settle : story.settle * Math.max(story.steps[1], story.lock) * r;
        disc.style.width = disc.style.height = `${size}px`;
        disc.style.transform = `translate(${xs[i] - size / 2}px, ${-size / 2 + lift * (i ? -1 : 1)}px) rotate(${pointer.x * 10}deg)`;
        disc.style.opacity = String(i ? r : 1);
        disc.style.setProperty("--spread", String(0.25 + 0.75 * Math.max(spread, i === 0 ? story.steps[0] * r * 0.5 : 0)));
        disc.style.setProperty("--settle", String(settle));
        disc.style.setProperty("--turn", `${(time * 70 * (0.3 + story.spread)) % 360}deg`);
        disc.style.zIndex = String(2 - i);
      });

      const answer = `var(--light-${BANDS[story.answer]})`;
      chain.style.setProperty("--answer", answer);
      const panelEdge = xs[0] + size / 2;
      beam.style.width = `${xs[0] - size / 2}px`;
      beam.style.opacity = String(story.white);
      photon.style.transform = `translateX(${((time * 0.35) % 1) * (xs[0] - size / 2)}px)`;
      photon.style.opacity = String(story.white * (1 - story.settle * 0.6));

      // From the Panel to the Review, then on out of the chain.
      mid.style.left = `${panelEdge}px`;
      mid.style.width = `${Math.max(xs[1] - size / 2 - panelEdge, 0)}px`;
      mid.style.opacity = String(story.settle * r);
      const lastEdge = r > 0.5 ? xs[1] + size / 2 : panelEdge;
      out.style.left = `${lastEdge}px`;
      out.style.width = `${width - lastEdge}px`;
      out.style.opacity = String(story.settle * (r > 0.5 ? Math.max(story.steps[1], story.lock) : 1));
      out.style.transform = `scaleX(${0.4 + 0.6 * story.settle})`;

      anchors = xs.map((x, i) => [x / width, 0.5 + ((i ? 0.5 : -0.5) * size + lift * (i ? -1 : 1)) / height]);
    },
    anchors: () => anchors,
    hide() {
      chain.hidden = true;
    },
  };
};

export default mount;
