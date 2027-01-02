import { type ComponentType, type ReactNode } from 'react';
import type { Params } from './match.ts';
/** A meta tag as a route's `meta` gives it, in React Router's shape: `{ title }`, `{ name, content }`, `{ property, content }`, `{ tagName: 'link', … }`, `{ charSet }`, `{ 'script:ld+json': … }`. */
export type MetaDescriptor = {
    [name: string]: unknown;
};
/** A `<link>` as a route's or the root's `links` gives it. */
export type LinkDescriptor = {
    [name: string]: string | undefined;
};
/** The address of a page, without the base. */
export type Location = {
    pathname: string;
    search: string;
    hash: string;
};
/** A route module: React Router's shape (a component, its `loader` run at build time or by the dev server, `meta`, `links`). */
export type RouteModule = {
    default?: ComponentType<{
        loaderData: any;
        params: Params;
    }>;
    loader?: (args: {
        request: Request;
        params: Params;
    }) => unknown;
    meta?: (args: {
        data: any;
        loaderData: any;
        params: Params;
        location: Location;
        error?: unknown;
    }) => MetaDescriptor[] | undefined;
    links?: () => LinkDescriptor[];
};
/** The site's root module (`app/root.tsx`): the document every page is drawn in, its links, and what an error shows. */
export type RootModule = {
    default: ComponentType<{
        children: ReactNode;
    }>;
    links?: () => LinkDescriptor[];
    ErrorBoundary?: ComponentType<{
        error: unknown;
    }>;
};
/**
 * The files a page loads: the module that starts it (after `modules`: Vite's client under the dev
 * server), the modules it needs at once, and its stylesheets; under the dev server, the CSS itself
 * (`styles`) in their place.
 */
export type Assets = {
    entry: string;
    modules?: string[];
    preloads: string[];
    css: string[];
    styles?: string[];
};
/** What the page embeds for the browser to start from (`<script id="darjeeling-data">`). */
export type PageState = {
    /** The host's preview for a section link, on this page only. */
    section?: {
        id: string;
        tags: Record<string, string>;
    };
    route?: string;
    params: Params;
    loaderData?: unknown;
    /** An error the page shows instead of its route (a missing page under the dev server): its status. */
    error?: {
        status: number;
        statusText: string;
        message?: string;
    };
    assets: Assets;
    /** The query the page was drawn with, when it had one (the dev server's; a built page has none). */
    search?: string;
};
export type RouterValue = {
    base: string;
    location: Location;
    /** The route's meta tags, links, and the page's scripts, for the document. */
    meta: MetaDescriptor[];
    links: LinkDescriptor[];
    assets: Assets;
    /** The embedded state, as the HTML holds it. */
    data: string;
    dev: boolean;
    /** Go to an address of the site in the browser, without loading a new document. */
    navigate: (href: string, options?: {
        replace?: boolean;
    }) => void;
    /** Fetch an address's module and data before it is followed. */
    preload: (href: string) => void;
};
export declare const RouterContext: import("react").Context<RouterValue | null>;
/** The address being shown, without the base: React Router's `useLocation`. */
export declare function useLocation(): Location;
/** `navigate(href)`: React Router's `useNavigate`, for an address of the site. */
export declare function useNavigate(): RouterValue['navigate'];
/** What `useSearchParams`' setter takes: the new query, or a function of the current one that gives it. */
export type SearchParamsInit = URLSearchParams | string | Record<string, string> | [string, string][];
/**
 * The address's query and a setter that goes to the same page with a new one: React Router's
 * `useSearchParams`. The query follows every navigation, back and forward included. A query change
 * keeps the page and its scroll position, and only moves the window for a `#fragment`;
 * `{ replace: true }` replaces the history entry in place of adding one (Reylo's playground writes
 * `?q=` as the reader types). A loader runs without the query (at build time there is none), so the
 * query is the component's to read.
 */
export declare function useSearchParams(): [URLSearchParams, (next: SearchParamsInit | ((current: URLSearchParams) => SearchParamsInit), options?: {
    replace?: boolean;
}) => void];
/** The router itself, for `Link`; null outside one (a component rendered on its own). */
export declare function useRouterOrNull(): RouterValue | null;
/** A response a loader threw (`throw new Response('Not found', { status: 404 })`), as the error boundary gets it. */
export declare class ErrorResponse {
    status: number;
    statusText: string;
    data?: unknown;
    constructor(status: number, statusText: string, data?: unknown);
}
/** Whether an error is a response a loader threw, or a missing page: React Router's `isRouteErrorResponse`. */
export declare function isRouteErrorResponse(error: unknown): error is ErrorResponse;
/** JSON that may stand inside a `<script>`. */
export declare const scriptJson: (value: unknown) => string;
/**
 * The route's meta tags, as React Router 8.5.0's `<Meta>` draws them (MIT; see THIRD_PARTY_LICENSES);
 * React hoists each into the head.
 *
 * The head keeps one tag per name or property, one `<title>` and one canonical link: once the tags
 * are drawn, any other head tag of the same name it didn't draw goes. A host that rewrites a page's
 * tags before serving it (Reylo's `/play?q=…`, whose link preview names the query) leaves tags that
 * hydration doesn't take for its own, since a built page hydrates without its query: without this,
 * the query's tags were added a second time beside the served ones, and the served ones outlived a
 * navigation to another page.
 */
export declare function Meta(): import("react").JSX.Element;
/**
 * The root's and the route's links, then the page's stylesheets. Under the dev server they are the
 * CSS the page imports, written into the page so the first paint is styled (the browser's copy holds
 * as many empty ones, and keeps the server's); once the page runs, Vite has put the same CSS in the
 * page itself, where an edit reaches it, and they are taken out.
 */
export declare function Links(): import("react").JSX.Element;
/** The page's modules, preloaded (React hoists each into the head), its embedded state, and the module that starts it. */
export declare function Scripts(): import("react").JSX.Element;
/** The key of the scroll positions kept for the tab's history (`sessionStorage`). */
export declare const SCROLL_KEY = "darjeeling-scroll";
export declare function ScrollRestoration(): import("react").JSX.Element;
