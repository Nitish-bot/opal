// Runs one Stone option on its prototype page. On desktop the object travels
// from the Hero to the pinned Routes section on one fixed stage; on phones it
// sits in the Hero and reappears when Routes pins. Under reduced motion each
// place shows a Still.
import {
  blend,
  ease,
  HERO_STILL,
  heroStory,
  ROUTES_ANSWER,
  routesStory,
  type Mount,
  type Rect,
  type State,
} from "./story";

const options: Record<string, () => Promise<{ default: Mount }>> = {
  "1": () => import("../options/stone"),
  "2": () => import("../options/light"),
  "3": () => import("../options/discs"),
  "4": () => import("../options/opal"),
};

const page = document.querySelector<HTMLElement>("[data-prototype]")!;
const stage = document.querySelector<HTMLElement>("[data-stage]")!;
const heroSlot = document.querySelector<HTMLElement>('[data-slot="hero"]')!;
const routesSlot = document.querySelector<HTMLElement>('[data-slot="routes"]')!;
const routes = document.querySelector<HTMLElement>("[data-routes]")!;
const card = Object.fromEntries(
  [...document.querySelectorAll<HTMLElement>("[data-field]")].map((el) => [el.dataset.field!, el]),
);
const callouts = [...document.querySelectorAll<HTMLElement>("[data-callout]")];
const lines = [...document.querySelectorAll<SVGLineElement>("[data-line]")];

const lite = matchMedia("(max-width: 767px), (pointer: coarse)").matches;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

// Keys 1 to 4 move between the options.
addEventListener("keydown", (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey || !/^[1-4]$/.test(event.key)) return;
  if (event.key !== page.dataset.option) location.href = `/3doption${event.key}/`;
});

function needsWebGL() {
  if (page.dataset.option === "3") return false;
  const probe = document.createElement("canvas").getContext("webgl2");
  probe?.getExtension("WEBGL_lose_context")?.loseContext();
  return !probe;
}

let shownState: State | undefined;
function showState(state: State) {
  if (state === shownState) return;
  shownState = state;
  card.state.textContent = state;
  card.answer.textContent = state === "Pending" ? "None yet" : ROUTES_ANSWER.name;
  card.by.textContent = { Pending: "Nobody yet", Answered: "Panel, under Review", Resolved: "Panel, Review window ended" }[state];
}

function rectOf(el: HTMLElement): Rect {
  const { x, y, width, height } = el.getBoundingClientRect();
  return { x, y, width, height };
}

const lerpRect = (a: Rect, b: Rect, t: number): Rect => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  width: a.width + (b.width - a.width) * t,
  height: a.height + (b.height - a.height) * t,
});

async function start() {
  if (needsWebGL()) {
    page.dataset.state = "stand-in";
    return;
  }
  const mount = (await options[page.dataset.option!]()).default;
  const option = mount(stage, lite);
  page.dataset.state = "live";

  const pointer = { x: 0, y: 0 };
  const tilt = { x: 0, y: 0 };
  if (!lite) {
    addEventListener("pointermove", (event) => {
      pointer.x = event.clientX / innerWidth - 0.5;
      pointer.y = event.clientY / innerHeight - 0.5;
    });
  }

  function draw(seconds: number) {
    const still = reduced.matches;
    const hero = rectOf(heroSlot);
    const docked = rectOf(routesSlot);
    const routesTop = routes.offsetTop;
    const p = still ? 1 : Math.min(Math.max((scrollY - routesTop) / (routes.offsetHeight - innerHeight), 0), 1);

    // How far the object has travelled from the Hero to Routes.
    let t: number;
    if (lite || still) t = docked.y < innerHeight * 0.5 ? 1 : 0;
    else t = ease(0, 1, scrollY / routesTop);
    const rect = lite || still ? (t ? docked : hero) : lerpRect(hero, docked, t);

    const story = blend(heroStory(still ? HERO_STILL : seconds), routesStory(p), t);
    showState(story.state);

    if (rect.y + rect.height < 0 || rect.y > innerHeight) {
      option.hide();
      return;
    }
    // The Still keeps one pose, whatever the pointer does.
    tilt.x = still ? 0 : tilt.x + (pointer.x - tilt.x) * 0.05;
    tilt.y = still ? 0 : tilt.y + (pointer.y - tilt.y) * 0.05;
    option.draw({ rect, time: still ? HERO_STILL : seconds, pointer: tilt, story });

    // Callouts name the Steps once the object has docked in Routes.
    const shown = ease(0.85, 1, t);
    lines[0].ownerSVGElement!.setAttribute("viewBox", `0 0 ${docked.width} ${docked.height}`);
    option.anchors().forEach(([ax, ay], i) => {
      const callout = callouts[i];
      const opacity = String(shown * (0.3 + 0.7 * story.steps[i]));
      // Anchors are fractions of the drawn rect, which is still travelling
      // as the Callouts fade in; place them in the docked slot.
      const x = rect.x + ax * rect.width - docked.x;
      const y = rect.y + ay * rect.height - docked.y;
      callout.style.setProperty("--ax", `${x}px`);
      callout.style.setProperty("--ay", `${y}px`);
      callout.style.opacity = opacity;
      // The hairline runs from the Step to the near end of its label's rule.
      const label = callout.querySelector(".label")!.getBoundingClientRect();
      const line = lines[i];
      line.setAttribute("x1", String(x));
      line.setAttribute("y1", String(y));
      line.setAttribute("x2", String((i ? label.left : label.right) - docked.x));
      line.setAttribute("y2", String(label.bottom - docked.y));
      line.style.opacity = opacity;
    });
  }

  if (reduced.matches) {
    const still = () => draw(HERO_STILL);
    addEventListener("scroll", still, { passive: true });
    // Resizing the canvas clears it, and the renderer's own observer does
    // that after a window resize event, so redraw from an observer made later.
    new ResizeObserver(still).observe(stage);
    still();
    return;
  }

  let last = 0;
  const begin = performance.now();
  const loop = (now: number) => {
    requestAnimationFrame(loop);
    // Phones draw at 30 frames a second.
    if (lite && now - last < 32) return;
    last = now;
    draw((now - begin) / 1000);
  };
  requestAnimationFrame(loop);
}

start().catch(() => (page.dataset.state = "stand-in"));
