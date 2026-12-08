import rss from "@astrojs/rss";
import type { APIRoute } from "astro";
import { ELEMENT_NODE, parse, renderSync, walkSync } from "ultrahtml";
import { feed, getPosts } from "../../lib/blog";

// Feed readers don't resolve links against the site, so href and src
// attributes that start with a single "/" are made absolute. ultrahtml keeps
// attribute values as written but renders them in double quotes, so a '"' from
// a single-quoted value is escaped.
const absolute = (html: string, site: URL) => {
  const document = parse(html);
  walkSync(document, (node) => {
    if (node.type !== ELEMENT_NODE) return;
    for (const [name, value] of Object.entries<string>(node.attributes)) {
      const url = (name === "href" || name === "src") && /^\/(?!\/)/.test(value);
      node.attributes[name] = (url ? site.origin + value : value).replaceAll('"', "&quot;");
    }
  });
  return renderSync(document);
};

export const GET: APIRoute = async ({ site }) =>
  rss({
    title: feed.title,
    description: feed.description,
    site: new URL("/blog", site),
    trailingSlash: false,
    items: (await getPosts()).map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.date,
      link: `/blog/${post.id}`,
      content: post.rendered?.html && absolute(post.rendered.html, site!),
    })),
  });
