import type { ReactNode } from 'react';
import { type ThemeOptions } from './provider';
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
export declare function DocsDocument({ className, tabs, head, search, theme, themeKey, keepInPlace, children, }: {
    className?: string;
    /** The page's tab groups and their values, for `tabsRestoreScript`. */
    tabs?: Record<string, readonly string[]>;
    /** The site's own elements for the head, after the route's meta and links (font preloads, icon links, a script). */
    head?: ReactNode;
    /** A site of several pages: the address of its search index without the base (HANDBOOK, "Search"), which turns the search on. */
    search?: {
        index: string;
    };
    /** The theme provider's settings (next-themes'), as `{ defaultTheme: 'dark', enableSystem: false }` for a site that is dark unless its reader picks light. */
    theme?: ThemeOptions;
    /** Whether the `d` key switches the theme. */
    themeKey?: boolean;
    /** Whether a pressed tab is kept under the pointer when groups above it switch with it (`KEEP_IN_PLACE_SCRIPT`). */
    keepInPlace?: boolean;
    children: ReactNode;
}): import("react").JSX.Element;
