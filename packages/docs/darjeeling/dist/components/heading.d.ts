import { type ComponentPropsWithoutRef } from 'react';
type Props = ComponentPropsWithoutRef<'h2'> & {
    as: 'h2' | 'h3' | 'h4';
    'data-section'?: string;
};
/**
 * A section heading. A link icon sits in the margin to its left, in a light gray, shown while the
 * heading is hovered or the icon has keyboard focus, and always on a device without hover (a
 * phone): clicking it copies the section's URL (`?section=<id>#<id>`, keeping the section visible
 * to servers for future redirects and per-section previews) and updates the address bar. An h2 and
 * an h3 also carry, at the right end of the line, a button that copies the section as Markdown
 * (`remarkSections` in ../mdx/remark-sections.ts), to paste into an agent. The heading text is
 * plain text, not a link, so it carries none of the link underline.
 */
export declare function Heading({ as: As, id, children, className, 'data-section': section, ...props }: Props): import("react").JSX.Element;
export {};
