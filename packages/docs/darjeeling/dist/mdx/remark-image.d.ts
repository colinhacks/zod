/** An mdast node, as loosely as the plugin reads it. */
type Node = any;
export declare function remarkImage(): (tree: Node, { dirname }: {
    dirname?: string;
}) => void;
export {};
