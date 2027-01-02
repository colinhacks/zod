import type { SearchIndex } from './engine.ts';
export type { SearchIndex, SearchPage, SearchSection } from './engine.ts';
/** A page to index. */
export type SearchSource = {
    url: string;
    title: string;
    description?: string;
    /** The page's source file, or its files in the order the page shows them. Frontmatter is ignored. */
    source: string | readonly string[];
    /** The page's table of contents (`page.data.toc`): every heading's anchor, in order. */
    toc: readonly {
        url: string;
        depth: number;
    }[];
};
/** The site's search index, its pages in the order given: the order results fall back to. */
export declare function searchIndex(pages: readonly SearchSource[]): SearchIndex;
