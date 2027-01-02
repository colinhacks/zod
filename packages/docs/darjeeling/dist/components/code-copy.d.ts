/**
 * Empties each blank line of a copy of the page's code, before its text is read: the line holds one
 * space of its own (`fillEmptyLines`, ../mdx/rehype-code.ts), which isn't the code's.
 */
export declare function emptyBlankLines(clone: Element): void;
/**
 * A code block's copy button, with the page's one copy icon and a tooltip, as the heading's copy
 * button has.
 */
export declare function CodeCopyButton(): import("react").JSX.Element;
