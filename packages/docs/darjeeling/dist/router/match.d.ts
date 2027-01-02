/** The values of a pattern's `:name` segments (and `*`), by name. */
export type Params = Record<string, string | undefined>;
/** A route as the browser and the server see it: its id, its pattern, and how to load its module. */
export type RouteEntry<M = unknown> = {
    id: string;
    path: string;
    /** A route whose module only answers with a file (a `loader` and no component): never rendered in the browser. */
    resource?: boolean;
    load: () => Promise<M>;
};
/** The params of `pathname` (no base) under `pattern`, or null when it does not match. */
export declare function matchPath(pattern: string, pathname: string): Params | null;
/** The route `pathname` (no base) goes to, the one of most plain segments first, as React Router ranks them. */
export declare function matchRoute<R extends {
    path: string;
}>(routes: readonly R[], pathname: string): {
    route: R;
    params: Params;
} | null;
/** Whether a pattern names exactly one address. */
export declare const isStatic: (pattern: string) => boolean;
/** The base without its trailing slash: `''` for `/`, `/docs` for `/docs/`. */
export declare const trimBase: (base: string) => string;
/** An address without the base, or null when it is outside it. */
export declare function stripBase(pathname: string, base: string): string | null;
/** An address of the site (`/guide`) with the base before it (`/docs/guide`; `/docs` for `/`). */
export declare function withBase(pathname: string, base: string): string;
/** Where a page's loader data is written at build time and served under the dev server: `/__data/guide.json`, `/__data/index.json` for `/`. */
export declare const dataPath: (pathname: string) => string;
