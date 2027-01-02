/** An mdast, hast or estree node, as loosely as the plugins read it. */
type Node = any;
/** A node's text: its children's, joined, or its own value. */
export declare function flattenNode(node: Node): string;
/** An MDX `export let <name> = <expression>`, as an mdast node. */
export declare function mdxExport(name: string, expression: Node): Node;
/** `mdxExport` of a plain value. */
export declare const mdxValueExport: (name: string, value: unknown) => any;
/** Gives every heading its id, as `data.hProperties.id`. */
export declare function remarkHeading(): (root: Node) => void;
/**
 * Exports the page's headings as `toc`: `[!toc]` at a heading's end leaves it out, and `[toc]` keeps
 * it in the table of contents alone, out of the page.
 */
export declare function rehypeToc(): (tree: Node) => void;
export {};
