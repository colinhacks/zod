/** The 16 classic ANSI color names, in SGR index order (0-7 standard, 8-15 bright). */
export declare const NAMED_COLORS: readonly ["black", "red", "green", "yellow", "blue", "magenta", "cyan", "white", "blackBright", "redBright", "greenBright", "yellowBright", "blueBright", "magentaBright", "cyanBright", "whiteBright"];
export type NamedColor = (typeof NAMED_COLORS)[number];
export type AnsiColor = NamedColor | `ansi256:${number}` | `#${string}`;
export interface AnsiMarks {
    fg?: AnsiColor;
    bg?: AnsiColor;
    bold?: true;
    dim?: true;
    italic?: true;
    underline?: true;
    strikethrough?: true;
    inverse?: true;
    hidden?: true;
    href?: string;
}
export interface ParsedSpan {
    text: string;
    marks: AnsiMarks;
}
export interface ParsedLine {
    spans: ParsedSpan[];
}
export interface AnsiThemePalette {
    fg: string;
    bg: string;
    ansi: readonly string[];
}
export interface AnsiHastNode {
    type: string;
    tagName?: string;
    value?: string;
    properties?: Record<string, unknown>;
    children?: AnsiHastNode[];
}
/** How far SGR 2 pulls a color toward the background (matching Boron's DIM_BLEND). */
export declare const DIM_BLEND = 0.45;
/** Default GitHub-light ANSI 16 palette when a light theme omits `terminal.ansi*` entries. */
export declare const DEFAULT_LIGHT_PALETTE: AnsiThemePalette;
/** Default Boron dark ANSI 16 palette when a dark theme omits `terminal.ansi*` entries. */
export declare const DEFAULT_DARK_PALETTE: AnsiThemePalette;
export declare const ANSI_THEME_KEYS: readonly ["terminal.ansiBlack", "terminal.ansiRed", "terminal.ansiGreen", "terminal.ansiYellow", "terminal.ansiBlue", "terminal.ansiMagenta", "terminal.ansiCyan", "terminal.ansiWhite", "terminal.ansiBrightBlack", "terminal.ansiBrightRed", "terminal.ansiBrightGreen", "terminal.ansiBrightYellow", "terminal.ansiBrightBlue", "terminal.ansiBrightMagenta", "terminal.ansiBrightCyan", "terminal.ansiBrightWhite"];
export declare function xterm256(index: number, ansi16: readonly string[]): string;
export declare function isNamedColor(color: string): color is NamedColor;
export declare function colorFromAnsi256(index: number): AnsiColor | null;
export declare function parseAnsi256(color: AnsiColor): number | null;
export interface Rgb {
    r: number;
    g: number;
    b: number;
}
/** Parse `#rgb`, `#rrggbb`, `rgb(r g b)` or `rgb(r, g, b [/ a])`. */
export declare function parseCssColor(input: string): Rgb | null;
export declare function rgbToHex({ r, g, b }: Rgb): `#${string}`;
/** Mix `from` toward `to` by `amount` (0 = from, 1 = to). */
export declare function blend(from: string, to: string, amount: number): string;
export interface ParseOptions {
    trimTrailing?: boolean;
}
/**
 * Parse terminal output — ANSI SGR, CSI erase-line, OSC 8 hyperlinks, CR/BS/tabs — into styled
 * lines using a per-line cell buffer with a cursor (ported from Boron's `parseAnsi`).
 */
export declare function parseAnsi(input: string, options?: ParseOptions): ParsedLine[];
/** All escape sequences removed and spinners/CR collapsed, leaving clean readable text. */
export declare function stripAnsi(input: string): string;
/** Converts printable ANSI CSI and OSC escape notation (`\e[…`, `\x1b[…`, `\u001b[…`, `\033[…`) to real ESC. */
export declare function decodeAnsiEscapes(text: string): string;
/** Whether `text` contains ANSI escape sequences (or bare `\r` overwrites when `allowLiteral` is true). */
export declare function hasAnsiSequence(text: string, allowLiteral: boolean): boolean;
/** Strips raw ANSI escape sequences from a string without decoding literal `\e` notation. */
export declare function stripRawAnsi(text: string): string;
/**
 * Renders ANSI text into Darjeeling `.line` HAST nodes with dual light/dark `--shiki-*` CSS
 * variables, OSC 8 hyperlinks, and full Boron SGR/color/control fidelity.
 */
export declare function renderAnsiToHastLines(input: string, options: {
    lightPalette: AnsiThemePalette;
    darkPalette: AnsiThemePalette;
    inOutput?: boolean;
    lineClass?: string;
}): AnsiHastNode[];
