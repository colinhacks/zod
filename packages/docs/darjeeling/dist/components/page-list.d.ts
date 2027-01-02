import { type ReactNode } from 'react';
/** A page of the list. `code` writes its title as code, as a page named for a file is (`.reylo.yaml`); `chip` shows a right-aligned mono command/file chip beside its title (`nub install`, `nub.jsonc`); `badge` shows a quiet pill beside its name, such as `Preview`; `external` marks a page that leaves the docs, with the links' ↗. */
export type PageListEntry = {
    title: string;
    href: string;
    code?: boolean;
    chip?: string;
    badge?: string;
    external?: boolean;
};
/** A page of a group, or a pure collapsible folder when `href` is omitted. `items` are the pages under it, listed after it a level in. `expandable` draws a right-aligned disclosure chevron even while collapsed. */
export type PageListItem = (PageListEntry | (Omit<PageListEntry, 'href'> & {
    href?: undefined;
})) & {
    items?: PageListEntry[];
    expandable?: boolean;
};
/** Every page of the list in reading order: each linked page, then the pages under it. */
export declare const pagesOf: (groups: PageListGroup[]) => PageListEntry[];
/** A group of pages, under a label or, with none, the list's main run. */
export type PageListGroup = {
    label?: string;
    items: PageListItem[];
};
/** The page list a site with several pages shows in its left column. */
export type PageList = {
    /** Optional header drawn above the page groups (e.g. a product or docs-root switcher). */
    header?: ReactNode;
    groups: PageListGroup[];
    /** Links away from the docs, under a hairline at the foot of the list. */
    links?: PageListItem[];
    /** The label over the links, as a group's label. */
    linksLabel?: string;
    /** The address of the page being read, which the list marks. */
    current: string;
};
/**
 * The left column: the name (with a desktop collapse toggle), the search field on a site with
 * search, then the pages and after them the links away from the docs and the theme switch.
 * Collapsing sets `data-dk-sidebar-collapsed` on `<html>` (persisted in `localStorage`) and
 * reveals a quiet top-left reopen button so the reader can bring the column back at any time. A
 * column that isn't `collapsible` has neither.
 */
export declare function PageListColumn({ list, brand, github, hasTopbar, collapsible }: {
    list: PageList;
    brand: ReactNode;
    github: string;
    hasTopbar?: boolean;
    collapsible?: boolean;
}): import("react").JSX.Element;
/**
 * Below 64rem, where the left column is gone: the left end of the sticky strip above the page, the
 * current page's name, which opens the same list full screen. The strip's other half is the
 * headings' popover, whose trigger leaves room for this button (style.css).
 */
export declare function PageListMenu({ list, brand, github, title }: {
    list: PageList;
    brand: ReactNode;
    github: string;
    title: string;
}): import("react").JSX.Element;
