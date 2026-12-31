import type { CommentSource, InlineComment, TextQuoteSelector } from './types.ts';
type TextSegment = {
    node: Text;
    start: number;
    end: number;
};
type TextIndex = {
    text: string;
    segments: TextSegment[];
};
export type CapturedSelection = {
    quote: TextQuoteSelector;
    headingId?: string;
    source?: CommentSource;
    range: Range;
};
export type HighlightKind = 'dk-comment' | 'dk-comment-addressed' | 'dk-comment-active' | 'dk-comment-draft';
/** Injects document-level `::highlight(...)` styles (shadow stylesheets cannot style light-DOM highlights). */
export declare function ensureHighlightStyles(): void;
/** Primary content container of a Darjeeling page, falling back to `document.body`. */
export declare function getContentRoot(): Element;
/** Builds a flat text representation of visible text nodes under `root`, separating distinct blocks with `\n`. */
export declare function buildTextIndex(root?: Node): TextIndex;
/** Parses `data-dk-source="<relPath>:<startLine>-<endLine>"`. */
export declare function parseSourceAttr(raw: string | null | undefined): CommentSource | undefined;
/** Captures a DOM Range into a W3C TextQuoteSelector + headingId + MDX source location. */
export declare function captureSelection(range: Range): CapturedSelection | null;
/** Re-anchors a TextQuoteSelector to a live DOM Range on the current page, or null if unanchored. */
export declare function anchorQuote(quote: TextQuoteSelector, source?: CommentSource, prebuiltIndex?: TextIndex): Range | null;
/** Anchors all comments for the current page in one pass over the DOM text index. */
export declare function anchorPageComments(comments: readonly InlineComment[]): Map<string, Range>;
/** Syncs all four CSS Custom Highlight groups without mutating the page DOM. */
export declare function syncHighlights(groups: {
    open: Range[];
    addressed: Range[];
    active: Range[];
    draft: Range[];
}): void;
/** Hit-tests `(x, y)` viewport coordinates against anchored comment ranges. */
export declare function hitTestComments(x: number, y: number, anchored: ReadonlyMap<string, Range>, commentsById: ReadonlyMap<string, InlineComment>): string | null;
/** Formats a CommentSource as `file:startLine-endLine` (or `file:line` when single-line). */
export declare function formatSource(source?: CommentSource): string;
export {};
