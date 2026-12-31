import { type ComponentProps, type ReactNode } from 'react';
import { type TOCItemType } from './anchors';
import { type Root } from '../page-tree';
/**
 * The grid: the table of contents' column, the page's column and the sidebar's (empty but for a
 * site's own), with the header row and the popover's row above the page. `style` sets or replaces
 * the variables and the grid's template.
 */
export declare function DocsLayout({ tree, children, style, ...props }: {
    tree: Root;
    children: ReactNode;
} & Omit<ComponentProps<'div'>, 'children'>): import("react").JSX.Element;
/** The table of contents' column: `header` above "On this page", `footer` below the entries. */
export type TocColumn = {
    header?: ReactNode;
    footer?: ReactNode;
    className: string;
};
/**
 * The page in the grid's main area, with the table of contents' column (`column`) and, below xl, its
 * popover above the page (`popover`). Either is left out when not given.
 */
export declare function DocsPage({ toc, column, popover, children }: {
    toc: TOCItemType[];
    column?: TocColumn;
    popover?: boolean;
    children: ReactNode;
}): import("react").JSX.Element;
/** The page's prose (`prose`, ../typography.ts). */
export declare function DocsBody({ children }: {
    children: ReactNode;
}): import("react").JSX.Element;
export declare function DocsTitle({ children }: {
    children: ReactNode;
}): import("react").JSX.Element;
