import { type Plugin } from 'vite';
import type { RouteConfigEntry } from '../routes.ts';
export type RouterOptions = {
    /** The site's routes (`docsRoutes()` and its own, `route(…)` from `darjeeling/routes`). */
    routes: RouteConfigEntry[];
    /** The directory a route's file is relative to: `app`. */
    appDirectory?: string;
    /**
     * The site's root module, from its root (`app/root.tsx`), whose default export is the document
     * every page is drawn in (`DocsDocument`), and which may export `links` and `ErrorBoundary`.
     * Darjeeling's when none: `DocsDocument`, with the site's `global.css`.
     */
    root?: string;
    /** Where the build goes: `build`, with the site in `build/client`. */
    buildDirectory?: string;
    /** Dev-mode inline commenting overlay (default `true` in `vite dev`; always off in production builds). */
    comments?: boolean;
};
/**
 * A route module for the browser: its `loader` taken out, then whatever only the loader used (the
 * imports of `darjeeling/page.server`, of `node:fs`), so none of it reaches the browser's bundle, as React
 * Router took a route's server half out.
 */
export declare function removeServerExports(code: string, exports?: ReadonlySet<string>): string | null;
/**
 * The renderer: route table, dev server middleware, and the build of `build/client`.
 */
export declare function router(options: RouterOptions): Plugin[];
