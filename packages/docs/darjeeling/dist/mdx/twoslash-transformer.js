// Shiki's Twoslash transformer as every site sets it up (adapted; see THIRD_PARTY_LICENSES):
// TypeScript's own checker, made once per process, a hover rendered as a `<Popup>` whose trigger is
// the name and whose content is the type and its documentation, both drawn by
// ../components/twoslash.tsx, the documentation's Markdown highlighted with the block's own themes,
// and each block's result kept on disk. ./twoslash.ts adds the site's options to it.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { createTransformerFactory, rendererRich } from '@shikijs/twoslash/core';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { gfmFromMarkdown } from 'mdast-util-gfm';
import { defaultHandlers, toHast } from 'mdast-util-to-hast';
import { ShikiError } from 'shiki/core';
import { createTwoslasher } from 'twoslash/core';
// TypeScript 6.0.3 for Twoslash, Darjeeling's own: a site's `tsc` keeps its own TypeScript.
import ts from 'typescript';
const require = createRequire(import.meta.url);
/** The class a popup and the copy button leave out of what a block copies. */
const ignoreClass = 'dk-copy-ignore';
/**
 * TypeScript's checker, made the first time a block needs it and shared by every transformer, and let
 * go 10 seconds after the last block it checked. It holds a program for each set of compiler options
 * the blocks use, about 460 MB on Reylo's pages, which a dev server kept for as long as it ran once
 * it had checked one block its cache on disk had not got: in a new checkout, every block of every
 * page (2026-12-09). A later block that the cache has not got makes it again, about 0.75 s on Reylo's site.
 */
let instance;
let release;
/**
 * A block's Twoslash result on disk, under `dir`, by a hash of its code. `dir` is one of a folder of
 * them, named for what the results depend on (./twoslash.ts), and a new one takes the place of the
 * oldest past `KEPT`: a site whose `cacheKey` follows a library's source starts one at each edit of it.
 */
const KEPT = 8;
export function fileSystemTypesCache(dir) {
    const file = (code) => path.join(dir, `${createHash('SHA256').update(code).digest('hex').slice(0, 12)}.json`);
    return {
        init() {
            try {
                if (!mkdirSync(dir, { recursive: true }))
                    return;
                const caches = path.dirname(dir);
                const aged = readdirSync(caches).map((name) => path.join(caches, name)).filter((cache) => cache !== dir);
                aged.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
                for (const old of aged.slice(KEPT - 1))
                    rmSync(old, { recursive: true, force: true });
            }
            catch { }
        },
        read(code) {
            const at = file(code);
            if (!existsSync(at))
                return null;
            return JSON.parse(readFileSync(at, 'utf-8'));
        },
        write(code, data) {
            // Another process may have taken the folder for an old one.
            mkdirSync(dir, { recursive: true });
            writeFileSync(file(code), JSON.stringify(data), 'utf-8');
        },
    };
}
/** The name a block's code goes by before its first `// @filename:`, by its language. */
const UNNAMED = ['index.ts', 'index.tsx', 'index.js', 'index.jsx'];
/**
 * Takes a block's files (`// @filename: app/todos.ts`) out of the checker. Every block shares
 * it, and Twoslash only empties a block's files once it is done, or leaves them whole when the block
 * throws: an empty `todos.ts` then stood in for a later block's `todos.tsx`, so a correct block failed
 * depending on what came before it on the page. A file of the site's own by the same name shows again
 * once a block's is gone, so its name leaves the program too, or the real one's declarations would
 * reach every later block. `deleteFile` takes only a file the program holds, and an emptied one isn't.
 */
function forgetFiles(check, code, root) {
    const names = [...UNNAMED, ...[...code.matchAll(/^[ \t]*\/\/\s?@filename:[ \t]*(.+?)[ \t]*$/gm)].map((line) => line[1])];
    const files = names.map((name) => path.posix.join(root.replace(/\\/g, '/'), name));
    for (const env of check.getCacheMap()?.values() ?? []) {
        for (const file of files) {
            env.sys.deleteFile?.(file);
            if (!env.sys.fileExists(file))
                continue;
            env.createFile(file, ' ');
            env.deleteFile(file);
            env.sys.deleteFile?.(file);
        }
    }
}
/** Shiki's Twoslash transformer, for ./rehype-code.ts, rendering its popups as ../components/twoslash.tsx's. */
export function transformerTwoslash(options = {}) {
    const { twoslashOptions = {}, rendererRich: rendererOptions, ...rest } = options;
    const get = () => {
        clearTimeout(release);
        release = setTimeout(() => (instance = undefined), 10_000).unref();
        return (instance ??= createTwoslasher({
            vfsRoot: process.cwd(),
            tsModule: ts,
            tsLibDirectory: path.dirname(require.resolve('typescript')),
            ...twoslashOptions,
            compilerOptions: {
                moduleResolution: ts.ModuleResolutionKind.Bundler,
                baseUrl: undefined,
                ...twoslashOptions.compilerOptions,
            },
        }));
    };
    const twoslasher = Object.assign((...args) => {
        const check = get();
        try {
            return check(...args);
        }
        finally {
            forgetFiles(check, args[0], twoslashOptions.vfsRoot ?? process.cwd());
        }
    }, { getCacheMap: () => get().getCacheMap() });
    const renderer = rendererRich({
        classExtra: ignoreClass,
        queryRendering: 'line',
        renderMarkdown,
        renderMarkdownInline,
        ...rendererOptions,
        hast: {
            hoverToken: { tagName: 'Popup' },
            hoverPopup: { tagName: 'PopupContent', properties: { class: ignoreClass } },
            hoverCompose: ({ popup, token }) => [popup, { type: 'element', tagName: 'PopupTrigger', properties: {}, children: [token] }],
            popupDocs: { class: 'prose twoslash-popup-docs' },
            popupTypes: {
                tagName: 'div',
                class: 'twoslash shiki dk-codeblock prose-no-margin',
                children: (nodes) => {
                    if (nodes.length === 1 && nodes[0].type === 'element' && nodes[0].tagName === 'pre')
                        return nodes;
                    return [{ type: 'element', tagName: 'code', properties: { class: 'twoslash-popup-code' }, children: nodes }];
                },
            },
            popupDocsTags: { class: 'prose twoslash-popup-docs twoslash-popup-docs-tags' },
            nodesHighlight: { class: 'highlighted-word twoslash-highlighted' },
            ...rendererOptions?.hast,
        },
    });
    // A query's line (`^?`) is wrapped in a span of its own.
    const lineQuery = renderer.lineQuery;
    renderer.lineQuery = function (...args) {
        const result = lineQuery.apply(this, args);
        const first = result[0];
        // A cast, since hast's type requires `properties` and this span has none.
        first.children[0] = { type: 'element', tagName: 'span', children: [first.children[0]] };
        return result;
    };
    return createTransformerFactory(twoslasher, renderer)({ explicitTrigger: true, ...rest });
}
/**
 * A popup's documentation, Markdown, as hast: a code block in it highlighted as the page's, with its
 * language loaded after the block (./rehype-code.ts's postprocess) when the highlighter has not got it.
 */
function renderMarkdown(md) {
    const mdast = fromMarkdown(md.replace(/{@link (?<link>[^}]*)}/g, '$1'), { mdastExtensions: [gfmFromMarkdown()] });
    const onCode = (lang, node) => this.codeToHast(node.value, { ...this.options, transformers: [], meta: node.meta ? { __raw: node.meta } : {}, lang }).children[0];
    const root = toHast(mdast, {
        handlers: {
            code: (state, node) => {
                const lang = node.lang;
                if (!lang)
                    return defaultHandlers.code(state, node);
                try {
                    return onCode(lang, node);
                }
                catch (e) {
                    const fallback = defaultHandlers.code(state, node);
                    if (e instanceof ShikiError) {
                        const meta = this.meta;
                        (meta._darjeeling_postprocess ??= []).push(async ({ highlighter }) => {
                            await highlighter.loadLanguage(lang);
                            Object.assign(fallback, onCode(lang, node));
                        });
                        return fallback;
                    }
                    if (e instanceof Error)
                        console.error(`[darjeeling] could not highlight a code block in a Twoslash popup: ${e.message}`);
                    return fallback;
                }
            },
        },
    });
    return root.children;
}
function renderMarkdownInline(md, context) {
    const text = context === 'tag:param' ? md.replace(/^(?<link>[\w$-]+)/, '`$1` ') : md;
    const children = renderMarkdown.call(this, text);
    if (children.length === 1 && children[0].type === 'element' && children[0].tagName === 'p')
        return children[0].children;
    return children;
}
