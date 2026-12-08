// What every Stone option shows, frame by frame. The Hero plays resolution
// by itself, in a loop; Routes plays the Panel → Review Route as the visitor
// scrolls. Each option draws the same story its own way.

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type State = "Pending" | "Answered" | "Resolved";

export interface Story {
  // The Beam entering white, with every Outcome still possible.
  white: number;
  // Every Outcome showing at once, as the bands of Light.
  spread: number;
  // Settled into one band of Light: the Answer.
  settle: number;
  // The Answer's band, as an index into Light.
  answer: number;
  // How lit the Panel and Review Steps are.
  steps: [number, number];
  // The Answer locked once the Review window ends.
  lock: number;
  // 0 in the Hero, 1 docked in Routes.
  routes: number;
  state: State;
}

export interface Frame {
  rect: Rect;
  time: number;
  pointer: { x: number; y: number };
  story: Story;
}

export interface Option {
  draw(frame: Frame): void;
  // Where the Panel and Review Steps show, as fractions of the last rect drawn.
  anchors(): [number, number][];
  hide(): void;
}

export type Mount = (stage: HTMLElement, lite: boolean) => Option;

// The Example Question's Outcomes, each with its band of Light.
export const OUTCOMES = [
  { name: "Alice", band: 1 },
  { name: "Bob", band: 2 },
  { name: "Carol", band: 3 },
  { name: "Other", band: 4 },
];

// Routes resolves the Example Question to Bob.
export const ROUTES_ANSWER = OUTCOMES[1];

const LOOP = 7;
const LOOP_ORDER = [1, 2, 0, 3];

const ease = (from: number, to: number, x: number) => {
  const t = Math.min(Math.max((x - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};

// One loop in the Hero: white in, every colour, one Answer, then release.
export function heroStory(clock: number): Story {
  // The first animation frame can be stamped just before the clock started.
  const seconds = Math.max(clock, 0);
  const loop = Math.floor(seconds / LOOP);
  const t = (seconds % LOOP) / LOOP;
  const release = ease(0.86, 1, t);
  return {
    white: 1,
    spread: ease(0.1, 0.28, t) * (1 - ease(0.42, 0.58, t)),
    settle: ease(0.42, 0.58, t) * (1 - release),
    answer: OUTCOMES[LOOP_ORDER[loop % 4]].band,
    steps: [0, 0],
    lock: 0,
    routes: 0,
    state: "Pending",
  };
}

// The Hero's Still: the Answer just settled.
export const HERO_STILL = LOOP * 0.7;

// Panel → Review, as the visitor scrolls through the pinned Routes section.
export function routesStory(p: number): Story {
  const settle = ease(0.34, 0.46, p);
  const lock = ease(0.82, 0.9, p);
  return {
    white: 1,
    spread: ease(0.14, 0.26, p) * (1 - settle),
    settle,
    answer: ROUTES_ANSWER.band,
    steps: [ease(0.08, 0.18, p) * (1 - 0.6 * ease(0.48, 0.58, p)), ease(0.5, 0.58, p) * (1 - 0.5 * lock)],
    lock,
    routes: 1,
    state: p < 0.46 ? "Pending" : p < 0.86 ? "Answered" : "Resolved",
  };
}

// Between the Hero and Routes the two stories blend as the object travels.
export function blend(hero: Story, routes: Story, t: number): Story {
  const mix = (a: number, b: number) => a + (b - a) * t;
  return {
    white: mix(hero.white, routes.white),
    spread: mix(hero.spread, routes.spread),
    // The Answer fades out halfway, so its band changes while unseen.
    settle: mix(hero.settle, routes.settle) * Math.abs(1 - 2 * t),
    answer: t < 0.5 ? hero.answer : routes.answer,
    steps: [mix(hero.steps[0], routes.steps[0]), mix(hero.steps[1], routes.steps[1])],
    lock: mix(hero.lock, routes.lock),
    routes: t,
    state: routes.state,
  };
}

export { ease };
