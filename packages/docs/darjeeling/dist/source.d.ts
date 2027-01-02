import type { Root } from './page-tree.ts';
/** A page of the collection (`CollectionEntry`): its file and its frontmatter, compiled MDX and table of contents. */
export type DocEntry = {
    info: {
        path: string;
        fullPath: string;
    };
    title?: string;
    description?: string;
    icon?: string;
    unpublished?: boolean;
};
export type Page<Data extends DocEntry = DocEntry> = {
    /** The file, relative to the site's folder of pages. */
    path: string;
    absolutePath: string;
    /** `/` for `index.mdx`, `/<slug>` for any other. */
    url: string;
    slugs: string[];
    data: Data;
};
export type Source<Data extends DocEntry = DocEntry> = {
    /** The page at `slugs`, `[]` for the first. */
    getPage(slugs?: string[]): Page<Data> | undefined;
    /** Every page, in the collection's order. */
    getPages(): Page<Data>[];
    /** The pages under one root, the first one first and the rest by file name. */
    getPageTree(): Root;
};
export declare function createSource<Data extends DocEntry>(entries: Data[]): Source<Data>;
