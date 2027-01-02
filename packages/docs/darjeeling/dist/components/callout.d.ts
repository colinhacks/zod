import type { ReactNode } from 'react';
/**
 * A note set apart from the prose: a flat card whose header bar, ruled off like a code block's
 * title bar, holds an amber icon and the label (the title, or "Note"; "Warning" for a warning), and
 * the text below it two sizes under the body's and a step dimmer, so it reads as an aside. A note's
 * icon is a lightbulb: an amber circled "i" read as an exclamation mark, a warning, and amber on a
 * lightbulb reads as light. A part of a title between backticks is code, as in Markdown.
 */
export declare function Callout({ title, type, children }: {
    title?: string;
    type?: 'info' | 'idea' | 'success' | 'warn' | 'warning' | 'error';
    children: ReactNode;
}): import("react").JSX.Element;
