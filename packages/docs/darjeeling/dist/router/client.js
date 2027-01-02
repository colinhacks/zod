import { jsx as _jsx } from "react/jsx-runtime";
// The router in the browser: it hydrates the document the server drew, from the state the page
// embeds (`<script id="darjeeling-data">`), then shows each page of the site that a `Link` goes to without
// loading a new document. A page is its route's module (a chunk of the build) and its data (the JSON file
// written beside it, `dataPath`); history entries each keep a key, and the scroll position the reader
// left each at, which back and forward return to, as React Router's `<ScrollRestoration>` did.
import { startTransition, useLayoutEffect, useMemo, useState } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { App, headOf } from "./app.js";
import { ErrorResponse, SCROLL_KEY } from "./context.js";
import { dataPath, matchRoute, stripBase, withBase } from "./match.js";
const errorOf = (error) => error.message === undefined ? new ErrorResponse(error.status, error.statusText) : Object.assign(new Error(error.message), { toString: () => error.message });
const newKey = () => Math.random().toString(32).slice(2);
/** The heading anchor a location points at: its `#fragment`, or `?section=<id>` when a fragment was dropped. */
function anchorOf(location) {
    if (location.hash)
        return location.hash;
    const section = location.search ? new URLSearchParams(location.search).get('section') : null;
    return section ? `#${section}` : '';
}
export async function start(site) {
    const { routes, base, dev } = site;
    const script = document.getElementById('darjeeling-data');
    if (!script)
        throw new Error('darjeeling: the page has no embedded state (#darjeeling-data)');
    const data = script.textContent ?? '';
    const state = JSON.parse(data);
    // The scroll position of each history entry, by its key (the inline script gave this entry one).
    const positions = (() => {
        try {
            return JSON.parse(sessionStorage.getItem(SCROLL_KEY) ?? '{}');
        }
        catch {
            return {};
        }
    })();
    let key = window.history.state?.key ?? newKey();
    if (!window.history.state?.key)
        window.history.replaceState({ key }, '');
    window.history.scrollRestoration = 'manual';
    const saveScroll = () => {
        positions[key] = window.scrollY;
    };
    window.addEventListener('pagehide', () => {
        saveScroll();
        try {
            sessionStorage.setItem(SCROLL_KEY, JSON.stringify(positions));
        }
        catch { }
    });
    const here = () => {
        const pathname = stripBase(window.location.pathname, base);
        return pathname === null ? null : { pathname, search: window.location.search, hash: window.location.hash };
    };
    // Each page's data, fetched once per visit to it; a link the pointer nears fetches it early.
    const fetched = new Map();
    const fetchData = (pathname, fresh = false) => {
        let data = fresh ? undefined : fetched.get(pathname);
        if (!data) {
            data = fetch(withBase(dataPath(pathname), base))
                .then((response) => (response.ok ? response.json() : null))
                .catch(() => null);
            fetched.set(pathname, data);
            // The dev server's data changes with its files: keep each fetch for the one visit it was made for.
            if (dev)
                data.finally(() => setTimeout(() => fetched.delete(pathname), 5000));
        }
        return data;
    };
    /** The route, module and data of an address; null when the browser must load it as a document (no route, a file, a missing page). */
    const loadPage = async (pathname) => {
        const match = matchRoute(routes, pathname);
        if (!match || match.route.resource)
            return null;
        const [module, data] = await Promise.all([match.route.load(), fetchData(pathname)]);
        if (!data)
            return null;
        return { route: match.route, module, params: match.params, loaderData: data.loaderData };
    };
    let current;
    let show = () => undefined;
    let pending = 0;
    const navigate = async (to, { replace = false, pop = false } = {}) => {
        const url = new URL(to, `http://x${current.location.pathname}${current.location.search}`);
        const target = { pathname: url.pathname, search: url.search, hash: url.hash };
        const href = withBase(target.pathname, base) + target.search + target.hash;
        const id = ++pending;
        if (!pop && target.pathname === current.location.pathname) {
            // The same page, whose data is the same whatever the query (`dataPath`): only the fragment or
            // the query changes. The window goes to a fragment (or `?section=`); with none, a new query
            // leaves it where it is (`useSearchParams`), and the same address again goes to the top.
            saveScroll();
            key = newKey();
            window.history[replace ? 'replaceState' : 'pushState']({ key }, '', href);
            const anchor = anchorOf(target);
            show({ ...current, location: target, scroll: anchor || (target.search === current.location.search ? 'top' : undefined) }, false);
            return;
        }
        const next = await loadPage(target.pathname).catch(() => null);
        if (id !== pending)
            return;
        if (!next) {
            if (pop)
                window.location.reload();
            else
                window.location.assign(href);
            return;
        }
        if (!pop) {
            saveScroll();
            key = newKey();
            window.history[replace ? 'replaceState' : 'pushState']({ key }, '', href);
        }
        show({ ...next, location: target, scroll: pop ? (positions[key] ?? 0) : anchorOf(target) || 'top' }, true);
    };
    const preload = (to) => {
        const pathname = new URL(to, `http://x${current.location.pathname}`).pathname;
        const match = matchRoute(routes, pathname);
        if (!match || match.route.resource)
            return;
        void match.route.load();
        void fetchData(pathname);
    };
    window.addEventListener('popstate', () => {
        const traversal = !!window.history.state?.key;
        // A traversal leaves the window where it was, so its position is the entry's being left; a
        // fragment the browser followed itself (an `<a href="#…">`) has already moved it, and makes a new entry.
        if (traversal)
            saveScroll();
        key = window.history.state?.key ?? newKey();
        if (!traversal)
            window.history.replaceState({ key }, '');
        const target = here();
        if (!target)
            return window.location.reload();
        if (target.pathname === current.location.pathname) {
            show({ ...current, location: target, scroll: traversal ? (positions[key] ?? (target.hash || 'top')) : undefined }, false);
            return;
        }
        void navigate(target.pathname + target.search + target.hash, { pop: true });
    });
    const route = routes.find((entry) => entry.id === state.route);
    // The page hydrates at the query it was drawn with (none, for a built page), so that what reads the
    // query (`useSearchParams`) draws what the HTML holds; the address's own query follows at once.
    const location = here() ?? { pathname: '/', search: '', hash: '' };
    let actual = location.search === (state.search ?? '') ? undefined : location;
    current = {
        location: actual ? { ...location, search: state.search ?? '' } : location,
        route,
        module: route && !route.resource ? await route.load() : undefined,
        params: state.params,
        loaderData: state.loaderData,
        error: state.error ? errorOf(state.error) : undefined,
    };
    function Router() {
        const [page, setPage] = useState(current);
        useLayoutEffect(() => {
            if (actual) {
                const location = actual;
                actual = undefined;
                // A direct visit carrying `?section=<id>` with no `#fragment` (e.g. from a server redirect
                // that dropped the fragment) still jumps to the heading once hydrated.
                const sectionScroll = !location.hash ? anchorOf(location) || undefined : undefined;
                show({ ...current, location, scroll: sectionScroll }, false);
                return;
            }
            if (!current.location.hash) {
                const anchor = anchorOf(current.location);
                if (anchor)
                    document.getElementById(decodeURIComponent(anchor.slice(1)))?.scrollIntoView();
            }
        }, []);
        // `current` is what was last asked for, which a pending transition has not drawn yet.
        show = (next, transition) => {
            current = next;
            if (transition)
                startTransition(() => setPage(next));
            else
                setPage(next);
        };
        const router = useMemo(() => {
            const head = headOf({ root: site.root, module: page.module, params: page.params, loaderData: page.loaderData, error: page.error, location: page.location });
            let meta = head.meta;
            // The section link hydrates before the router takes up the address's query. Keep its card
            // through both renders, without carrying it into a navigation to another page or section.
            const preview = state.section;
            if (preview && page.location.pathname === location.pathname && new URLSearchParams((actual ?? page.location).search).get('section') === preview.id) {
                const tags = new Map(Object.entries(preview.tags));
                meta = meta.map((tag) => {
                    const key = String(tag?.property ?? tag?.name);
                    const content = tags.get(key);
                    if (content === undefined)
                        return tag;
                    tags.delete(key);
                    return { ...tag, content };
                });
                for (const [key, content] of tags)
                    meta.push({ [key.startsWith('og:') ? 'property' : 'name']: key, content });
            }
            return { base, location: page.location, meta, links: head.links, assets: state.assets, data, dev, navigate: (to, options) => void navigate(to, options), preload };
        }, [page]);
        // Once a page is drawn, the window goes where its navigation asked.
        useLayoutEffect(() => {
            const scroll = page.scroll;
            if (scroll === undefined)
                return;
            if (typeof scroll === 'number')
                window.scrollTo(0, scroll);
            else if (scroll === 'top')
                window.scrollTo(0, 0);
            else {
                const target = document.getElementById(decodeURIComponent(scroll.slice(1)));
                if (target)
                    target.scrollIntoView();
                else
                    window.scrollTo(0, 0);
            }
        }, [page]);
        return _jsx(App, { router: router, root: site.root, module: page.module, params: page.params, loaderData: page.loaderData, error: page.error });
    }
    if (dev && import.meta.hot) {
        // An edit to a route's module, or one that climbs to it (an MDX file's new heading or frontmatter),
        // can change what its component draws from the same data, which `DocsPage` keeps for as long as
        // its data stays the same, and what its loader gives (a page's title): once React Refresh has
        // swapped in the new code, the page draws again from a copy of its data, then takes the loader's
        // again. @vitejs/plugin-react's runtime calls `__registerBeforePerformReactRefresh`'s callbacks
        // just before each refresh, as React Router's revalidation uses it; the redraw waits a task, which
        // the refresh doesn't. An MDX file's own edit is its Fast Refresh alone, and leaves the dev
        // server's server side untouched until the next page.
        const files = site.files ?? [];
        let touched = false;
        const redraw = async () => {
            const page = current;
            if (page.error !== undefined || !page.route)
                return;
            const data = page.loaderData;
            const shown = { ...page, loaderData: Array.isArray(data) ? [...data] : data && typeof data === 'object' ? { ...data } : data, scroll: undefined };
            show(shown, true);
            const fresh = await fetchData(page.location.pathname, true);
            if (!fresh || current !== shown || JSON.stringify(fresh.loaderData) === JSON.stringify(data))
                return;
            show({ ...shown, loaderData: fresh.loaderData }, true);
        };
        import.meta.hot.on('vite:afterUpdate', (payload) => {
            touched ||= payload.updates.some(({ path }) => {
                const file = path.split('?')[0].replace(/^\/@fs/, '');
                return files.some((route) => route.endsWith(file));
            });
        });
        window.__registerBeforePerformReactRefresh?.(() => {
            if (!touched)
                return;
            touched = false;
            setTimeout(redraw);
        });
    }
    hydrateRoot(document, _jsx(Router, {}));
}
