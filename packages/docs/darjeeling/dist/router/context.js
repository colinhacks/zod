'use client';
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
// What a rendered page knows of the router, on the server and in the browser alike: the address, the
// route's meta tags and links, the scripts that start the page, and the scroll restoration. The
// document (`DocsDocument`) draws `<Meta>`, `<Links>`, `<ScrollRestoration>` and `<Scripts>` where
// React Router's stood, and `useLocation` and `Link` (../components/link.tsx) read the same context.
import { createContext, use, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
export const RouterContext = createContext(null);
function useRouter() {
    const router = use(RouterContext);
    if (!router)
        throw new Error('darjeeling: a page component rendered outside the router');
    return router;
}
/** The address being shown, without the base: React Router's `useLocation`. */
export function useLocation() {
    return useRouter().location;
}
/** `navigate(href)`: React Router's `useNavigate`, for an address of the site. */
export function useNavigate() {
    return useRouter().navigate;
}
/**
 * The address's query and a setter that goes to the same page with a new one: React Router's
 * `useSearchParams`. The query follows every navigation, back and forward included. A query change
 * keeps the page and its scroll position, and only moves the window for a `#fragment`;
 * `{ replace: true }` replaces the history entry in place of adding one (Reylo's playground writes
 * `?q=` as the reader types). A loader runs without the query (at build time there is none), so the
 * query is the component's to read.
 */
export function useSearchParams() {
    const router = useRouter();
    const { search } = router.location;
    const params = useMemo(() => new URLSearchParams(search), [search]);
    // The latest address, for a setter called from an effect or a timer that a render's closure outlived.
    const latest = useRef(router.location);
    latest.current = router.location;
    const set = useMemo(() => (next, options) => {
        const value = typeof next === 'function' ? next(new URLSearchParams(latest.current.search)) : next;
        const query = new URLSearchParams(value).toString();
        router.navigate(`${latest.current.pathname}${query ? `?${query}` : ''}`, options);
    }, [router.navigate]);
    return [params, set];
}
/** The router itself, for `Link`; null outside one (a component rendered on its own). */
export function useRouterOrNull() {
    return use(RouterContext);
}
/** A response a loader threw (`throw new Response('Not found', { status: 404 })`), as the error boundary gets it. */
export class ErrorResponse {
    status;
    statusText;
    data;
    constructor(status, statusText, data) {
        this.status = status;
        this.statusText = statusText;
        this.data = data;
    }
}
/** Whether an error is a response a loader threw, or a missing page: React Router's `isRouteErrorResponse`. */
export function isRouteErrorResponse(error) {
    return error instanceof ErrorResponse;
}
/** The tag names a `{ tagName }` descriptor may draw, as React Router allows. */
const META_TAGS = new Set(['meta', 'link']);
/** JSON that may stand inside a `<script>`. */
export const scriptJson = (value) => JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
/** What a head tag stands for, of those a page has one of: its title, a meta tag's name or property, its canonical link. */
function headKey(element) {
    const tag = element.tagName.toLowerCase();
    if (tag === 'title')
        return 'title';
    if (tag === 'link')
        return element.getAttribute('rel') === 'canonical' ? 'canonical' : undefined;
    if (tag !== 'meta')
        return undefined;
    const name = element.getAttribute('name') ?? element.getAttribute('property') ?? element.getAttribute('http-equiv');
    return name ? `meta:${name}` : undefined;
}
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
export function Meta() {
    const { meta } = useRouter();
    const owned = useRef(new Set());
    const own = useCallback((element) => {
        if (!element)
            return;
        owned.current.add(element);
        return () => void owned.current.delete(element);
    }, []);
    useLayoutEffect(() => {
        const keys = new Set([...owned.current].map(headKey).filter(Boolean));
        for (const element of document.head.querySelectorAll('title, meta, link[rel="canonical"]')) {
            if (!owned.current.has(element) && keys.has(headKey(element)))
                element.remove();
        }
    }, [meta]);
    return (_jsx(_Fragment, { children: meta.map((descriptor) => {
            if (!descriptor)
                return null;
            if ('tagName' in descriptor) {
                const { tagName, ...rest } = descriptor;
                if (typeof tagName !== 'string' || !META_TAGS.has(tagName))
                    return null;
                const Tag = tagName;
                return _jsx(Tag, { ref: own, ...rest }, JSON.stringify(rest));
            }
            if ('title' in descriptor)
                return _jsx("title", { ref: own, children: String(descriptor.title) }, "title");
            const props = { ...descriptor };
            if ('charset' in props) {
                props.charSet ??= props.charset;
                delete props.charset;
            }
            if ('charSet' in props && props.charSet != null)
                return typeof props.charSet === 'string' ? _jsx("meta", { ref: own, charSet: props.charSet }, "charSet") : null;
            if ('script:ld+json' in props) {
                const json = JSON.stringify(props['script:ld+json']);
                return _jsx("script", { type: "application/ld+json", dangerouslySetInnerHTML: { __html: json.replace(/</g, '\\u003c') } }, `script:ld+json:${json}`);
            }
            return _jsx("meta", { ref: own, ...props }, JSON.stringify(props));
        }) }));
}
/**
 * The root's and the route's links, then the page's stylesheets. Under the dev server they are the
 * CSS the page imports, written into the page so the first paint is styled (the browser's copy holds
 * as many empty ones, and keeps the server's); once the page runs, Vite has put the same CSS in the
 * page itself, where an edit reaches it, and they are taken out.
 */
export function Links() {
    const { links, assets } = useRouter();
    const [hydrated, setHydrated] = useState(false);
    useEffect(() => {
        if (assets.styles)
            setHydrated(true);
    }, [assets.styles]);
    return (_jsxs(_Fragment, { children: [links.map((link) => (_jsx("link", { ...link }, JSON.stringify(link)))), assets.css.map((href) => (_jsx("link", { rel: "stylesheet", href: href }, href))), hydrated ? null : assets.styles?.map((css, i) => _jsx("style", { "data-darjeeling-dev-css": "", suppressHydrationWarning: true, dangerouslySetInnerHTML: { __html: css } }, i))] }));
}
/** The page's modules, preloaded (React hoists each into the head), its embedded state, and the module that starts it. */
export function Scripts() {
    const { assets, data } = useRouter();
    return (_jsxs(_Fragment, { children: [assets.preloads.map((href) => (_jsx("link", { rel: "modulepreload", href: href }, href))), _jsx("script", { id: "darjeeling-data", type: "application/json", suppressHydrationWarning: true, dangerouslySetInnerHTML: { __html: data } }), assets.modules?.map((src) => _jsx("script", { type: "module", src: src }, src)), _jsx("script", { type: "module", src: assets.entry })] }));
}
/** The key of the scroll positions kept for the tab's history (`sessionStorage`). */
export const SCROLL_KEY = 'darjeeling-scroll';
/**
 * Puts the window back where the reader left it on a reload, before the page runs: each history entry
 * has a key, and the router keeps each entry's position (./client.tsx), as React Router's
 * `<ScrollRestoration>` did.
 */
const SCROLL_SCRIPT = `(function(){try{var h=window.history;if(!h.state||!h.state.key)h.replaceState({key:Math.random().toString(32).slice(2)},"");h.scrollRestoration="manual";var y=JSON.parse(sessionStorage.getItem(${JSON.stringify(SCROLL_KEY)})||"{}")[h.state.key];if(typeof y==="number")window.scrollTo(0,y)}catch(e){}})()`;
export function ScrollRestoration() {
    return _jsx("script", { suppressHydrationWarning: true, dangerouslySetInnerHTML: { __html: SCROLL_SCRIPT } });
}
