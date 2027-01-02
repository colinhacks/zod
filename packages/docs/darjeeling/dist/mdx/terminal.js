// Terminal and shell transcript blocks: unselectable `$ ` / `> ` prompts, dimmed default output,
// and full Boron-grade ANSI escape rendering (SGR attributes, 16/256/truecolor + colon forms,
// OSC 8 hyperlinks, CR/erase-line spinner collapse, CSI/OSC stripping, and both raw ESC bytes and
// literal `\e[…` / `\x1b[…` / `\u001b[…` / `\033[…` notation in `.mdx`), while keeping promptless
// shell scripts and custom site `terminal` grammars working as before.
import { ANSI_THEME_KEYS, DEFAULT_DARK_PALETTE, DEFAULT_LIGHT_PALETTE, decodeAnsiEscapes, hasAnsiSequence, parseCssColor, renderAnsiToHastLines, rgbToHex, stripAnsi, stripRawAnsi, } from "./ansi.js";
export { decodeAnsiEscapes } from "./ansi.js";
const TERMINAL_LANGS = new Set(['terminal', 'console', 'ansi']);
const SHELL_LANGS = new Set(['bash', 'sh', 'shell', 'zsh', 'shellscript']);
const PROMPT_LANGS = new Set([...TERMINAL_LANGS, ...SHELL_LANGS]);
/** Whether a shell command line expects a PS2 (`> `) continuation on the next line. */
function isContinuedCommand(cmd) {
    const trimmed = cmd.trimEnd();
    if (trimmed.endsWith('\\') || trimmed.endsWith('|') || trimmed.endsWith('&&') || trimmed.endsWith('||'))
        return true;
    let quote = null;
    for (let i = 0; i < cmd.length; i++) {
        const ch = cmd[i];
        if (quote === "'") {
            if (ch === "'")
                quote = null;
        }
        else if (quote === '"') {
            if (ch === '\\')
                i++;
            else if (ch === '"')
                quote = null;
        }
        else {
            if (ch === '\\')
                i++;
            else if (ch === "'" || ch === '"')
                quote = ch;
        }
    }
    return quote !== null;
}
/**
 * Splits a prompt-bearing block into command lines (`$ `, continuation `> `, or bare continued
 * lines), output lines, and any leading preamble.
 *
 * When `leadingAsOutput` is true (`terminal`, `console`, `ansi`), lines before the first `$ ` are
 * classified as `'output'` so log preambles render dimmed and are stripped by Copy. Shell languages
 * (`bash`, `sh`, …) keep them as `'preamble'` so leading comments or setup lines stay highlighted
 * and copyable.
 */
function classifyLines(code, leadingAsOutput) {
    const lines = code.replaceAll('\r\n', '\n').split('\n');
    const classified = [];
    let seenPrompt = false;
    let inCommand = false;
    let cmdAcc = '';
    for (const line of lines) {
        if (line.startsWith('$ ')) {
            const text = line.slice(2);
            classified.push({ kind: 'command', prompt: '$ ', text });
            seenPrompt = true;
            inCommand = true;
            cmdAcc = text;
        }
        else if (inCommand && isContinuedCommand(cmdAcc)) {
            if (line.startsWith('> ')) {
                const text = line.slice(2);
                classified.push({ kind: 'command', prompt: '> ', text });
                cmdAcc += '\n' + text;
            }
            else {
                classified.push({ kind: 'command', prompt: '', text: line });
                cmdAcc += '\n' + line;
            }
        }
        else {
            inCommand = false;
            cmdAcc = '';
            classified.push({ kind: seenPrompt || leadingAsOutput ? 'output' : 'preamble', text: line });
        }
    }
    return classified;
}
/**
 * Strips ANSI escapes (and collapses CR/erase-line spinner frames) from a terminal/ansi/console
 * block for plain-text Markdown (`llms.txt`, `.md`, Copy Section). Command lines keep literal
 * `\e[` notation untouched (e.g. `printf '\e[32m'`).
 */
export function stripAnsiForMarkdown(lang, body) {
    if (!PROMPT_LANGS.has(lang))
        return body;
    const allowLiteral = TERMINAL_LANGS.has(lang);
    if (!hasAnsiSequence(body, allowLiteral))
        return body;
    const normalized = body.replaceAll('\r\n', '\n');
    const lines = normalized.split('\n');
    const hasPrompts = lines.some((line) => line.startsWith('$ '));
    if (!hasPrompts) {
        return stripAnsi(allowLiteral ? decodeAnsiEscapes(normalized) : normalized);
    }
    return classifyLines(normalized, allowLiteral)
        .map((entry) => {
        if (entry.kind === 'command') {
            return entry.prompt + stripRawAnsi(entry.text);
        }
        if (!hasAnsiSequence(entry.text, allowLiteral))
            return entry.text;
        return stripAnsi(allowLiteral ? decodeAnsiEscapes(entry.text) : entry.text);
    })
        .join('\n');
}
const textOf = (node) => (node.type === 'text' ? (node.value ?? '') : (node.children ?? []).map(textOf).join(''));
function addClass(node, name) {
    node.properties ??= {};
    if (Array.isArray(node.properties.className)) {
        if (!node.properties.className.includes(name))
            node.properties.className.push(name);
        return;
    }
    const current = typeof node.properties.class === 'string' ? node.properties.class.split(/\s+/).filter(Boolean) : [];
    if (!current.includes(name))
        current.push(name);
    node.properties.class = current.join(' ');
}
function hasClass(node, name) {
    const value = node.properties?.class ?? node.properties?.className;
    return (Array.isArray(value) ? value : String(value ?? '').split(/\s+/)).includes(name);
}
/** Creates the unselectable, non-copyable prompt span (`$ ` or `> `). */
function promptNode(prompt) {
    return {
        type: 'element',
        tagName: 'span',
        properties: { class: 'dk-prompt', 'aria-hidden': 'true' },
        children: [{ type: 'text', value: prompt }],
    };
}
/** Removes the first `count` characters from a line's HAST children (spanning across tokens if needed). */
function stripLeadingChars(nodes, count) {
    let remaining = count;
    const out = [];
    for (const node of nodes) {
        if (remaining <= 0) {
            out.push(node);
            continue;
        }
        if (node.type === 'text') {
            const value = node.value ?? '';
            if (value.length <= remaining) {
                remaining -= value.length;
            }
            else {
                out.push({ ...node, value: value.slice(remaining) });
                remaining = 0;
            }
        }
        else if (node.children?.length) {
            const len = textOf(node).length;
            if (len <= remaining) {
                remaining -= len;
            }
            else {
                const next = stripLeadingChars(node.children, remaining);
                remaining = 0;
                if (next.length)
                    out.push({ ...node, children: next });
            }
        }
    }
    return out;
}
/** Extracts Shiki's theme default foreground variables (`--shiki-light`, `--shiki-dark`, …) from `<pre>`'s inline style. */
function parseDefaultColors(style) {
    const colors = new Map();
    if (typeof style !== 'string')
        return colors;
    for (const decl of style.split(';')) {
        const colon = decl.indexOf(':');
        if (colon === -1)
            continue;
        const prop = decl.slice(0, colon).trim();
        const val = decl.slice(colon + 1).trim().toLowerCase();
        if (prop.startsWith('--shiki-') && !/-(?:bg|font-style|font-weight|text-decoration)$/.test(prop) && val) {
            colors.set(prop, val);
        }
    }
    return colors;
}
/**
 * Strips default-foreground `--shiki-*` color declarations from uncolored spans inside `.dk-term-out`
 * so plain output inherits `--dk-term-out` (dimmed), while explicitly colored spans (ANSI or grammar
 * colors) keep their vivid `--shiki-*` values untouched.
 */
function stripDefaultFgFromOutput(node, defaultColors) {
    if (!defaultColors.size)
        return;
    for (const child of node.children ?? []) {
        if (child.type !== 'element')
            continue;
        if (child.tagName === 'span' && typeof child.properties?.style === 'string') {
            const decls = [];
            let colorProps = 0;
            let allDefault = true;
            for (const raw of child.properties.style.split(';')) {
                const colon = raw.indexOf(':');
                if (colon === -1)
                    continue;
                const prop = raw.slice(0, colon).trim();
                const val = raw.slice(colon + 1).trim();
                if (!prop || !val)
                    continue;
                decls.push([prop, val]);
                const expected = defaultColors.get(prop);
                if (expected !== undefined) {
                    colorProps++;
                    if (val.toLowerCase() !== expected)
                        allDefault = false;
                }
            }
            if (colorProps > 0 && allDefault) {
                const kept = decls.filter(([prop]) => !defaultColors.has(prop)).map(([prop, val]) => `${prop}:${val}`);
                if (kept.length)
                    child.properties.style = kept.join(';');
                else
                    delete child.properties.style;
            }
        }
        stripDefaultFgFromOutput(child, defaultColors);
    }
}
/** Extracts the `.line` element children and `<pre>` default foregrounds from a Shiki `codeToHast` fragment. */
function highlightLines(shiki, code, lang, codeOptions) {
    const fragment = shiki.codeToHast(code, { ...codeOptions, lang, structure: 'classic' });
    const pre = fragment.children?.find((n) => n.type === 'element' && n.tagName === 'pre');
    const codeEl = pre?.children?.find((n) => n.type === 'element' && n.tagName === 'code');
    const lines = (codeEl?.children ?? []).filter((n) => n.type === 'element' && hasClass(n, 'line'));
    return { lines, defaultColors: parseDefaultColors(pre?.properties?.style) };
}
function normalizeHex(input, fallback) {
    if (!input)
        return fallback;
    const rgb = parseCssColor(input);
    return rgb ? rgbToHex(rgb) : fallback;
}
/** Resolves a theme's 16-color ANSI palette + fg/bg from the loaded Shiki theme, with clean fallbacks. */
function resolveThemePalette(shiki, theme, fallback) {
    let reg;
    try {
        if (typeof theme === 'string') {
            reg = shiki.getTheme(theme);
        }
        else if (theme && typeof theme === 'object') {
            const name = theme.name;
            reg = name ? shiki.getTheme(name) : theme;
        }
    }
    catch {
        reg = theme && typeof theme === 'object' ? theme : undefined;
    }
    const colors = reg?.colors;
    return {
        fg: normalizeHex(reg?.fg, fallback.fg),
        bg: normalizeHex(reg?.bg, fallback.bg),
        ansi: ANSI_THEME_KEYS.map((key, i) => normalizeHex(colors?.[key], fallback.ansi[i])),
    };
}
function interleaveNewlines(lines) {
    const out = [];
    for (const line of lines) {
        if (out.length)
            out.push({ type: 'text', value: '\n' });
        out.push(line);
    }
    return out;
}
/**
 * Plans how `rehypeCode` highlights a terminal or shell code block.
 *
 * Returns `null` for ordinary blocks (non-shell/terminal languages, and shell blocks with no `$ `
 * prompt lines) so they keep their exact default Shiki path untouched.
 */
export function planTerminalHighlight(shiki, lang, code, codeOptions) {
    if (!PROMPT_LANGS.has(lang))
        return null;
    const allowLiteralAnsi = TERMINAL_LANGS.has(lang);
    const customTerminalLoaded = lang === 'terminal' && shiki.getLoadedLanguages().includes('terminal');
    const normalizedCode = code.replaceAll('\r\n', '\n');
    const rawLines = normalizedCode.split('\n');
    const hasPrompts = rawLines.some((line) => line.startsWith('$ '));
    const themes = codeOptions.themes;
    const lightPalette = resolveThemePalette(shiki, themes?.light, DEFAULT_LIGHT_PALETTE);
    const darkPalette = resolveThemePalette(shiki, themes?.dark, DEFAULT_DARK_PALETTE);
    if (!hasPrompts) {
        if (lang === 'ansi' || ((lang === 'terminal' || lang === 'console') && hasAnsiSequence(normalizedCode, true))) {
            const rendered = interleaveNewlines(renderAnsiToHastLines(decodeAnsiEscapes(normalizedCode), {
                lightPalette,
                darkPalette,
                inOutput: false,
            }));
            const transformer = {
                name: 'darjeeling:ansi',
                code(codeEl) {
                    codeEl.children = rendered;
                },
            };
            return { shikiLang: 'plaintext', shikiCode: '', transformer };
        }
        if (lang === 'terminal') {
            if (!customTerminalLoaded)
                return { shikiLang: 'plaintext', shikiCode: code };
            return null;
        }
        return null;
    }
    const classified = classifyLines(normalizedCode, allowLiteralAnsi);
    const anyOutputAnsi = classified.some((entry) => entry.kind !== 'command' && hasAnsiSequence(entry.text, allowLiteralAnsi));
    // If the site registered its own `terminal` grammar (e.g. Reylo's `source.reylo-terminal`) and
    // no output line uses ANSI escape codes, keep the site's grammar intact across the whole block and
    // layer prompt spans + dimmed uncolored output on top.
    if (customTerminalLoaded && !anyOutputAnsi) {
        const transformer = {
            name: 'darjeeling:terminal',
            pre(pre) {
                const preNode = pre;
                const defaultColors = parseDefaultColors(preNode.properties?.style);
                const codeEl = preNode.children?.find((n) => n.type === 'element' && n.tagName === 'code');
                if (!codeEl?.children)
                    return;
                const lineNodes = codeEl.children.filter((n) => n.type === 'element' && hasClass(n, 'line'));
                for (let i = 0; i < Math.min(lineNodes.length, classified.length); i++) {
                    const lineNode = lineNodes[i];
                    const entry = classified[i];
                    if (entry.kind === 'command') {
                        addClass(lineNode, 'dk-term-cmd');
                        if (entry.prompt) {
                            const rest = stripLeadingChars(lineNode.children ?? [], entry.prompt.length);
                            lineNode.children = [promptNode(entry.prompt), ...rest];
                        }
                    }
                    else if (entry.kind === 'output') {
                        addClass(lineNode, 'dk-term-out');
                        stripDefaultFgFromOutput(lineNode, defaultColors);
                    }
                }
            },
        };
        return { shikiLang: 'terminal', shikiCode: normalizedCode, transformer };
    }
    const runs = [];
    for (const entry of classified) {
        const last = runs[runs.length - 1];
        if (last && last.kind === entry.kind)
            last.entries.push(entry);
        else
            runs.push({ kind: entry.kind, entries: [entry] });
    }
    const assembled = [];
    for (const run of runs) {
        const runText = run.entries.map((e) => e.text).join('\n');
        if (run.kind !== 'command' && hasAnsiSequence(runText, allowLiteralAnsi)) {
            const textToRender = allowLiteralAnsi ? decodeAnsiEscapes(runText) : runText;
            const ansiLines = renderAnsiToHastLines(textToRender, {
                lightPalette,
                darkPalette,
                inOutput: run.kind === 'output',
                lineClass: run.kind === 'output' ? 'dk-term-out' : undefined,
            });
            for (const lineNode of ansiLines) {
                if (assembled.length)
                    assembled.push({ type: 'text', value: '\n' });
                assembled.push(lineNode);
            }
            continue;
        }
        let runLang;
        if (run.kind === 'command') {
            runLang = SHELL_LANGS.has(lang) ? lang : 'plaintext';
        }
        else if (run.kind === 'preamble' && SHELL_LANGS.has(lang)) {
            runLang = lang;
        }
        else if (customTerminalLoaded) {
            runLang = 'terminal';
        }
        else {
            runLang = 'plaintext';
        }
        const { lines: runLines, defaultColors } = highlightLines(shiki, runText, runLang, codeOptions);
        for (let i = 0; i < run.entries.length; i++) {
            const entry = run.entries[i];
            const lineNode = runLines[i] ?? { type: 'element', tagName: 'span', properties: { class: 'line' }, children: [] };
            if (entry.kind === 'command') {
                addClass(lineNode, 'dk-term-cmd');
                if (entry.prompt) {
                    lineNode.children = [promptNode(entry.prompt), ...(lineNode.children ?? [])];
                }
            }
            else if (entry.kind === 'output') {
                addClass(lineNode, 'dk-term-out');
                stripDefaultFgFromOutput(lineNode, defaultColors);
            }
            if (assembled.length)
                assembled.push({ type: 'text', value: '\n' });
            assembled.push(lineNode);
        }
    }
    const transformer = {
        name: 'darjeeling:terminal',
        code(codeEl) {
            codeEl.children = assembled;
        },
    };
    return { shikiLang: 'plaintext', shikiCode: '', transformer };
}
