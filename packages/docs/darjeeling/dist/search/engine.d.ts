/** A heading's section: the text under it, up to the next heading. The first section of a page has no heading. */
export type SearchSection = {
    /** The heading's anchor, without the `#`. */
    id?: string;
    /** The heading as it reads, its code in backticks. */
    title?: string;
    depth?: number;
    /** Paragraphs, list items and table rows, in order, each as it reads, its code in backticks. */
    text: string[];
    /** Code blocks, in order. */
    code?: string[];
};
export type SearchPage = {
    /** The page's address on the site, without the site's base path: `/`, `/install`. */
    url: string;
    title: string;
    description?: string;
    sections: SearchSection[];
};
export type SearchIndex = {
    version: 1;
    pages: SearchPage[];
};
type Range = [start: number, end: number];
/** Text as a result shows it: the parts that are code, and the parts that matched the query. */
export type Marked = {
    text: string;
    code: Range[];
    marks: Range[];
};
/** A section of a page that matched: its heading, the heading it sits under, and the text that matched or opens it. */
export type SectionResult = {
    href: string;
    trail?: string;
    title: Marked;
    excerpt?: Marked;
};
/** A page that matched, or that holds sections that did. */
export type PageResult = {
    href: string;
    title: Marked;
    excerpt?: Marked;
    /** Its sections that matched, best first. */
    sections: SectionResult[];
    /** Whether the page's best match is its first section here, not the page itself. */
    sectionLeads: boolean;
};
type Kind = 'title' | 'heading' | 'description' | 'text' | 'code';
type Token = {
    word: string;
    start: number;
    end: number;
    joined?: boolean;
};
type Unit = {
    page: number;
    section: number;
    kind: Kind;
    text: string;
    code: Range[];
    /** Its words in order, each between spaces, for a query of several words found side by side. */
    phrase: string;
    words: number;
    /** Where each word is in the text, worked out when a result first shows the unit. */
    tokens?: Token[];
};
type Section = {
    page: number;
    id?: string;
    depth: number;
    heading?: number;
    parent?: number;
    units: number[];
};
export type Prepared = {
    index: SearchIndex;
    units: Unit[];
    sections: Section[];
    /** Each page's sections, as indexes into `sections`; the first is the page's own (its title, description and opening text). */
    pages: number[][];
    postings: Map<string, number[]>;
    stems: Map<string, string[]>;
    vocabulary: string[];
};
/** The index as the search reads it. Built once, when the index arrives. */
export declare function prepare(index: SearchIndex): Prepared;
/**
 * The pages that match a query, best first, each with the sections of it that matched. A query
 * with no word of two characters or more matches nothing.
 */
export declare function search(prepared: Prepared, query: string, { pages: pageLimit, sections: sectionLimit }?: {
    pages?: number | undefined;
    sections?: number | undefined;
}): PageResult[];
export {};
