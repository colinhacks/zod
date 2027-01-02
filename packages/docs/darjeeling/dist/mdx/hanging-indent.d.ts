/** A hast node, as much of one as the hanging indent reads. */
type HastNode = {
    type: string;
    value?: string;
    children?: HastNode[];
    properties?: Record<string, unknown>;
};
/**
 * A Shiki transformer that writes each code line's own indent as `--indent`, so a line that wraps
 * on a narrow screen hangs two characters in from where the line starts, not from the block's edge
 * (style.css, "Code never scrolls sideways"). The type in a Twoslash popup is highlighted by a
 * second Shiki call with no transformers (./twoslash-transformer.ts's `renderMarkdown`), so its lines are
 * marked here too, at the root, once the popups are in the tree: on a phone a property such as
 * `kind: "click";` that wrapped came back at the popup's left edge, under the type's opening line.
 */
export declare const hangingIndent: {
    name: string;
    line(node: HastNode): void;
    root(node: HastNode): void;
};
export {};
