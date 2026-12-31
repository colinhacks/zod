// Boron-grade ANSI escape parser and HAST renderer (ported from boron's core/ansi, core/palette,
// core/style, and core/types, with zero external dependencies):
//   - Full SGR attributes: bold (1), dim/faint (2), italic (3), underline (4), inverse (7),
//     hidden (8), strikethrough (9), and partial resets (21, 22, 23, 24, 27, 28, 29, 39, 49, 0/empty)
//   - Full color support: 8 standard fg/bg (30-37, 40-47), 8 bright fg/bg (90-97, 100-107),
//     256-color (38;5;N, 48;5;N and colon 38:5:N, 48:5:N), 24-bit truecolor (38;2;R;G;B, 48;2;R;G;B
//     and ISO-8613-3 colon 38:2::R:G:B, 48:2::R:G:B)
//   - Terminal cell-buffer control handling: carriage return (\r), erase-line (\x1b[K / 0K / 1K / 2K),
//     backspace (\b), 8-column tabs (\t), non-SGR CSI stripping, OSC 8 hyperlinks, and DCS/OSC stripping
//   - Literal escape notation decoding (\e[...m, \x1b[...m, \u001b[...m, \033[...m, plus OSC 8)
const ESC = '\x1b';
const BEL = '\x07';
/** The 16 classic ANSI color names, in SGR index order (0-7 standard, 8-15 bright). */
export const NAMED_COLORS = [
    'black',
    'red',
    'green',
    'yellow',
    'blue',
    'magenta',
    'cyan',
    'white',
    'blackBright',
    'redBright',
    'greenBright',
    'yellowBright',
    'blueBright',
    'magentaBright',
    'cyanBright',
    'whiteBright',
];
/** How far SGR 2 pulls a color toward the background (matching Boron's DIM_BLEND). */
export const DIM_BLEND = 0.45;
/** Default GitHub-light ANSI 16 palette when a light theme omits `terminal.ansi*` entries. */
export const DEFAULT_LIGHT_PALETTE = {
    fg: '#24292e',
    bg: '#ffffff',
    ansi: [
        '#24292e', '#d73a49', '#28a745', '#dbab09', '#0366d6', '#5a32a3', '#1b7c83', '#6a737d',
        '#959da5', '#cb2431', '#22863a', '#b08800', '#005cc5', '#5a32a3', '#3192aa', '#d1d5da',
    ],
};
/** Default Boron dark ANSI 16 palette when a dark theme omits `terminal.ansi*` entries. */
export const DEFAULT_DARK_PALETTE = {
    fg: '#e1e4e8',
    bg: '#24292e',
    ansi: [
        '#1c1f2b', '#ff6b81', '#4ade80', '#fbbf24', '#60a5fa', '#c084fc', '#22d3ee', '#cbd5e1',
        '#4b5263', '#ff8797', '#86efac', '#fcd34d', '#93c5fd', '#d8b4fe', '#67e8f9', '#f1f5f9',
    ],
};
export const ANSI_THEME_KEYS = [
    'terminal.ansiBlack',
    'terminal.ansiRed',
    'terminal.ansiGreen',
    'terminal.ansiYellow',
    'terminal.ansiBlue',
    'terminal.ansiMagenta',
    'terminal.ansiCyan',
    'terminal.ansiWhite',
    'terminal.ansiBrightBlack',
    'terminal.ansiBrightRed',
    'terminal.ansiBrightGreen',
    'terminal.ansiBrightYellow',
    'terminal.ansiBrightBlue',
    'terminal.ansiBrightMagenta',
    'terminal.ansiBrightCyan',
    'terminal.ansiBrightWhite',
];
/** xterm's 6x6x6 color cube levels. */
const CUBE_LEVELS = [0, 95, 135, 175, 215, 255];
function hex(r, g, b) {
    const to = (n) => n.toString(16).padStart(2, '0');
    return `#${to(r)}${to(g)}${to(b)}`;
}
/** xterm-256 entries 16-255. Indices 0-15 come from the active theme instead. */
const XTERM_EXTENDED = (() => {
    const out = [];
    for (let r = 0; r < 6; r++) {
        for (let g = 0; g < 6; g++) {
            for (let b = 0; b < 6; b++) {
                out.push(hex(CUBE_LEVELS[r], CUBE_LEVELS[g], CUBE_LEVELS[b]));
            }
        }
    }
    for (let i = 0; i < 24; i++) {
        const v = 8 + i * 10;
        out.push(hex(v, v, v));
    }
    return out;
})();
export function xterm256(index, ansi16) {
    if (index < 16)
        return ansi16[index] ?? '#000000';
    return XTERM_EXTENDED[index - 16] ?? '#000000';
}
export function isNamedColor(color) {
    return NAMED_COLORS.includes(color);
}
export function colorFromAnsi256(index) {
    if (!Number.isInteger(index) || index < 0 || index > 255)
        return null;
    if (index < 16)
        return NAMED_COLORS[index];
    return `ansi256:${index}`;
}
export function parseAnsi256(color) {
    if (!color.startsWith('ansi256:'))
        return null;
    const n = Number.parseInt(color.slice('ansi256:'.length), 10);
    return Number.isInteger(n) && n >= 0 && n <= 255 ? n : null;
}
/** Parse `#rgb`, `#rrggbb`, `rgb(r g b)` or `rgb(r, g, b [/ a])`. */
export function parseCssColor(input) {
    const value = input.trim().toLowerCase();
    if (value.startsWith('#')) {
        const body = value.slice(1);
        if (body.length === 3 || body.length === 4) {
            const [r, g, b] = [body[0], body[1], body[2]];
            return {
                r: Number.parseInt(r + r, 16),
                g: Number.parseInt(g + g, 16),
                b: Number.parseInt(b + b, 16),
            };
        }
        if (body.length === 6 || body.length === 8) {
            return {
                r: Number.parseInt(body.slice(0, 2), 16),
                g: Number.parseInt(body.slice(2, 4), 16),
                b: Number.parseInt(body.slice(4, 6), 16),
            };
        }
        return null;
    }
    const fn = /^rgba?\(([^)]+)\)$/.exec(value);
    if (fn) {
        const parts = fn[1].split(/[\s,/]+/).filter(Boolean).map(Number);
        const [r, g, b] = parts;
        if (r === undefined || g === undefined || b === undefined)
            return null;
        if ([r, g, b].some(Number.isNaN))
            return null;
        return { r, g, b };
    }
    return null;
}
export function rgbToHex({ r, g, b }) {
    const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
    return hex(clamp(r), clamp(g), clamp(b));
}
/** Mix `from` toward `to` by `amount` (0 = from, 1 = to). */
export function blend(from, to, amount) {
    const a = parseCssColor(from);
    const b = parseCssColor(to);
    if (!a || !b)
        return from;
    return rgbToHex({
        r: a.r + (b.r - a.r) * amount,
        g: a.g + (b.g - a.g) * amount,
        b: a.b + (b.b - a.b) * amount,
    });
}
function colorToCss(color, palette) {
    if (isNamedColor(color))
        return palette.ansi[NAMED_COLORS.indexOf(color)] ?? palette.fg;
    const index = parseAnsi256(color);
    if (index !== null)
        return xterm256(index, palette.ansi);
    return color;
}
function initialState() {
    return {
        fg: null,
        bg: null,
        bold: false,
        dim: false,
        italic: false,
        underline: false,
        strikethrough: false,
        inverse: false,
        hidden: false,
        href: null,
    };
}
/** Resets SGR attributes (leaving active OSC 8 hyperlink intact, as real terminals do). */
function resetSgr(state) {
    state.fg = null;
    state.bg = null;
    state.bold = false;
    state.dim = false;
    state.italic = false;
    state.underline = false;
    state.strikethrough = false;
    state.inverse = false;
    state.hidden = false;
}
function stateToMarks(state) {
    return {
        ...(state.fg !== null ? { fg: state.fg } : {}),
        ...(state.bg !== null ? { bg: state.bg } : {}),
        ...(state.bold ? { bold: true } : {}),
        ...(state.dim ? { dim: true } : {}),
        ...(state.italic ? { italic: true } : {}),
        ...(state.underline ? { underline: true } : {}),
        ...(state.strikethrough ? { strikethrough: true } : {}),
        ...(state.inverse ? { inverse: true } : {}),
        ...(state.hidden ? { hidden: true } : {}),
        ...(state.href !== null ? { href: state.href } : {}),
    };
}
function marksEqual(a, b) {
    return (a.fg === b.fg &&
        a.bg === b.bg &&
        a.bold === b.bold &&
        a.dim === b.dim &&
        a.italic === b.italic &&
        a.underline === b.underline &&
        a.strikethrough === b.strikethrough &&
        a.inverse === b.inverse &&
        a.hidden === b.hidden &&
        a.href === b.href);
}
/** `[38, 2, r, g, b]` / `[38, 5, n]`, optionally with a T.416 colorspace slot. */
function colorFromSubParams(group) {
    const mode = group[1];
    if (mode === 5) {
        const index = group[2];
        return index === undefined || Number.isNaN(index) ? null : colorFromAnsi256(index);
    }
    if (mode === 2) {
        // T.416 allows an ignorable colorspace id at group[2], so take the last three.
        if (group.length < 5)
            return null;
        const tail = group.slice(-3);
        const [r, g, b] = tail;
        if (r === undefined || g === undefined || b === undefined)
            return null;
        if ([r, g, b].some(Number.isNaN))
            return null;
        return rgbToHex({ r, g, b });
    }
    return null;
}
function applySimpleCode(state, code) {
    switch (code) {
        case 0:
            resetSgr(state);
            return;
        case 1:
            state.bold = true;
            return;
        case 2:
            state.dim = true;
            return;
        case 3:
            state.italic = true;
            return;
        case 4:
            state.underline = true;
            return;
        case 7:
            state.inverse = true;
            return;
        case 8:
            state.hidden = true;
            return;
        case 9:
            state.strikethrough = true;
            return;
        case 21:
            state.bold = false;
            return;
        case 22:
            state.bold = false;
            state.dim = false;
            return;
        case 23:
            state.italic = false;
            return;
        case 24:
            state.underline = false;
            return;
        case 27:
            state.inverse = false;
            return;
        case 28:
            state.hidden = false;
            return;
        case 29:
            state.strikethrough = false;
            return;
        case 39:
            state.fg = null;
            return;
        case 49:
            state.bg = null;
            return;
        default:
            break;
    }
    if (code >= 30 && code <= 37)
        state.fg = NAMED_COLORS[code - 30];
    else if (code >= 40 && code <= 47)
        state.bg = NAMED_COLORS[code - 40];
    else if (code >= 90 && code <= 97)
        state.fg = NAMED_COLORS[code - 90 + 8];
    else if (code >= 100 && code <= 107)
        state.bg = NAMED_COLORS[code - 100 + 8];
}
function applySgr(state, raw) {
    if (raw === '') {
        resetSgr(state);
        return;
    }
    const groups = raw
        .split(';')
        .map((group) => group.split(':').map((value) => (value === '' ? 0 : Number.parseInt(value, 10))));
    let i = 0;
    while (i < groups.length) {
        const group = groups[i];
        const code = group[0] ?? 0;
        if ((code === 38 || code === 48) && group.length > 1) {
            const color = colorFromSubParams(group);
            if (color !== null) {
                if (code === 38)
                    state.fg = color;
                else
                    state.bg = color;
            }
            i += 1;
            continue;
        }
        if (code === 38 || code === 48) {
            const mode = groups[i + 1]?.[0];
            if (mode === 5) {
                const index = groups[i + 2]?.[0];
                const color = index === undefined || Number.isNaN(index) ? null : colorFromAnsi256(index);
                if (color !== null) {
                    if (code === 38)
                        state.fg = color;
                    else
                        state.bg = color;
                }
                i += 3;
                continue;
            }
            if (mode === 2) {
                const r = groups[i + 2]?.[0] ?? 0;
                const g = groups[i + 3]?.[0] ?? 0;
                const b = groups[i + 4]?.[0] ?? 0;
                const color = rgbToHex({ r, g, b });
                if (code === 38)
                    state.fg = color;
                else
                    state.bg = color;
                i += 5;
                continue;
            }
            i += 1;
            continue;
        }
        applySimpleCode(state, code);
        i += 1;
    }
}
function sanitizeHref(raw) {
    const trimmed = raw.trim();
    if (!trimmed)
        return null;
    try {
        const parsed = new URL(trimmed);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:')
            return trimmed;
        return null;
    }
    catch {
        return null;
    }
}
const TAB_WIDTH = 8;
/** A trailing run of plain spaces carries no information; a colored, underlined, or linked one does. */
function isTrimmableCell(cell) {
    return (cell.ch === ' ' &&
        cell.state.bg === null &&
        !cell.state.underline &&
        !cell.state.inverse &&
        cell.state.href === null);
}
function coalesce(cells, trimTrailing) {
    let end = cells.length;
    if (trimTrailing) {
        while (end > 0 && isTrimmableCell(cells[end - 1]))
            end -= 1;
    }
    const spans = [];
    const marksCache = new Map();
    const marksFor = (state) => {
        let marks = marksCache.get(state);
        if (!marks) {
            marks = stateToMarks(state);
            marksCache.set(state, marks);
        }
        return marks;
    };
    for (let i = 0; i < end; i++) {
        const cell = cells[i];
        const marks = marksFor(cell.state);
        const last = spans[spans.length - 1];
        if (last && marksEqual(last.marks, marks))
            last.text += cell.ch;
        else
            spans.push({ text: cell.ch, marks });
    }
    if (spans.length === 0)
        spans.push({ text: '', marks: {} });
    return { spans };
}
/**
 * Parse terminal output — ANSI SGR, CSI erase-line, OSC 8 hyperlinks, CR/BS/tabs — into styled
 * lines using a per-line cell buffer with a cursor (ported from Boron's `parseAnsi`).
 */
export function parseAnsi(input, options = {}) {
    const trimTrailing = options.trimTrailing ?? true;
    const lines = [];
    let cells = [];
    let col = 0;
    const state = initialState();
    let snapshot = { ...state };
    const commit = () => {
        snapshot = { ...state };
    };
    const write = (ch) => {
        while (cells.length < col)
            cells.push({ ch: ' ', state: snapshot });
        cells[col] = { ch, state: snapshot };
        col += 1;
    };
    const endLine = () => {
        lines.push(coalesce(cells, trimTrailing));
        cells = [];
        col = 0;
    };
    let i = 0;
    while (i < input.length) {
        const ch = input[i];
        if (ch === ESC) {
            const next = input[i + 1];
            if (next === '[') {
                let j = i + 2;
                while (j < input.length && /[<=>?]/.test(input[j]))
                    j += 1;
                const paramStart = j;
                while (j < input.length && /[0-9;:]/.test(input[j]))
                    j += 1;
                const params = input.slice(paramStart, j);
                while (j < input.length && input.charCodeAt(j) >= 0x20 && input.charCodeAt(j) <= 0x2f)
                    j += 1;
                const final = input[j];
                if (final === undefined)
                    break; // truncated escape at end of input
                if (final === 'm') {
                    applySgr(state, params);
                    commit();
                }
                else if (final === 'K') {
                    const mode = Number.parseInt(params.split(';')[0] || '0', 10) || 0;
                    if (mode === 0)
                        cells.length = Math.min(cells.length, col);
                    else if (mode === 1) {
                        for (let k = 0; k <= col && k < cells.length; k++)
                            cells[k] = { ch: ' ', state: snapshot };
                    }
                    else
                        cells.length = 0;
                }
                else if (final === 'G') {
                    const target = Number.parseInt(params.split(';')[0] || '1', 10) || 1;
                    col = Math.max(0, target - 1);
                }
                i = j + 1;
                continue;
            }
            if (next === ']') {
                // OSC string-terminated sequence (e.g. OSC 8 hyperlinks, window titles).
                let j = i + 2;
                let bodyEnd = j;
                while (j < input.length) {
                    if (input[j] === BEL) {
                        bodyEnd = j;
                        j += 1;
                        break;
                    }
                    if (input[j] === ESC && input[j + 1] === '\\') {
                        bodyEnd = j;
                        j += 2;
                        break;
                    }
                    j += 1;
                    bodyEnd = j;
                }
                const body = input.slice(i + 2, bodyEnd);
                if (body.startsWith('8;')) {
                    const secondSemi = body.indexOf(';', 2);
                    if (secondSemi !== -1) {
                        const uri = body.slice(secondSemi + 1);
                        state.href = uri === '' ? null : sanitizeHref(uri);
                        commit();
                    }
                }
                i = j;
                continue;
            }
            if (next === 'P' || next === 'X' || next === '^' || next === '_') {
                // DCS, SOS, PM, APC — drop the control envelope.
                let j = i + 2;
                while (j < input.length) {
                    if (input[j] === BEL) {
                        j += 1;
                        break;
                    }
                    if (input[j] === ESC && input[j + 1] === '\\') {
                        j += 2;
                        break;
                    }
                    j += 1;
                }
                i = j;
                continue;
            }
            i += 2;
            continue;
        }
        if (ch === '\n') {
            endLine();
            i += 1;
            continue;
        }
        if (ch === '\r') {
            if (input[i + 1] === '\n') {
                endLine();
                i += 2;
            }
            else {
                col = 0;
                i += 1;
            }
            continue;
        }
        if (ch === '\t') {
            const stop = Math.floor(col / TAB_WIDTH) * TAB_WIDTH + TAB_WIDTH;
            while (col < stop)
                write(' ');
            i += 1;
            continue;
        }
        if (ch === '\b') {
            col = Math.max(0, col - 1);
            i += 1;
            continue;
        }
        if (ch < ' ') {
            i += 1; // drop remaining C0 controls
            continue;
        }
        // Keep surrogate pairs (emoji, box-drawing supplements) in one cell.
        const code = input.codePointAt(i);
        const size = code > 0xffff ? 2 : 1;
        write(input.slice(i, i + size));
        i += size;
    }
    endLine();
    return lines;
}
/** All escape sequences removed and spinners/CR collapsed, leaving clean readable text. */
export function stripAnsi(input) {
    return parseAnsi(input)
        .map((line) => line.spans.map((span) => span.text).join(''))
        .join('\n');
}
/** Raw ANSI CSI / OSC / string-terminated escape sequence. */
const RAW_ANSI = /\x1b(?:\[|\]|[PX^_])/;
/** Printable ANSI CSI escape notation (`\e[31m`, `\x1b[38:2::255:136:0m`, `\u001b[2K`, `\033[?25l`). */
const LITERAL_CSI = /(?:\\e|\\x1[bB]|\\u001[bB]|\\033)\[[<=>?0-9;:]*[\x20-\x2f]*[\x40-\x7e]/;
const LITERAL_CSI_GLOBAL = /(?:\\e|\\x1[bB]|\\u001[bB]|\\033)(\[[<=>?0-9;:]*[\x20-\x2f]*[\x40-\x7e])/g;
/** Printable ANSI OSC escape notation (e.g. `\e]8;;https://example.com\e\\` or `\x1b]8;;https://...\x07`). */
const LITERAL_OSC = /(?:\\e|\\x1[bB]|\\u001[bB]|\\033)\][^\x07\x1b\r\n]*?(?:\\x07|\\u0007|\\a|\x07|\x1b\\|(?:\\e|\\x1[bB]|\\u001[bB]|\\033)(?:\\\\|\\(?!(?:e|x1[bB]|u001[bB]|033))))/;
const LITERAL_OSC_GLOBAL = /(?:\\e|\\x1[bB]|\\u001[bB]|\\033)(\][^\x07\x1b\r\n]*?)(?:\\x07|\\u0007|\\a|\x07|\x1b\\|(?:\\e|\\x1[bB]|\\u001[bB]|\\033)(?:\\\\|\\(?!(?:e|x1[bB]|u001[bB]|033))))/g;
/** Bare carriage return (not CRLF) used by terminal spinners / progress bars. */
const BARE_CR = /\r(?!\n)/;
/** Converts printable ANSI CSI and OSC escape notation (`\e[…`, `\x1b[…`, `\u001b[…`, `\033[…`) to real ESC. */
export function decodeAnsiEscapes(text) {
    return text.replace(LITERAL_OSC_GLOBAL, '\x1b$1\x07').replace(LITERAL_CSI_GLOBAL, '\x1b$1');
}
/** Whether `text` contains ANSI escape sequences (or bare `\r` overwrites when `allowLiteral` is true). */
export function hasAnsiSequence(text, allowLiteral) {
    if (RAW_ANSI.test(text))
        return true;
    if (!allowLiteral)
        return false;
    return LITERAL_CSI.test(text) || LITERAL_OSC.test(text) || BARE_CR.test(text);
}
/** Strips raw ANSI escape sequences from a string without decoding literal `\e` notation. */
export function stripRawAnsi(text) {
    return RAW_ANSI.test(text) ? stripAnsi(text) : text;
}
function resolveOneTheme(marks, palette, inOutput) {
    const hasFg = marks.fg !== undefined;
    const hasBg = marks.bg !== undefined;
    if (marks.hidden) {
        // SGR 8 conceals characters while keeping any cell background (matching Boron's paint.ts).
        let bg;
        if (marks.inverse)
            bg = hasFg ? colorToCss(marks.fg, palette) : palette.fg;
        else if (hasBg)
            bg = colorToCss(marks.bg, palette);
        return { color: 'transparent', bg };
    }
    if (marks.inverse) {
        const origFg = hasFg ? colorToCss(marks.fg, palette) : palette.fg;
        const origBg = hasBg ? colorToCss(marks.bg, palette) : palette.bg;
        let fg = origBg;
        const bg = origFg;
        if (marks.dim)
            fg = blend(fg, bg, DIM_BLEND);
        return { color: fg, bg };
    }
    const bg = hasBg ? colorToCss(marks.bg, palette) : undefined;
    if (marks.dim) {
        if (hasFg)
            return { color: blend(colorToCss(marks.fg, palette), bg ?? palette.bg, DIM_BLEND), bg };
        if (bg)
            return { color: blend(palette.fg, bg, DIM_BLEND), bg };
        return { color: inOutput ? 'var(--dk-term-out-dim)' : 'var(--dk-term-dim)' };
    }
    if (hasFg)
        return { color: colorToCss(marks.fg, palette), bg };
    return { bg };
}
function buildSpanStyle(marks, lightPalette, darkPalette, inOutput) {
    const light = resolveOneTheme(marks, lightPalette, inOutput);
    const dark = resolveOneTheme(marks, darkPalette, inOutput);
    const decls = [];
    if (light.color !== undefined)
        decls.push(`--shiki-light:${light.color}`);
    if (dark.color !== undefined)
        decls.push(`--shiki-dark:${dark.color}`);
    if (light.bg !== undefined)
        decls.push(`--shiki-light-bg:${light.bg}`);
    if (dark.bg !== undefined)
        decls.push(`--shiki-dark-bg:${dark.bg}`);
    if (marks.bold) {
        decls.push('--shiki-light-font-weight:700', '--shiki-dark-font-weight:700');
    }
    if (marks.italic) {
        decls.push('--shiki-light-font-style:italic', '--shiki-dark-font-style:italic');
    }
    const decoration = marks.underline && marks.strikethrough
        ? 'underline line-through'
        : marks.underline
            ? 'underline'
            : marks.strikethrough
                ? 'line-through'
                : undefined;
    if (decoration) {
        decls.push(`--shiki-light-text-decoration:${decoration}`, `--shiki-dark-text-decoration:${decoration}`);
    }
    return decls.length ? decls.join(';') : undefined;
}
/**
 * Renders ANSI text into Darjeeling `.line` HAST nodes with dual light/dark `--shiki-*` CSS
 * variables, OSC 8 hyperlinks, and full Boron SGR/color/control fidelity.
 */
export function renderAnsiToHastLines(input, options) {
    const { lightPalette, darkPalette, inOutput = false, lineClass } = options;
    const parsed = parseAnsi(input);
    return parsed.map((line) => {
        const children = [];
        const spans = line.spans;
        let i = 0;
        while (i < spans.length) {
            const span = spans[i];
            if (!span.text) {
                i += 1;
                continue;
            }
            if (span.marks.href) {
                const href = span.marks.href;
                const linkChildren = [];
                while (i < spans.length && spans[i].marks.href === href) {
                    const cur = spans[i];
                    if (cur.text) {
                        const style = buildSpanStyle(cur.marks, lightPalette, darkPalette, inOutput);
                        linkChildren.push({
                            type: 'element',
                            tagName: 'span',
                            properties: style ? { style } : {},
                            children: [{ type: 'text', value: cur.text }],
                        });
                    }
                    i += 1;
                }
                if (linkChildren.length) {
                    children.push({
                        type: 'element',
                        tagName: 'a',
                        properties: {
                            class: 'dk-term-link',
                            href,
                            target: '_blank',
                            rel: 'noopener noreferrer',
                        },
                        children: linkChildren,
                    });
                }
                continue;
            }
            const style = buildSpanStyle(span.marks, lightPalette, darkPalette, inOutput);
            children.push({
                type: 'element',
                tagName: 'span',
                properties: style ? { style } : {},
                children: [{ type: 'text', value: span.text }],
            });
            i += 1;
        }
        return {
            type: 'element',
            tagName: 'span',
            properties: { class: lineClass ? `line ${lineClass}` : 'line' },
            children,
        };
    });
}
