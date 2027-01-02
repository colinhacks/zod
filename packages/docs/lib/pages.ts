import { pageSlugs } from "darjeeling/mdx";

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;

export const contentOf = (source: string) => source.replace(FRONTMATTER, "");

/** The slugs of every docs page and every post, from the files under `content`; a build leaves out an `unpublished` one. */
export function siteSlugs(root: string) {
  const slugs = pageSlugs(root, "content");
  const isPost = (slug: string) => slug.startsWith("blog/");
  return { docs: slugs.filter((slug) => !isPost(slug)), posts: slugs.filter(isPost) };
}
