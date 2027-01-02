import type { BuiltinLanguage, BuiltinTheme, CodeOptionsMultipleThemes, CodeToHastOptionsCommon, HighlighterGeneric, ShikiTransformer } from 'shiki';
export { decodeAnsiEscapes } from './ansi.ts';
type HighlightOptions = Omit<CodeToHastOptionsCommon, 'lang' | 'transformers'> & CodeOptionsMultipleThemes<BuiltinTheme>;
/** A hast node, as much of one as the terminal pass reads and writes. */
export type HastNode = {
    type: string;
    tagName?: string;
    value?: string;
    data?: {
        meta?: string;
    };
    properties?: Record<string, unknown>;
    children?: HastNode[];
};
/**
 * Strips ANSI escapes (and collapses CR/erase-line spinner frames) from a terminal/ansi/console
 * block for plain-text Markdown (`llms.txt`, `.md`, Copy Section). Command lines keep literal
 * `\e[` notation untouched (e.g. `printf '\e[32m'`).
 */
export declare function stripAnsiForMarkdown(lang: string, body: string): string;
export type TerminalHighlightPlan = {
    /** The language passed to Shiki's outer `codeToHast`. */
    shikiLang: string;
    /** The code passed to Shiki's outer `codeToHast`. */
    shikiCode: string;
    /** Optional Shiki transformer that applies prompt spans, dimmed output classes, and ANSI rendering. */
    transformer?: ShikiTransformer;
};
/**
 * Plans how `rehypeCode` highlights a terminal or shell code block.
 *
 * Returns `null` for ordinary blocks (non-shell/terminal languages, and shell blocks with no `$ `
 * prompt lines) so they keep their exact default Shiki path untouched.
 */
export declare function planTerminalHighlight(shiki: HighlighterGeneric<BuiltinLanguage, BuiltinTheme>, lang: string, code: string, codeOptions: HighlightOptions): TerminalHighlightPlan | null;
