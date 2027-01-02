import { readFileSync } from "node:fs";
import { pageFileFor, pageSlugs } from "darjeeling/mdx";

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;

/** Whether a file's frontmatter says `draft: true`. */
export const isDraft = (source: string) => /^draft:\s*true\s*$/m.test(FRONTMATTER.exec(source)?.[1] ?? "");

/** A file's frontmatter alone, with the page's content gone. */
export const frontmatterOf = (source: string) => FRONTMATTER.exec(source)?.[0] ?? "";

export const contentOf = (source: string) => source.replace(FRONTMATTER, "");

/** The slugs of every docs page and every post, from the files under `content`; a draft counts only when asked for. */
export function siteSlugs(root: string, { drafts }: { drafts: boolean }) {
  const slugs = pageSlugs(root, "content");
  const isPost = (slug: string) => slug.startsWith("blog/");
  return {
    docs: slugs.filter((slug) => !isPost(slug)),
    posts: slugs.filter(
      (slug) => isPost(slug) && (drafts || !isDraft(readFileSync(pageFileFor(slug, root, "content"), "utf8")))
    ),
  };
}
