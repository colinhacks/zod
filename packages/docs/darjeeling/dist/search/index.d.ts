import type { SearchIndex } from './engine.ts';
export type { SearchIndex, SearchPage, SearchSection } from './engine.ts';
/** The search itself, as the dialog runs it, for a site that answers a query elsewhere (an API, an MCP server): `search(prepare(index), 'install')`. */
export { prepare, search, type Marked, type PageResult, type Prepared, type SectionResult } from './engine.ts';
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
