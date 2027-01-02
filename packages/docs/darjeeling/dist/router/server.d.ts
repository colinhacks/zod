import { type Assets, type RootModule, type RouteModule } from './context.tsx';
import { type Params, type RouteEntry } from './match.ts';
export type Site = {
    routes: RouteEntry<RouteModule>[];
    root: RootModule;
    base: string;
};
/** An address resolved: a file a route answered with, or a page to draw (its route, data, or error). */
export type Resolved = {
    kind: 'file';
    response: Response;
} | {
    kind: 'page';
    status: number;
    pathname: string;
    search: string;
    route?: RouteEntry<RouteModule>;
    module?: RouteModule;
    params: Params;
    loaderData?: unknown;
    error?: unknown;
};
/** Runs the route of `request`'s address: its loader's file, or the page with its data, or the error it shows. */
export declare function resolve(site: Site, request: Request): Promise<Resolved>;
/** The document of a resolved page, as HTML, with every Suspense boundary resolved (React's `prerender`). */
export declare function renderPage(site: Site, page: Extract<Resolved, {
    kind: 'page';
}>, assets: Assets, dev?: boolean): Promise<string>;
/** The JSON file of a page's data, which the browser's router fetches to show it (`dataPath`). */
export declare const pageData: (page: Extract<Resolved, {
    kind: "page";
}>) => string;
/** An address's request, for a path of the site: the base and the site's origin before it. */
export declare const requestFor: (site: Site, origin: string, pathname: string) => Request;
