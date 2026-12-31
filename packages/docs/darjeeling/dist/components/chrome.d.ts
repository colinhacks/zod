import { type ReactNode } from 'react';
export type TopbarLink = {
    label: string;
    href: string;
    active?: boolean;
};
export declare function GitHubIcon({ className }: {
    className?: string;
}): import("react").JSX.Element;
/** Compact circular sun/moon theme button for the desktop Blueprint Rails topbar. */
export declare function ThemeToggle(): import("react").JSX.Element;
/**
 * Sticky translucent desktop topbar (`>= 64rem`), pixel-flush with the outer Blueprint Rails
 * borders and `+` drafting crosshairs: brand on the left, right-aligned nav links, circular
 * `ThemeToggle`, and GitHub `Star` pill on the right, which shows `stars` in place of its word.
 */
export declare function DocsTopbar({ brand, github, nav, stars, }: {
    brand: ReactNode;
    github?: string;
    nav?: readonly TopbarLink[];
    stars?: ReactNode;
}): import("react").JSX.Element;
/**
 * Single-row minimal docs footer (Option B): legal & optional Variadic attribution on the left,
 * per-page `Edit page ↗` and GitHub `Star` (with optional build-time `stars` count) pill on the
 * right. Never makes offsite browser requests; sites pass `stars` from their build-time loader.
 */
export declare function MinimalFooter({ legal, github, editUrl, variadic, stars, }: {
    legal?: ReactNode;
    github?: string;
    editUrl?: string;
    variadic?: boolean;
    stars?: ReactNode;
}): import("react").JSX.Element;
/** Above "On this page", in the left column. */
export declare function TocHeader({ brand }: {
    brand: ReactNode;
}): import("react").JSX.Element;
/**
 * Below the entries, in the left column: the repository, then the theme switch, and under the
 * link nub's handwritten "Leave a star!" (nub/site/src/components/toc-star-nudge.tsx), its arrow
 * rising to the link's bottom middle. The column has a fixed width, so the arrow is a static
 * drawing: the link (icon and "GitHub") is about 64px wide, so its bottom middle is (32, 32) and
 * the tip sits 6px under it, at (32, 38). The note is in `--dk-star`, by default the accent that
 * carries text (`--color-dk-primary`), so it keeps its contrast in both themes.
 *
 * The note is drawn over the footer's bottom padding, which ends 8px above the window's edge. 48px
 * of padding would hold the note alone and leave it just above that edge, where the address bubble
 * Chrome shows in the window's bottom-left corner while a link is hovered (about 24px tall) covered
 * it; the 40px beyond those 48 keep the note clear of the bubble at every window height.
 */
export declare function TocFooter({ github }: {
    github: string;
}): import("react").JSX.Element;
/** A row with the theme switch at its right end. */
export declare function ThemeRow({ children }: {
    children: ReactNode;
}): import("react").JSX.Element;
/** The repository's link with its handwritten note (`TocFooter`). */
export declare function GitHubStar({ github }: {
    github: string;
}): import("react").JSX.Element;
/**
 * Under the table of contents, on a site of several pages (`DocsShell`'s `pages`), as nub's docs end
 * theirs (nub/site/src/components/toc-star-nudge.tsx): a hairline, the repository's mark and name,
 * and under them the handwritten "Leave a star!", its arrow rising to the link's bottom middle. The
 * drawing hangs from the link's own box (`.dk-toc-star-note`, style.css), so it lands on the middle
 * whatever the name's width.
 */
export declare function TocStar({ github }: {
    github: string;
}): import("react").JSX.Element;
/**
 * Below xl, where the left column is hidden: one row above the title, not sticky. On a `centered`
 * page, which has no left column, it stays at every width and shares both edges of the page's column.
 */
export declare function TopRow({ brand, github, centered, paged }: {
    brand: ReactNode;
    github: string;
    centered?: boolean;
    paged?: boolean;
}): import("react").JSX.Element;
