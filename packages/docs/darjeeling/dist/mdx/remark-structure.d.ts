/** An mdast node, as loosely as the plugin reads it. */
type Node = any;
export type StructuredData = {
    headings: {
        id: string;
        content: string;
    }[];
    contents: {
        heading: string | undefined;
        content: string;
    }[];
};
/** Collects the page's text as `structuredData`, on the file and as an export. */
export declare function remarkStructure(this: Node): (tree: Node, file: {
    data: Record<string, unknown>;
}) => void;
export {};
