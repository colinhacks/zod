/// <reference path="./collection-modules.d.ts" />
import type { PluginOption } from 'vite';
import { type Collections } from './collections.ts';
import type { MdxOptionsFn } from './mdx/compile.ts';
import { type RouterOptions } from './router/plugin.ts';
import { type RouteConfigEntry } from './routes.ts';
export { frontmatterSchema, type Collections, type CollectionConfig, type StandardSchema } from './collections.ts';
export type { Environment, MdxOptionsFn } from './mdx/compile.ts';
export type DarjeelingOptions = {
    /**
     * The MDX options of every collection, by environment (`docsMdxOptions` by default), imported
     * inside the function so that only the build loads them, and TypeScript with them.
     */
    mdx?: MdxOptionsFn;
    /**
     * The site's collections beside `docs` (its pages, `content/docs`), by name: a folder, or a folder and the
     * schema each file's frontmatter must pass. Export the object from vite.config.ts as `collections`
     * as well, and `collections/server` and `collections/browser` are typed from it.
     */
    collections?: Collections;
    /** The site's routes: `docsRoutes()` when none, or `[...docsRoutes(), route('search.json', 'routes/search.ts')]` (`darjeeling/routes`). */
    routes?: RouteConfigEntry[];
} & Omit<RouterOptions, 'routes'>;
/**
 * The plugins of a docs site: `@` for its root, its collections, Tailwind 4, React's Fast Refresh,
 * Darjeeling's renderer over the site's routes (`docsRoutes()` unless it names its own), and
 * Darjeeling's own for `vite dev`.
 */
export declare function darjeeling({ routes, root, appDirectory, buildDirectory, comments, notFoundScripts, ...options }?: DarjeelingOptions): PluginOption[];
