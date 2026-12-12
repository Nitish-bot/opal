import type { APIRoute } from "astro";
import { iconPaths, strokeAttributes, type IconName } from "../../lib/icons";

// Pagefind, Expressive Code and Starlight draw these controls with CSS masks.
export function getStaticPaths() {
  const masks = ["magnifier", "close", "file", "copy", "terminal", "tick", "link"] as const;
  return masks.map((name) => ({ params: { name }, props: { name } }));
}

export const GET: APIRoute<{ name: IconName }> = ({ props }) => {
  const attributes = Object.entries(strokeAttributes)
    .map(([key, value]) => `${key}="${value}"`)
    .join(" ");
  const paths = iconPaths(props.name).map((d) => `<path d="${d}"/>`).join("");
  return new Response(`<svg xmlns="http://www.w3.org/2000/svg" ${attributes}>${paths}</svg>`, {
    headers: { "Content-Type": "image/svg+xml" },
  });
};
