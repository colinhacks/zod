/**
 * Keeps the table of contents' active entry in view when the column is taller than the window.
 * The column (`#dk-toc`) scrolls on its own; the entries' own auto-scroll (./anchors.tsx) aims at an
 * inner area that never scrolls, so a long page's last entries went below the window's edge while
 * their sections were read. This watches the entries marked active (`data-active`) and scrolls the
 * column just far enough to show them, a margin from its edge. It reads no scroll position of the page and never
 * moves the page: only the column follows, when the active entry changes.
 */
export declare function TocFollow(): null;
