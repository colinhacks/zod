// Shiki on every code block (adapted; see THIRD_PARTY_LICENSES).
import { transformerNotationDiff, transformerNotationFocus, transformerNotationHighlight, transformerNotationWordHighlight, } from '@shikijs/transformers';
import { isSpecialLang } from 'shiki/core';
import { iconShortcuts, icons } from "./code-icons.js";
import { planTerminalHighlight } from "./terminal.js";
/**
 * The language and code of a `<pre><code class="language-…">`, and the code fence's meta string,
 * which `mdast-util-to-hast` keeps on the `code` element.
 */
function parsePre(node) {
    const head = node.children?.[0];
    if (!head || head.type !== 'element' || head.tagName !== 'code' || !head.properties)
        return;
    const classes = head.properties.className;
    const languageClass = Array.isArray(classes)
        ? classes.find((name) => typeof name === 'string' && name.startsWith('language-'))
        : undefined;
    return {
        lang: languageClass?.slice('language-'.length),
        code: textOf(head),
        meta: head.data?.meta ?? head.properties.metastring?.toString() ?? '',
    };
}
const textOf = (node) => node.children ? node.children.map(textOf).join('') : typeof node.value === 'string' ? node.value : '';
/** A code fence's attributes, as `title="…"`, `tab='…'`, `lineNumbers=10`, `maxLines=20`, or bare `noCopy` / `full` / `maxLines`. */
const attributeRegex = /(?<=^|\s)(?<name>[a-zA-Z0-9_-]+)(?:=(?:"([^"]*)"|'([^']*)'|(\d+)))?/g;
const attributeNames = ['title', 'tab', 'noCopy', 'lineNumbers', 'full', 'maxLines'];
/** What a code block's meta string gives Shiki's `meta`, which `CodeBlock` gets as props. */
function parseMeta(meta) {
    const data = {};
    const rest = meta.replaceAll(attributeRegex, (match, name, double, single, number) => {
        if (!attributeNames.includes(name))
            return match;
        const value = typeof number === 'string' ? Number(number) : (double ?? single ?? null);
        if (name === 'noCopy')
            data.allowCopy = 'false';
        else if (name === 'full')
            data['data-full'] = true;
        // A bare `maxLines` is 13 lines, which a long output (a schema, generated code, a terminal dump) scrolls past.
        else if (name === 'maxLines')
            data['data-max-lines'] = typeof value === 'number' && value > 0 ? value : 13;
        else if (name === 'lineNumbers') {
            data['data-line-numbers'] = true;
            if (typeof value === 'number')
                data['data-line-numbers-start'] = value;
        }
        else
            data[name] = value;
        return '';
    });
    data.__raw = rest;
    return data;
}
/** The language's icon, as HTML, on the `<pre>` as its `icon` property. */
const iconTransformer = (displayLang) => ({
    name: 'rehype-code:icon',
    pre(pre) {
        const lang = displayLang || this.options.lang;
        if (!lang)
            return;
        const icon = icons[lang in iconShortcuts ? iconShortcuts[lang] : lang] ?? icons.default;
        pre.properties.icon = `<svg viewBox="${icon.viewBox}"><path d="${icon.d}" fill="${icon.fill}" /></svg>`;
        return pre;
    },
});
/** A block with a `tab="…"` meta, wrapped in `<Tab value="…">`, for MDX options without `remarkCodeTab`, which groups the blocks instead. */
const transformerTab = {
    name: 'rehype-code:tab',
    root(root) {
        const value = this.options.meta?.tab;
        if (typeof value !== 'string')
            return root;
        console.warn('darjeeling: a code block with `tab="…"` reached the highlighter, so its page compiled without `remarkCodeTab` (darjeeling/mdx), which groups such blocks into tabs; `docsMdxOptions` includes it.');
        return {
            type: 'root',
            children: [
                {
                    type: 'mdxJsxFlowElement',
                    name: 'Tab',
                    data: { _codeblock: true },
                    attributes: [{ type: 'mdxJsxAttribute', name: 'value', value }],
                    children: root.children,
                },
            ],
        };
    },
};
/**
 * One space in each empty line of a block. A line is an element of its own, and a browser leaves an
 * empty one out of a selection, so code copied by hand lost its blank lines; the copy button takes
 * the space out again (../components/code-copy.tsx).
 */
const fillEmptyLines = (node) => {
    for (const child of node.children ?? []) {
        const { class: name, className } = child.properties ?? {};
        if (String(name ?? className ?? '').split(/[ ,]/).includes('line')) {
            if (textOf(child) === '')
                child.children = [{ type: 'text', value: ' ' }];
        }
        else
            fillEmptyLines(child);
    }
};
/** The comment notations: `// [!code highlight]`, `[!code word:…]`, `[!code ++]` and `[!code focus]`. */
export const notationTransformers = () => [
    transformerNotationHighlight({ matchAlgorithm: 'v3' }),
    transformerNotationWordHighlight({ matchAlgorithm: 'v3' }),
    transformerNotationDiff({ matchAlgorithm: 'v3' }),
    transformerNotationFocus({ matchAlgorithm: 'v3' }),
];
/**
 * One highlighter for the process, on Shiki's WebAssembly regex engine, which tokenizes as the
 * JavaScript one does and compiles Reylo's pages in 3.9 s instead of 8.6 s. Languages and themes
 * load into it as pages ask for them.
 */
let highlighter;
function getHighlighter() {
    if (highlighter)
        return highlighter;
    const created = import('shiki').then(({ createHighlighter, createOnigurumaEngine }) => createHighlighter({ langs: [], themes: [], engine: createOnigurumaEngine(import('shiki/wasm')) }));
    created.catch(() => {
        if (highlighter === created)
            highlighter = undefined;
    });
    return (highlighter = created);
}
/** A bundled Shiki theme as the page's highlighter has it, for a site that paints its own from it. */
export async function shikiTheme(name) {
    const shiki = await getHighlighter();
    await shiki.loadTheme(name);
    return shiki.getTheme(name);
}
/**
 * A rehype plugin that highlights every `<pre><code>` with Shiki: the GitHub themes with no default
 * colour, `plaintext` for a block with no language, the fence's `title`, `noCopy` and `lineNumbers` as props, and the language's icon.
 */
export function rehypeCode(options = {}) {
    const { langs, transformers = [], terminal = true, ...rest } = options;
    const codeOptions = {
        themes: { light: 'github-light', dark: 'github-dark' },
        defaultColor: false,
        ...rest,
    };
    const ready = (async () => {
        const shiki = await getHighlighter();
        await Promise.all([
            shiki.loadTheme(...Object.values(codeOptions.themes).filter(Boolean)),
            langs && shiki.loadLanguage(...langs),
        ]);
        return shiki;
    })();
    async function highlight(shiki, parsed) {
        const { lang = 'plaintext', code, meta } = parsed;
        if (!isSpecialLang(lang) && !shiki.getLoadedLanguages().includes(lang) && lang in shiki.getBundledLanguages()) {
            await shiki.loadLanguage(lang);
        }
        const raw = code.endsWith('\n') ? code.slice(0, -1) : code;
        const terminalPlan = terminal ? planTerminalHighlight(shiki, lang, raw, codeOptions) : undefined;
        let postprocess;
        const fragment = shiki.codeToHast(terminalPlan ? terminalPlan.shikiCode : raw, {
            ...codeOptions,
            lang: terminalPlan ? terminalPlan.shikiLang : lang,
            structure: 'classic',
            transformers: [
                ...(terminalPlan?.transformer ? [terminalPlan.transformer] : []),
                ...transformers,
                iconTransformer(lang),
                transformerTab,
                {
                    enforce: 'post',
                    root() {
                        postprocess = this.meta._darjeeling_postprocess;
                    },
                },
            ],
            meta: { __raw: meta, ...parseMeta(meta) },
        });
        if (postprocess?.length)
            await Promise.all(postprocess.map((run) => run({ highlighter: shiki })));
        fillEmptyLines(fragment);
        return fragment;
    }
    const stampSource = (node, source) => {
        if (node.type === 'element' && node.tagName === 'pre') {
            node.properties ??= {};
            node.properties['data-dk-source'] = source;
            return;
        }
        for (const child of node.children ?? [])
            stampSource(child, source);
    };
    return async (tree) => {
        const shiki = await ready;
        const queue = [];
        const walk = (parent) => {
            parent.children?.forEach((node, index) => {
                if (node.type !== 'element' || node.tagName !== 'pre')
                    return walk(node);
                const parsed = parsePre(node);
                if (!parsed)
                    return;
                const head = node.children?.[0];
                const source = node.properties?.['data-dk-source'] ??
                    node.properties?.dataDkSource ??
                    head?.properties?.['data-dk-source'] ??
                    head?.properties?.dataDkSource;
                queue.push(highlight(shiki, parsed).then((fragment) => {
                    if (typeof source === 'string')
                        stampSource(fragment, source);
                    parent.children[index] = fragment;
                }));
            });
        };
        walk(tree);
        await Promise.all(queue);
    };
}
