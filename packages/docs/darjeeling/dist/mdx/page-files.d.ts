/**
 * Whether pages marked `unpublished: true` in their frontmatter stay visible: always in dev, and
 * in a production build only when `SITE_SHOW_UNPUBLISHED=1` or `DARJEELING_SHOW_UNPUBLISHED=1`.
 */
export declare function showUnpublished(): boolean;
/** Whether a Markdown/MDX file's YAML frontmatter carries `unpublished: true`. */
export declare function isUnpublishedFile(filePath: string): boolean;
/**
 * Every page of `content/docs` (or `dir`) by slug, `''` for `index.mdx`: the first page first, the
 * rest by slug. Walks nested folders (`runtime/index.mdx` -> `runtime`, `runtime/ts.mdx` ->
 * `runtime/ts`) and skips pages marked `unpublished: true` in production builds.
 */
export declare function pageSlugs(root?: string, dir?: string): string[];
/** The file backing `slug` under `dir` (`content/docs` by default): `<slug>.mdx`, `<slug>/index.mdx`, or `.md`. */
export declare function pageFileFor(slug: string, root?: string, dir?: string): string;
/**
 * The first page's files, in the order the page shows them: `content/docs/index.mdx`, then each file
 * of `content/sections/`, one per h2 section, by name, so that an edit compiles one section.
 */
export declare function pageFiles(root?: string): string[];
/**
 * Whether Darjeeling draws a page's link preview (`darjeeling/og`): every page without its own image,
 * `public/og/<slug>.png` (`index.png` for the first), but the first page when the site draws its own
 * card, `app/routes/opengraph-image.tsx`, which stays the first page's.
 */
export declare function drawsCard(slug: string, root?: string): boolean;
/** The pages whose link preview Darjeeling draws (`drawsCard`), of `pages`: every page of `content/docs` by default. */
export declare function ogSlugs(pages?: readonly string[], root?: string): string[];
/** Each page's files, the first page first: its files (`pageFiles`), then every other page's one file, by name. */
export declare function sitePages(root?: string): string[][];
