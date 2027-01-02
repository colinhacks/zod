import type { ComponentProps } from 'react';
/**
 * Inline code, whose words are never cut. A browser may end a line after a hyphen, a slash or a
 * colon, so `--privileged` was drawn as `-` on one line and `-privileged` on the next. Each word that
 * holds such a character is kept whole (`dk-word` in style.css), and a longer piece of code still
 * wraps at its spaces; one with no wrap at all ran past the column's edge. A word over `WHOLE`
 * characters, such as a connection string, wraps where it must.
 */
export declare function InlineCode({ children, ...props }: ComponentProps<'code'>): import("react").JSX.Element;
