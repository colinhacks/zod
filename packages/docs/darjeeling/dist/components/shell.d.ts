import type { ReactNode } from 'react';
import type { Root } from '../page-tree';
import type { TOCItemType } from './anchors';
import { type TopbarLink } from './chrome';
import { type PageList } from './page-list';
/**
 * The table of contents without the h3s (and deeper) of the h2s whose anchors are in `fold`: a
 * site that wants the whole table on one screen (a window 900px tall, without squeezing the entries
 * closer) leaves out the h3s of its longest sections. The headings stay on the page, with their
 * anchors.
 */
export declare function foldToc(toc: TOCItemType[], fold?: readonly string[]): TOCItemType[];
type Tree = Root;
/**
 * The whole page: no bar stays above it; the brand, the repository and the theme switch sit in the
 * left column around the table of contents, or in `TopRow` where that column is hidden. The
 * title is the page's h1; the frontmatter's description is the page's metadata only, so a page
 * that wants a subheader writes it as its first element (`<p className="dk-subheader">`), where it
 * can hold inline code.
 */
export type { PageList } from './page-list';
/** The page tree `DocsShell` takes (`tree`), as `source.getPageTree()` gives it. */
export type { Root as PageTree } from '../page-tree';
export declare function DocsShell({ tree, eyebrow, title, description, headerAfter, toc, hideToc, fold, centered, pages, pageTitle, brand, github, topbar, nav, editUrl, variadic, stars, star, pager, collapsible, before, titleAside, footer, children, }: {
    /** The page tree (`source.getPageTree()`). */
    tree: Tree;
    /** Optional parent-section breadcrumb or eyebrow rendered above the title. Pass an array of segments for automatic `/` separators. */
    eyebrow?: ReactNode | readonly string[];
    title: ReactNode;
    /** Optional muted lead paragraph rendered directly beneath the title. */
    description?: ReactNode;
    /** Optional controls rendered beneath the description (such as Copy Markdown / Open actions). */
    headerAfter?: ReactNode;
    /** The page's table of contents (`page.data.toc`). */
    toc: TOCItemType[];
    /** Omit the right-hand table of contents on this page while keeping the standard reading measure. */
    hideToc?: boolean;
    /** The h2 anchors whose h3s stay out of the table of contents. */
    fold?: readonly string[];
    /**
     * A page with no table of contents: the width of its one column, which sits in the middle of the
     * window under the top row, on the docs grid, whose outer columns share what the window leaves.
     */
    centered?: string;
    /**
     * A site of several pages: the pages in the left column and the table of contents in the right,
     * framed by the Blueprint Rails desktop topbar (`topbar = true` by default). Each column gives
     * way to the sticky strip above the page as the window narrows. `centered` keeps the left column
     * and gives the page the right column's room.
     */
    pages?: PageList;
    /** With `pages`, the current page's name on the strip that opens the list on a phone. */
    pageTitle?: string;
    /** The site's mark and name, a link to the top of the page. */
    brand: ReactNode;
    /** The repository's URL. */
    github: string;
    /** Whether the site renders the sticky Blueprint Rails desktop topbar (default `true`; omitted on single-page `centered` layouts). */
    topbar?: boolean;
    /** Right-aligned cross-site links in the desktop topbar (`DocsTopbar`). */
    nav?: readonly TopbarLink[];
    /** Optional per-page GitHub edit URL shown in the minimal footer. */
    editUrl?: string;
    /** Whether the minimal footer includes the Variadic attribution link. */
    variadic?: boolean;
    /** The GitHub star count (`'671'`, `'1.4k'`) in `DocsTopbar` and `MinimalFooter`: `fetchGitHubStars`' text, or an element that keeps itself current. */
    stars?: ReactNode;
    /** Whether the table of contents ends with `TocStar`; defaults to `false` when `topbar` is on (so the right rail stays TOC-only with no duplicate GitHub link) and `true` otherwise. */
    star?: boolean;
    /** With `pages`, whether the page ends with links to the previous and next ones. */
    pager?: boolean;
    /** With `pages`, whether the left column has the button that hides it. */
    collapsible?: boolean;
    /** Rendered before the title, outside the page's prose: a script of structured data, say. */
    before?: ReactNode;
    /** Rendered at the right end of the title's row, above its rule: `<CopyAgentPrompt />`, say. */
    titleAside?: ReactNode;
    /** Rendered at the foot of the column, under a hairline. A string with `topbar` enabled renders as `MinimalFooter`; a React element renders verbatim. */
    footer?: ReactNode;
    /** The page's MDX, rendered. */
    children: ReactNode;
}): import("react").JSX.Element;
