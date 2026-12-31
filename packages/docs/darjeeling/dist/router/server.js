import { jsx as _jsx } from "react/jsx-runtime";
// An address of the site answered on the server side: under the dev server for each request, and at
// build time for each address written to a file (./plugin.ts). The route's `loader` runs here only; its
// data goes into the page, and into the page's own JSON file for the browser's router.
import { prerender } from 'react-dom/static';
import { App, headOf } from "./app.js";
import { ErrorResponse, scriptJson } from "./context.js";
import { matchRoute, stripBase, withBase } from "./match.js";
/** Runs the route of `request`'s address: its loader's file, or the page with its data, or the error it shows. */
export async function resolve(site, request) {
    const url = new URL(request.url);
    const pathname = stripBase(url.pathname, site.base);
    const page = { kind: 'page', pathname: pathname ?? url.pathname, search: url.search, params: {} };
    if (pathname === null)
        return { ...page, status: 404, error: new ErrorResponse(404, 'Not Found') };
    const match = matchRoute(site.routes, pathname);
    if (!match)
        return { ...page, status: 404, error: new ErrorResponse(404, 'Not Found') };
    const module = await match.route.load();
    let loaderData;
    try {
        loaderData = await module.loader?.({ request, params: match.params });
    }
    catch (thrown) {
        if (!(thrown instanceof Response))
            return { ...page, status: 500, route: match.route, module, params: match.params, error: thrown };
        const data = await thrown.text().catch(() => undefined);
        return { ...page, status: thrown.status, route: match.route, module, params: match.params, error: new ErrorResponse(thrown.status, thrown.statusText, data) };
    }
    if (!module.default)
        return { kind: 'file', response: loaderData instanceof Response ? loaderData : Response.json(loaderData ?? null) };
    return { ...page, status: 200, route: match.route, module, params: match.params, loaderData };
}
/** The embedded form of an error, which the browser turns back into one (./client.tsx). */
const errorState = (error, status) => error === undefined ? undefined : error instanceof ErrorResponse ? { status: error.status, statusText: error.statusText } : { status, statusText: 'Error', message: String(error) };
/** The document of a resolved page, as HTML, with every Suspense boundary resolved (React's `prerender`). */
export async function renderPage(site, page, assets, dev = false) {
    const location = { pathname: page.pathname, search: page.search, hash: '' };
    const { meta, links } = headOf({ root: site.root, module: page.module, params: page.params, loaderData: page.loaderData, error: page.error, location });
    // The dev server's CSS stays out of the embedded state: the browser keeps the server's (`Links`).
    const state = { route: page.route?.id, params: page.params, loaderData: page.loaderData, error: errorState(page.error, page.status), assets: assets.styles ? { ...assets, styles: assets.styles.map(() => '') } : assets, ...(page.search ? { search: page.search } : {}) };
    const router = { base: site.base, location, meta, links, assets, data: scriptJson(state), dev, navigate: () => undefined, preload: () => undefined };
    const errors = [];
    const { prelude } = await prerender(_jsx(App, { router: router, root: site.root, module: page.module, params: page.params, loaderData: page.loaderData, error: page.error }), {
        onError(error) {
            errors.push(error);
        },
    });
    if (errors.length)
        throw errors[0];
    return new Response(prelude).text();
}
/** The JSON file of a page's data, which the browser's router fetches to show it (`dataPath`). */
export const pageData = (page) => JSON.stringify({ loaderData: page.loaderData });
/** An address's request, for a path of the site: the base and the site's origin before it. */
export const requestFor = (site, origin, pathname) => new Request(new URL(withBase(pathname, site.base), origin));
