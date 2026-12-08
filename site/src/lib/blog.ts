import { getCollection } from "astro:content";

export { feed } from "./feed";

export async function getPosts() {
  const posts = await getCollection("blog");
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}
