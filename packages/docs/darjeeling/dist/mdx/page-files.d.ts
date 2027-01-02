/**
 * Whether pages marked `unpublished: true` in their frontmatter stay visible: always in dev, and
 * in a production build only when `SITE_SHOW_UNPUBLISHED=1` or `DARJEELING_SHOW_UNPUBLISHED=1`.
 */
export declare function showUnpublished(): boolean;
/** Whether a Markdown/MDX file's YAML frontmatter carries `unpublished: true`. */
export declare function isUnpublishedFile(filePath: string): boolean;
/** The folder of a site's pages, from its root with forward slashes, and the files and folders in it that are no pages of it. */
export type DocsFolder = {
    dir: string;
    exclude: string[];
};
/**
 * Where a site's pages are: `content/docs`, or what its package.json names, which every process that
 * reads the pages can read (the Vite config, the build, a site's own scripts):
 *
 *   "darjeeling": { "docs": "content" }
 *   "darjeeling": { "docs": { "dir": "content", "exclude": ["blog"] } }
 */
export declare function docsFolder(root?: string): DocsFolder;
/**
 * The files of a collection's folder that a build leaves out, from the folder: those marked
 * `unpublished: true`, unless they are shown (`showUnpublished`). Not only its routes: a file the
 * collection holds is a script of the public site, which its address not being linked doesn't hide.
 */
export declare function hiddenFiles(dir: string): string[];
/**
 * Every page of the site (`docsFolder`), or of `dir`, by slug, `''` for `index.mdx`: the first page
 * first, the rest by slug. Walks nested folders (`runtime/index.mdx` -> `runtime`, `runtime/ts.mdx` ->
 * `runtime/ts`) and skips pages marked `unpublished: true` in production builds.
 */
export declare function pageSlugs(root?: string, dir?: string): string[];
/** The file backing `slug` in the site's folder of pages (`docsFolder`), or in `dir`: `<slug>.mdx`, `<slug>/index.mdx`, or `.md`. */
export declare function pageFileFor(slug: string, root?: string, dir?: string): string;
/**
 * The first page's files, in the order the page shows them: its own, `content/docs/index.mdx`, then each file
 * of `content/sections/`, one per h2 section, by name, so that an edit compiles one section.
 */
export declare function pageFiles(root?: string): string[];
/**
 * Whether Darjeeling draws a page's link preview (`darjeeling/og`): every page without its own image,
 * `public/og/<slug>.png` (`index.png` for the first), but the first page when the site draws its own
 * card, `app/routes/opengraph-image.tsx`, which stays the first page's.
 */
export declare function drawsCard(slug: string, root?: string): boolean;
/** The pages whose link preview Darjeeling draws (`drawsCard`), of `pages`: every page of the site by default. */
export declare function ogSlugs(pages?: readonly string[], root?: string): string[];
/** Each page's files, the first page first: its files (`pageFiles`), then every other page's one file, by name. */
export declare function sitePages(root?: string): string[][];
