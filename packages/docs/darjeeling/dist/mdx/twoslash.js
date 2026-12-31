import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { defaultHoverInfoProcessor } from '@shikijs/twoslash/core';
import ts from 'typescript';
import { errorCard, insertCards } from "./diagnostics.js";
import { recordQueries } from "./remark-sections.js";
import { fileSystemTypesCache, transformerTwoslash } from "./twoslash-transformer.js";
export function mountPackage({ name, root, entries }) {
    const files = {
        [`node_modules/${name}/package.json`]: readFileSync(path.join(root, 'package.json'), 'utf8'),
    };
    const pending = [...entries];
    for (let file = pending.pop(); file; file = pending.pop()) {
        const key = `node_modules/${name}/${file}`;
        if (key in files)
            continue;
        const text = readFileSync(path.join(root, file), 'utf8');
        files[key] = text;
        // Only the import declarations; a package written this way names its own modules with their
        // .ts extension.
        for (const [, spec] of text.matchAll(/^(?:import|export)\b[^;]*?\sfrom\s+["'](\.{1,2}\/[^"']+\.ts)["']/gm)) {
            pending.push(path.posix.join(path.posix.dirname(file), spec));
        }
    }
    return files;
}
/**
 * TypeScript whose file system also holds `files`, by absolute path: what Twoslash reads through it
 * finds them as files on disk.
 */
function withFiles(files) {
    const dirs = new Set();
    for (const file of files.keys()) {
        for (let dir = path.posix.dirname(file); !dirs.has(dir) && dir !== path.posix.dirname(dir); dir = path.posix.dirname(dir))
            dirs.add(dir);
    }
    const sys = ts.sys;
    return {
        ...ts,
        sys: {
            ...sys,
            fileExists: (file) => files.has(file) || sys.fileExists(file),
            directoryExists: (dir) => dirs.has(dir) || sys.directoryExists(dir),
            readFile: (file, encoding) => files.get(file) ?? sys.readFile(file, encoding),
            realpath: (file) => (files.has(file) || dirs.has(file) ? file : (sys.realpath?.(file) ?? file)),
        },
    };
}
/**
 * The options every block is checked with; scripts and tests reach Twoslash through these too.
 *
 * The mounted packages are files of the file system TypeScript reads, under `root`, so TypeScript
 * parses each once and every block's program reuses it. As Twoslash's `extraFiles`, which Twoslash
 * writes into each block's program and empties after it, they were parsed and bound again for every
 * block: about 1 s a block on Reylo's site, whose mounted package is 44 files and 1.1 MB, so that a
 * page of 85 blocks took over a minute to compile with no cache on disk, past the 60 s Vite's dev
 * server gives a module (2026-12-12). Twoslash's own `fsMap` would hold them too, but it takes the
 * disk away from every block, and with it the site's `node_modules`.
 */
export function twoslashOptions({ packages = [], compilerOptions = {} } = {}, root = process.cwd()) {
    const vfsRoot = root.replace(/\\/g, '/');
    const files = Object.entries(Object.assign({}, ...packages.map(mountPackage)));
    return {
        vfsRoot,
        tsModule: withFiles(new Map(files.map(([file, text]) => [`${vfsRoot}/${file}`, text]))),
        compilerOptions: {
            // A mounted package's source imports its own modules with their .ts extension; nothing on
            // the site uses Twoslash's emit.
            allowImportingTsExtensions: true,
            noEmit: true,
            ...compilerOptions,
        },
    };
}
/**
 * A block with a `// @hover: <names>` line, written as Twoslash writes its own flags, keeps the
 * popups of the identifiers it names, every occurrence of each, and no other: the rest of its code
 * renders as plain highlighted code, with no popup and no dotted underline. The names are separated
 * by spaces or commas, and several such lines add up. A block without the line keeps every popup.
 * Errors and `^?` queries are kept whatever the line says, since they are not hovers.
 *
 * The line is taken out before Twoslash sees the code, not left to Twoslash as a custom tag:
 * Shiki's transformer passes Twoslash its own default tags on every call, which win over a
 * `customTags` given here, so Twoslash would refuse `@hover` as an unknown compiler flag.
 */
const hoverLine = /^\/\/\s?@hover:\s?(.*)\n?/gm;
function hoverNames(code) {
    const lines = [...code.matchAll(hoverLine)];
    if (!lines.length)
        return { code };
    const names = new Set(lines.flatMap((line) => line[1].split(/[\s,]+/).filter(Boolean)));
    return { code: code.replace(hoverLine, ''), names };
}
/** A block's name for the page's Markdown and the variant a copy of it shows (above). */
const blockLine = /^\/\/ @docs-block: (\w+)\n/m;
const variantLine = /^\/\/ @variant: (.*)\n/m;
/** The lockfile of the site, which names the versions of everything a block's result depends on. */
function lockfile(site) {
    for (const name of ['pnpm-lock.yaml', 'package-lock.json', 'bun.lock', 'yarn.lock']) {
        const file = path.join(site, name);
        if (existsSync(file))
            return readFileSync(file, 'utf8');
    }
    return '';
}
/**
 * Shiki's Twoslash transformer (./twoslash-transformer.ts) with the site's options, a cache on disk, the `@hover` directive,
 * shorter popups, and each error's message in a pinned card under its line.
 *
 * Each block's result is kept on disk under a hash of its code, which holds its hidden setup, so
 * the dev server checks again only the blocks an edit changed: without it every compile checked every
 * block, and the dev server's memory grew by gigabytes per edit until it stopped (Reylo's site,
 * 2026-10-11). The directory is named for everything else a result depends on (the mounted
 * packages' source, the compiler options, the site's dependencies), so none of it can go stale.
 */
export function docsTwoslash(options = {}) {
    const site = process.cwd();
    const twoslash = twoslashOptions(options, site);
    const limit = options.docsLimit ?? 400;
    const files = Object.assign({}, ...(options.packages ?? []).map(mountPackage));
    const key = createHash('sha256').update(JSON.stringify({ files, compilerOptions: twoslash.compilerOptions })).update(lockfile(site)).digest('hex').slice(0, 12);
    const processHoverInfo = (info) => {
        const text = defaultHoverInfoProcessor(info);
        return options.processHoverInfo ? options.processHoverInfo(text) : text;
    };
    const transformer = transformerTwoslash({
        twoslashOptions: twoslash,
        typesCache: fileSystemTypesCache(path.join(site, `node_modules/.cache/darjeeling/twoslash/${key}`)),
        rendererRich: {
            processHoverInfo,
            // A popup is about the page's own types: Node's documentation of process.env runs to a screen.
            processHoverDocs: (docs) => (docs.length > limit ? '' : docs),
        },
    });
    // The `@hover` line (`hoverNames` above) comes out before Twoslash runs, and Twoslash's result is
    // narrowed after it is read from the cache or made, so the cache keeps every block's whole result
    // and stays correct whatever the line says. The narrowing comes before Shiki splits the tokens at
    // each node and the renderer wraps them: the transformer keeps the result it renders on
    // `this.meta.twoslash`, the same object its later hooks read.
    //
    // The block's name, `// @docs-block:` (`remarkQueryBlocks` in ./remark-sections.ts), and its
    // variant, `// @variant:`, which a site writes into each copy of a block it shows once per variant,
    // come out before Twoslash runs too, and what each query shows is recorded under them, as the popup
    // shows it, for the page's Markdown.
    const preprocess = transformer.preprocess;
    transformer.preprocess = function (source, shikiOptions) {
        const id = source.match(blockLine)?.[1];
        const variant = source.match(variantLine)?.[1]?.trim() ?? '';
        const { code, names } = hoverNames(source.replace(blockLine, '').replace(variantLine, ''));
        const result = preprocess.call(this, code, shikiOptions);
        const meta = this.meta.twoslash;
        if (id && meta)
            recordQueries(id, variant, meta.nodes.flatMap((node) => (node.type === 'query' ? [processHoverInfo(node.text)] : [])));
        if (names && meta)
            meta.nodes = meta.nodes.filter((node) => node.type !== 'hover' || names.has(node.target));
        return result;
    };
    // An error (`// @errors: 2322`) keeps Twoslash's squiggle under its range, and its message goes in
    // the pinned card every block's errors take (./diagnostics.ts), with `ts(2322)` after it as the
    // editor writes it, in place of Twoslash's line of red text under the line.
    const code = transformer.code;
    transformer.code = function (codeEl) {
        const result = code.call(this, codeEl) ?? codeEl;
        const errors = (this.meta.twoslash?.nodes ?? []).flatMap((node) => (node.type === 'error' ? [node] : []));
        if (!errors.length)
            return result;
        result.children = result.children.filter((child) => !(child.type === 'element' && String(child.properties?.class ?? '').split(' ').includes('twoslash-error-line')));
        insertCards(result, this.lines, errors.map((error) => ({ line: error.line, card: errorCard(error.character, error.text, `ts(${error.code})`) })));
        return result;
    };
    return transformer;
}
