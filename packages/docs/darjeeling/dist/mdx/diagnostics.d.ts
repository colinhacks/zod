/** A hast node, as much of one as this file reads and writes. */
type HastNode = {
    type: string;
    tagName?: string;
    value?: string;
    properties?: Record<string, unknown>;
    children?: HastNode[];
};
/** A Shiki token, as much of one as this file splits. */
type Token = {
    content: string;
    offset: number;
};
/** The part of Shiki's transformer context the hooks read, and the lines the `code` hook has. */
type Context = {
    meta: object;
    options: {
        meta?: {
            __raw?: string;
        };
    };
};
type LinesContext = Context & {
    lines: HastNode[];
};
/** One error: its range (from 1, the end after its last character), its source and its message. */
export type Diagnostic = {
    start: Position;
    end: Position;
    source: string;
    message: string;
};
export type Position = {
    line: number;
    column: number;
};
/** The block's text without its `// @diagnostic:` lines, and the diagnostics they carry. */
export declare function readDiagnostics(code: string): {
    code: string;
    diagnostics: Diagnostic[];
};
/** A diagnostic as a directive line (its message escaped), for a remark plugin that writes them into a block. */
export declare function diagnosticDirective({ start, end, source, message }: Diagnostic): string;
/**
 * The pinned card of one error, a line of its own in the block: as many spaces as the column it
 * points at (from 0), then the card, the `^?` query's card with its arrow, holding the message and,
 * quieter after it, its source. On a phone it takes the block's width, as a query's card does
 * (style.css, "Pinned error cards").
 */
export declare function errorCard(column: number, message: string, source: string): HastNode;
/**
 * Puts each card after its line in the code element: after the line itself and after any card
 * already there, in order. Shiki separates lines with a newline text node, which a card, a block of
 * its own, takes the place of (as Twoslash's own lines do).
 */
export declare function insertCards(code: HastNode, lines: HastNode[], cards: {
    line: number;
    card: HastNode;
}[]): void;
/**
 * The Shiki transformer that draws a block's `// @diagnostic:` lines (above). A `ts twoslash` block
 * is left to Twoslash, whose `// @errors` this file's card draws too (./twoslash.ts).
 */
export declare const diagnosticsTransformer: {
    name: string;
    preprocess(this: Context, code: string): string | undefined;
    tokens<T extends Token>(this: Context, tokens: T[][]): T[][] | undefined;
    code(this: LinesContext, code: HastNode): void;
};
export {};
