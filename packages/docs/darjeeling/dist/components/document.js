import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Links, Meta, Scripts, ScrollRestoration, useRouterOrNull } from "../router/context.js";
import { trimBase, withBase } from "../router/match.js";
import { KEEP_IN_PLACE_SCRIPT, TABS_PREPAINT_SCRIPT, tabsRestoreScript } from './head-scripts';
import { RootProvider } from './provider';
import { SearchDialog, SearchIndexUrl, SearchKeys } from './search-trigger';
/**
 * The document of a docs site, for the site's app/root.tsx (`export default function Root({ children })
 * { return <DocsDocument …>{children}</DocsDocument>; }`): `<html>` with the
 * site's class; in the head, the charset and viewport, darjeeling's scripts (a stale saved tab choice
 * put right for the groups in `tabs`, every saved tab choice shown from the first paint, a pressed
 * tab kept under the pointer; ./head-scripts.ts), the route's meta tags and links, and the site's
 * own `head`; in the body, the provider (./provider.tsx: the theme and the search), the router's scroll restoration and its scripts (../router/context.tsx).
 * Search is off unless the site names its index (`search`): a site of one page has none. The index's
 * address is the site's own, `/search.json`, and takes Vite's `base` here (`/docs/search.json`); one
 * that already starts with the base is left as it is.
 */
export function DocsDocument({ className, tabs = {}, head, search, theme, themeKey = true, keepInPlace = true, children, }) {
    const base = useRouterOrNull()?.base ?? '/';
    const prefix = trimBase(base);
    const index = search && (prefix && search.index.startsWith(`${prefix}/`) ? search.index : withBase(search.index, base));
    const SIDEBAR_PREPAINT_SCRIPT = "try{if(localStorage.getItem('dk-sidebar-collapsed')==='1')document.documentElement.setAttribute('data-dk-sidebar-collapsed','')}catch(e){}";
    const scripts = [Object.keys(tabs).length > 0 ? tabsRestoreScript(tabs) : '', TABS_PREPAINT_SCRIPT, keepInPlace ? KEEP_IN_PLACE_SCRIPT : '', SIDEBAR_PREPAINT_SCRIPT].filter(Boolean).join('\n');
    return (_jsxs("html", { lang: "en", suppressHydrationWarning: true, className: className, children: [_jsxs("head", { children: [_jsx("meta", { charSet: "utf-8" }), _jsx("meta", { name: "viewport", content: "width=device-width, initial-scale=1" }), _jsx("script", { dangerouslySetInnerHTML: { __html: scripts } }), _jsx(Meta, {}), _jsx(Links, {}), head] }), _jsxs("body", { className: "flex flex-col min-h-screen", children: [_jsx(SearchIndexUrl, { value: index, children: _jsxs(RootProvider, { search: search ? SearchDialog : undefined, theme: theme, themeKey: themeKey, children: [search ? _jsx(SearchKeys, {}) : null, children] }) }), _jsx(ScrollRestoration, {}), _jsx(Scripts, {})] })] }));
}
