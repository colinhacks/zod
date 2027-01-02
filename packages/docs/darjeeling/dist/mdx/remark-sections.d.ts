type Node = {
    type: string;
    depth?: number;
    value?: string;
    position?: {
        start: {
            offset?: number;
        };
        end: {
            offset?: number;
        };
    };
    data?: {
        hProperties?: Record<string, unknown>;
    };
    properties?: Record<string, unknown>;
    children?: Node[];
};
type File = {
    value: unknown;
    data: Record<string, unknown>;
};
/**
 * A code block's id: its file's text without the frontmatter (which the compile does not see), the
 * block's own text, and how many identical blocks come before it in the file. A route that reads the
 * file finds the same id, and an edit to the file gives each of its blocks a new one, so no result
 * outlives the text it was made from.
 */
export declare function blockId(file: string, offset: number, block: string): string;
/** Records what one variant of a block shows for each of its queries, in order (./twoslash.ts). */
export declare function recordQueries(id: string, variant: string, texts: string[]): void;
/**
 * A page's source, or a part of one, as Markdown for an agent. Given the whole file the part comes
 * from and where in it the part starts, each query keeps the result the compile recorded for it.
 */
export declare function toAgentMarkdown(source: string, file?: {
    text: string;
    offset: number;
}): string;
/** Each h2 and h3 with its section's Markdown, `data-section`, and the section's place for `rehypeSections`. */
export declare function remarkSections(): (tree: Node, file: File) => void;
/**
 * Names each `ts twoslash` block that has a query with a first line, `// @docs-block: <id>`
 * (`blockId`), which darjeeling's Twoslash transformer takes out before Twoslash runs and under which
 * it records what each query shows. It runs before a site's own remark plugins, so a block a site
 * copies, once per variant, keeps the name of the block as it is written.
 */
export declare function remarkQueryBlocks(): (tree: Node, file: File) => void;
/**
 * Each heading's section Markdown again, after Twoslash has run in Shiki and recorded what the
 * section's queries show, so the copy button pastes each type the page shows; it runs after
 * `rehypeCode` (./rehype-code.ts).
 */
export declare function rehypeSections(): (tree: Node, file: File) => void;
/**
 * A page as Markdown, from its source files in the order the page shows them (the first holds the
 * frontmatter): its title as the h1, its description as a quote, then every file read as each
 * heading's copy button reads its section, each query with what the page shows for it, with each
 * link made absolute, a link to a section (`#…`) to the page's address and a link to another page
 * (`/…`) to the site's. `page` is the page's path on the site or its whole address, as `urlOf` gives it.
 * A site serves it as the page's own Markdown, to an agent that asks for
 * Markdown (HANDBOOK, "Markdown for agents"), and joins its pages' for `/llms.txt`. The query results
 * are the ones the site's last compile recorded, so the route runs after the page compiles, as a
 * route rendered at build time does.
 */
export declare function pageMarkdown(sources: readonly string[], { site, page }: {
    site: string;
    page?: string;
}): string;
export {};
