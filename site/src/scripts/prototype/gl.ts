import { WebGLRenderer } from "three";
import type { Rect } from "./story";

// One canvas over the whole viewport, so a single scene can travel down the
// page. Each frame draws the object only inside its rect.
export function stageRenderer(stage: HTMLElement, lite: boolean) {
  const canvas = document.createElement("canvas");
  stage.append(canvas);
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, lite ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);

  const resize = () => renderer.setSize(stage.clientWidth, stage.clientHeight, false);
  new ResizeObserver(resize).observe(stage);
  resize();

  function clear() {
    renderer.setScissorTest(false);
    renderer.clear();
  }

  // Points the renderer at the rect and returns its drawing-buffer corner and
  // size, for shaders that read gl_FragCoord.
  function target(rect: Rect) {
    clear();
    const y = stage.clientHeight - rect.y - rect.height;
    renderer.setScissorTest(true);
    renderer.setViewport(rect.x, y, rect.width, rect.height);
    renderer.setScissor(rect.x, y, rect.width, rect.height);
    const ratio = renderer.getPixelRatio();
    return { offset: [rect.x * ratio, y * ratio] as const, size: [rect.width * ratio, rect.height * ratio] as const };
  }

  return { renderer, clear, target };
}
