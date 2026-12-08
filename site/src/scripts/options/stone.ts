// Option 1: the cut, clear Stone already built for the Hero, now playing the
// story. Its fire widens as every Outcome shows, then leans to one band of
// Light as the Answer leaves. A Step is a Facet that lights up.
import { Vector3 } from "three";
import { stageRenderer } from "../prototype/gl";
import type { Mount } from "../prototype/story";
import { createStone } from "../stone";

// Facets on the crown, either side of the table: the Panel where the Beam
// enters, the Review where it leaves.
const STEPS = [new Vector3(-0.72, 0.24, 0.22), new Vector3(0.72, 0.24, 0.22)];

const mount: Mount = (stage, lite) => {
  const { renderer, clear, target } = stageRenderer(stage, lite);
  const stone = createStone(renderer, lite);
  const { uniforms, holder, camera } = stone;
  uniforms.uStepAt.value = STEPS;
  const projected = new Vector3();
  let anchors: [number, number][] = [
    [0.3, 0.4],
    [0.7, 0.4],
  ];

  return {
    draw({ rect, time, pointer, story }) {
      const { offset, size } = target(rect);
      stone.size.value.set(...size);
      stone.offset.value.set(...offset);
      stone.fit(rect.width / rect.height);

      uniforms.spread.value = (0.03 + 0.07 * story.spread) * (1 - 0.5 * story.settle);
      uniforms.uTint.value = story.settle * 0.8;
      uniforms.uExit.value = 0.15 + 0.45 * story.settle;
      uniforms.uAnswer.value.copy(stone.light[story.answer]);
      uniforms.uStep.value = [story.steps[0] * story.routes, story.steps[1] * story.routes];
      stone.beams.entering.value = 0.5 + 0.5 * story.white;
      stone.beams.leaving.value = story.settle;

      // It sways rather than spins, so the Facets that hold the Steps stay in view.
      const bob = Math.sin(time * 0.8) * 0.05;
      stone.lift.value = bob;
      holder.position.y = bob;
      const sway = Math.sin(time * 0.3) * (1 - 0.8 * story.routes);
      holder.rotation.set(0.62 + pointer.y * 0.3, sway + pointer.x * 0.8, 0.08);
      holder.updateMatrixWorld();
      stone.render(time);

      anchors = STEPS.map((step) => {
        projected.copy(step).applyMatrix4(stone.stone.matrixWorld).project(camera);
        return [(projected.x + 1) / 2, (1 - projected.y) / 2];
      });
    },
    anchors: () => anchors,
    hide: clear,
  };
};

export default mount;
