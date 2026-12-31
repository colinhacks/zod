import { readFile } from "node:fs/promises";
import { pages as entries } from "collections/server";
import { type Nav, groups } from "./nav.ts";
import { contentOf } from "./pages.ts";

type Entry = (typeof entries)[number];

type Frontmatter = { title?: string; description?: string; author?: string; date?: string; draft?: boolean };

export type SourcePage = Frontmatter & {
  /** The file under `content`: `v4/index.mdx`. */
  path: string;
  /** `v4` for that file, and the empty string for the first page. */
  slug: string;
  url: string;
  toc: Entry["toc"];
  structuredData: Entry["structuredData"];
};

export type Post = SourcePage & { title: string; date: string };

const slugOf = (file: string) => file.replace(/\.mdx?$/, "").replace(/(^|\/)index$/, "");

const all: SourcePage[] = entries.map((entry) => {
  const { title, description, author, date, draft } = entry as Frontmatter;
  const { path } = entry.info;
  const slug = slugOf(path);
  const { toc, structuredData } = entry;
  return { title, description, author, date, draft, path, slug, url: `/${slug}`, toc, structuredData };
});

const folderOf = (page: SourcePage) => page.path.split("/").slice(0, -1).join("/");

/** Every docs page by its path, those in a folder last: the order llms.txt, the sitemap and the search index list them in. */
export const docsPages = all
  .filter((page) => !page.slug.startsWith("blog/"))
  .sort((a, b) => folderOf(a).localeCompare(folderOf(b)) || a.path.localeCompare(b.path));

const showDrafts = import.meta.env.DEV;

/** Every post, the newest first. A draft is listed nowhere, and only the dev server opens one. */
export const posts = all
  .filter((page): page is Post => page.slug.startsWith("blog/") && !page.draft)
  .sort((a, b) => b.date.localeCompare(a.date));

export const findPost = (slug: string) =>
  all.find((page): page is Post => page.slug === `blog/${slug}` && (showDrafts || !page.draft));

export const findPage = (slug: string) => docsPages.find((page) => page.slug === slug);

const listed = (file: string) => {
  const page = docsPages.find((page) => page.path === `${file}.mdx`);
  if (!page?.title) throw new Error(`lib/nav.ts lists ${file}, which content has no titled page for`);
  return page;
};

/** The sidebar: the pages in their groups, and the newest posts. */
export const nav: Nav = {
  groups: groups.map(({ label, pages }) => ({
    label,
    items: pages.map(listed).map((page) => ({ title: page.title ?? "", href: page.url })),
  })),
  posts: posts.slice(0, 3).map((post) => ({ title: post.title, href: post.url })),
};

const readingOrder = groups.flatMap(({ pages }) => pages.map(listed));

/** The pages before and after one in the sidebar's order, with no post among them. */
export function neighbours(slug: string) {
  const at = readingOrder.findIndex((page) => page.slug === slug);
  const link = (page: SourcePage | undefined) =>
    page && { title: page.title ?? "", href: page.url, description: page.description };
  return at === -1 ? {} : { previous: link(readingOrder[at - 1]), next: link(readingOrder[at + 1]) };
}

/** A page's MDX, without its frontmatter. */
export const readContent = async (page: SourcePage) => contentOf(await readFile(`content/${page.path}`, "utf8"));
