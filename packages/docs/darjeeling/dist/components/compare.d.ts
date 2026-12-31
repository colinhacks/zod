import { type ReactNode } from 'react';
export type CompareColumn = {
    /** System or option name shown in the column header and mobile cell label. */
    name: string;
    /** Short muted mono descriptor directly beneath the name. */
    sub?: string;
    /** Highlights this column's heading with the site's accent colour. */
    accent?: boolean;
};
/**
 * Row-aligned editorial comparison columns (`Option 2`): sits flat on the page canvas with no card
 * boxes, no fills, and no accordions. Each `<CompareRow>` spans full width under a shared `1px`
 * hairline with a plain question-style label above 2 or 3 aligned `<CompareCell>` columns.
 */
export declare function Compare({ columns, children, }: {
    columns: readonly CompareColumn[];
    children: ReactNode;
}): import("react").JSX.Element;
/** One comparison dimension spanning the full reading column above its aligned tool cells. */
export declare function CompareRow({ label, children }: {
    label: ReactNode;
    children: ReactNode;
}): import("react").JSX.Element;
/** One tool's flat editorial answer inside a `<CompareRow>`, with a bold lead phrase and calm detail. */
export declare function CompareCell({ lead, tool, children, }: {
    /** Short concrete takeaway answering the row's question. */
    lead?: ReactNode;
    /** Optional override for the mobile stacked label; defaults to the matching column header. */
    tool?: string;
    children?: ReactNode;
}): import("react").JSX.Element;
/** Flat hairline-ruled landscape list for multi-tool overviews (replaces wide multi-column prose tables). */
export declare function CompareList({ children }: {
    children: ReactNode;
}): import("react").JSX.Element;
/** One system in a `<CompareList>`: name + placement on the left, mono summary line + prose on the right. */
export declare function CompareEntry({ name, href, where, meta, accent, children, }: {
    name: string;
    href?: string;
    where?: string;
    meta?: string;
    accent?: boolean;
    children?: ReactNode;
}): import("react").JSX.Element;
