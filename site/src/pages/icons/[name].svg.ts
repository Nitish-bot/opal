import type { APIRoute } from "astro";
import { icons } from "../../lib/icons";

// Pagefind, Expressive Code and Starlight draw these controls with CSS masks.
export function getStaticPaths() {
  const masks = ["magnifier", "close", "file", "copy", "terminal", "tick", "link"] as const;
  return masks.map((name) => ({ params: { name }, props: { icon: icons[name] } }));
}

export const GET: APIRoute<{ icon: typeof icons.link }> = ({ props }) => {
  const paths = props.icon.map(([, attrs]) => `<path d="${attrs.d}"/>`).join("");
  return new Response(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`,
    { headers: { "Content-Type": "image/svg+xml" } },
  );
};
