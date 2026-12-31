import { type ComponentProps, type ReactNode, type RefObject } from 'react';
/** An entry of a page's table of contents, as a page's module exports it as `toc` (../mdx/remark-heading.ts). */
export type TOCItemType = {
    title: ReactNode;
    url: string;
    depth: number;
    separator?: boolean;
};
/** An entry's heading, and whether it counts as in view. */
export type AnchorItem = {
    id: string;
    active: boolean;
    /** When `active` last changed. */
    t: number;
    /** Active only as the heading nearest the top, with none in view. */
    fallback: boolean;
    original: TOCItemType;
};
type Listener = (items: AnchorItem[]) => void;
/** Watches the headings of `toc`'s entries. */
export declare function AnchorProvider({ toc, children }: {
    toc: TOCItemType[];
    children: ReactNode;
}): import("react").JSX.Element;
/** The box the entries scroll in, which keeps the last active entry in its middle. */
export declare function ScrollProvider({ containerRef, children }: {
    containerRef: RefObject<HTMLElement | null>;
    children: ReactNode;
}): import("react").JSX.Element;
/** The current items, and a way to hear of every change, without rendering on each. */
export declare function useTOC(): {
    get: () => AnchorItem[];
    listen: (listener: Listener) => void;
    unlisten: (listener: Listener) => void;
};
export declare function useTOCListener(listener: Listener): void;
/** The items, rendering again whenever one changes. */
export declare function useItems(): AnchorItem[];
/** An entry's link, `data-active` while its heading counts as in view. */
export declare function TOCItem({ ref, ...props }: ComponentProps<'a'>): import("react").JSX.Element;
export {};
