import { Vector3 } from "three";

const LIGHT = ["cyan", "sky", "lilac", "pink", "peach"];

// The five colours of Light, read from the page so CSS stays their one source.
export function readLight(): Vector3[] {
  const style = getComputedStyle(document.documentElement);
  return LIGHT.map((name) => {
    const hex = parseInt(style.getPropertyValue(`--light-${name}`).trim().slice(1), 16);
    return new Vector3((hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);
  });
}

export const gradient = /* glsl */ `
  uniform vec3 uLight[5];

  // The Light gradient, from cyan at 0 to peach at 1.
  vec3 light(float t) {
    t = clamp(t, 0.0, 1.0) * 4.0;
    int i = int(min(floor(t), 3.0));
    return mix(uLight[i], uLight[i + 1], smoothstep(0.0, 1.0, t - float(i)));
  }
`;
