/**
 * A route: its address pattern (React Router's: `llms.txt`, `blog/:slug`, `:slug?`), its module (a
 * path in the site's `app/`, or an absolute one), and its id, which names it in the page's embedded
 * state. A pattern with a `:param` names the addresses written at build time in `prerender`.
 */
export type RouteConfigEntry = {
    id: string;
    path: string;
    file: string;
    prerender?: readonly string[];
};
/** A route of the site's (React Router's `route`): `route('blog/:slug', 'routes/post.tsx', { prerender: ['/blog/launch'] })`. */
export declare function route(path: string, file: string, options?: {
    id?: string;
    prerender?: readonly string[];
}): RouteConfigEntry;
/** A route of Darjeeling's that a site replaces with its own file (a path in `app/`, as `route` takes) or leaves out. */
type Own = string | false;
export type DocsRoutesOptions = {
    /**
     * The page route, at `/` and `/:slug`, written at each page's address: Darjeeling's (`DocsPage`
     * with the site's name as the link home), or the site's own file (`routes/page.tsx`, for its brand
     * and MDX components). A site whose pages have addresses of their own (Reylo's intro at `/docs`)
     * leaves it out with `false` and routes its pages itself.
     */
    page?: string | false;
    llms?: Own;
    markdown?: Own;
    robots?: Own;
    sitemap?: Own;
    manifest?: Own;
    notFound?: Own;
    /** Each page's link preview (`ogRoutes`). */
    og?: Own;
};
/**
 * The routes every docs site has: its pages, `/404`, `/llms.txt`, `/robots.txt`, `/sitemap.xml`,
 * `/manifest.webmanifest`, each page's link preview, and on a site of several pages each page's `.md`.
 */
export declare function docsRoutes({ page, ...options }?: DocsRoutesOptions): RouteConfigEntry[];
/**
 * The link preview of each page whose card Darjeeling draws (`ogSlugs`), at `/og/<slug>.png` and
 * `/og/index.png` for the first page: Darjeeling's route (`routes/og.ts`), or the site's `file`. A site
 * that routes its pages itself spreads these beside its own, with the slugs of the pages it builds.
 */
export declare function ogRoutes({ file, pages }?: {
    file?: string;
    pages?: readonly string[];
}): RouteConfigEntry[];
export {};
