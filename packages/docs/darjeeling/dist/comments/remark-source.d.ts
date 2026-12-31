/** An mdast node, as loosely as the plugin reads it. */
type Node = {
    type?: string;
    position?: {
        start?: {
            line?: number;
        };
        end?: {
            line?: number;
        };
    };
    data?: {
        hProperties?: Record<string, unknown>;
        [key: string]: unknown;
    };
};
type File = {
    path?: string;
    cwd?: string;
};
/** Stamps `data-dk-source` on block mdast nodes using the file's path relative to `root`. */
export declare function remarkSource(root: string): (tree: Node, file: File) => void;
export {};
