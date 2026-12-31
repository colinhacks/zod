/** An mdast node, as loosely as the plugins read it. */
type Node = any;
/** A code fence's attributes among `names`, and the meta string without them. */
export declare function parseCodeBlockAttributes(meta: string, names?: string[]): {
    rest: string;
    attributes: Record<string, string | number | null>;
};
/**
 * Consecutive code blocks with a `tab="…"` attribute become one `<CodeBlockTabs>`; inside a
 * `<CodeBlockTabs>` or `<Tabs>` the site writes itself, they become its tabs.
 */
export declare function remarkCodeTab(): (tree: Node) => void;
/** An `npm` block (or `package-install`, a package list) becomes a tab per package manager. */
export declare function remarkNpm(): (tree: Node) => void;
export {};
