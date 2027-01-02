// A docs site's Vite plugins: its MDX collections (`docs` and the site's own, as `collections/server`
// and `collections/browser`), Tailwind 4, React's Fast Refresh, Darjeeling's renderer
// (./router/plugin.ts), `@` for the site's root, and what makes a large MDX page cheap to edit in
// `vite dev` (measured on Reylo's page on 2026-10-20). `vite.config.ts`:
//
//   export const collections = { sections: 'content/sections' };
//   export default defineConfig({
//     plugins: darjeeling({ mdx: async (environment) => (await import('./lib/mdx-options.ts')).mdxOptions(environment), collections }),
//   });
//
// `vite dev` draws each address on request; `vite build` writes the site to static files only
// (build/client), every route at each of its addresses.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import v8 from 'node:v8';
import vm from 'node:vm';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { frontmatterSchema } from "./collections.js";
import { commentsPlugin } from "./comments/plugin.js";
import { docsFolder, hiddenFiles } from "./mdx/page-files.js";
import { router } from "./router/plugin.js";
import { docsRoutes } from "./routes.js";
export { frontmatterSchema } from "./collections.js";
const MDX = /\.mdx?(\?|$)/;
const JSX_RUNTIME = /^import \{([^}]*)\} from "react\/jsx(-dev)?-runtime";$/m;
/**
 * The compiled page made small, in `vite dev` only. Without it Vite gives the server's copy of the
 * page an inline source map of the whole page: Reylo's page module was 91.8 MB, 74 MB of it the map,
 * and the dev server reached 4.4–5.0 GB. The map is replaced by an empty one, the JSX runtime is
 * imported once into local constants (each call otherwise names the module), and characters above
 * U+00FF become `\u` escapes, so V8 keeps the source at one byte a character.
 */
function slim() {
    return {
        name: 'darjeeling:slim',
        apply: 'serve',
        transform: {
            filter: { id: MDX },
            handler(code, id) {
                const out = code
                    .replace(JSX_RUNTIME, (_, names, dev) => {
                    const constants = names.split(',').map((name) => {
                        const [imported, local = imported] = name.trim().split(/\s+as\s+/);
                        return `${local} = _jsxRuntime.${imported}`;
                    });
                    return `import * as _jsxRuntime from "react/jsx${dev ?? ''}-runtime"; const ${constants.join(', ')};`;
                })
                    .replace(/[Ā-￿]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
                return { code: out, map: { version: 3, sources: [id.split('?')[0]], names: [], mappings: '' } };
            },
        },
    };
}
let gc;
let gcTimers = [];
/** Collects the garbage 1, 5, 15 and 30 seconds after the latest compile, so V8 hands the compile's transient memory back. */
function collectAfterCompile() {
    try {
        if (!gc) {
            v8.setFlagsFromString('--expose-gc');
            gc = vm.runInNewContext('gc');
        }
    }
    catch {
        return;
    }
    for (const timer of gcTimers)
        clearTimeout(timer);
    gcTimers = [1000, 5000, 15000, 30000].map((ms) => setTimeout(() => gc(), ms).unref());
}
const RUNTIME = fileURLToPath(new URL(import.meta.url.endsWith('.ts') ? './collections-runtime.ts' : './collections-runtime.js', import.meta.url));
const SERVER = 'collections/server';
const escapeGlob = (file) => file.replace(/[\\()[\]{}!*?]/g, '\\$&');
/** A collection's files, but `exclude`'s, each a file or a folder. */
const glob = ({ name, dir: folder }, exclude, eager) => {
    const dir = escapeGlob(folder);
    const patterns = [`/${dir}/**/*.{mdx,md}`, ...exclude.map(escapeGlob).flatMap((file) => [`!/${dir}/${file}`, ...(/\.mdx?$/.test(file) ? [] : [`!/${dir}/${file}/**`])])];
    return `import.meta.glob(${JSON.stringify(patterns)}, ${JSON.stringify({ query: `?collection=${name}`, eager })})`;
};
/**
 * The site's collections: `collections/server` and `collections/browser`, and each of their files
 * compiled (./mdx/compile.ts) when it is imported as `<file>?collection=<name>`.
 *
 * One MDX compile per edit in `vite dev`, and one per page in the build. The browser's copy of a page
 * and the server's are two Vite environments, and each runs the transform, so every edit compiled the
 * page twice on one thread, and the build compiled every page twice, once for the client bundle and
 * again for the server's (9.8 s of Reylo's 28.9 s build, 2026-11-20). The compile is memoized by the
 * file and its source, so the environment that asks second takes the first one's output (both
 * compile with the same options, so the output is the same), and the files the compile watched (a
 * remark plugin's dependencies) are watched for it too, so an edit to one of them reaches the page in
 * both environments.
 */
function collections({ mdx, collections: own = {}, comments }) {
    const options = mdx ?? (async (environment) => (await import("./mdx/options.js")).docsMdxOptions(environment));
    const pages = { name: 'docs', dir: '', exclude: [], schema: frontmatterSchema, mdx: options };
    const list = [
        pages,
        ...Object.entries(own).map(([name, config]) => {
            // Each is an export of `collections/server`.
            if (!/^[A-Za-z_$][\w$]*$/.test(name) || name === 'docs')
                throw new Error(`darjeeling: a collection's name is a JavaScript name other than \`docs\`, not ${JSON.stringify(name)}`);
            const { dir, schema } = typeof config === 'string' ? { dir: config, schema: undefined } : config;
            return { name, dir: dir.split(/[\\/]/).filter((part) => part && part !== '.').join('/'), exclude: [], schema, mdx: options };
        }),
    ];
    const byName = new Map(list.map((collection) => [collection.name, collection]));
    let root = process.cwd();
    const compilers = new Map();
    const compilerFor = (development) => {
        let compiler = compilers.get(development);
        if (!compiler)
            compilers.set(development, (compiler = import("./mdx/compile.js").then(({ createCompiler }) => createCompiler({ root, development, comments: comments !== false }))));
        return compiler;
    };
    const cache = new Map();
    return {
        name: 'darjeeling:collections',
        // One instance for every environment of the build, as the dev server has.
        sharedDuringBuild: true,
        configResolved(config) {
            root = config.root;
            Object.assign(pages, docsFolder(root));
        },
        resolveId: {
            filter: { id: /^collections\/(server|browser)$/ },
            handler: (id) => `\0${id}`,
        },
        load: {
            filter: { id: /^\0collections\/(server|browser)$/ },
            handler(id) {
                const runtime = JSON.stringify(RUNTIME);
                // A build leaves out each file it hides: what a collection holds is a script of the public
                // site, and a page's text stayed in one that nothing linked to.
                const files = (collection) => glob(collection, [...collection.exclude, ...hiddenFiles(path.join(root, collection.dir))], id === `\0${SERVER}`);
                // Each collection is awaited, a top-level await: the server's build then keeps each file's
                // module in a chunk of its own, as `collections/browser` imports it when a page renders;
                // without it Rolldown inlines the MDX modules into the server's chunk, and the browser's
                // collection stops loading each file as a chunk of its own.
                if (id === `\0${SERVER}`) {
                    return [
                        `import { serverCollection, serverDocs } from ${runtime};`,
                        ...list.map((collection) => `export const ${collection.name} = await ${collection === pages ? 'serverDocs' : 'serverCollection'}(${JSON.stringify(collection.dir)}, ${files(collection)});`),
                    ].join('\n');
                }
                return [
                    `import { browserCollection } from ${runtime};`,
                    `export default {`,
                    ...list.map((collection) => `  ${JSON.stringify(collection.name)}: browserCollection(${JSON.stringify(collection.dir)}, ${files(collection)}),`),
                    `};`,
                ].join('\n');
            },
        },
        // A page's output also depends on files other than its own (a statement another section
        // defines, captured types): any change Vite sees empties the cache, so the cache only ever
        // shares one compile between the two environments that ask for the same version.
        watchChange(id) {
            if (id.split(/[\\/]/).includes('.darjeeling'))
                return;
            cache.clear();
        },
        transform: {
            order: 'pre',
            filter: { id: /\.mdx?\?(?:.*&)?collection=/ },
            async handler(code, id) {
                const [file, query] = id.split('?', 2);
                const params = new URLSearchParams(query);
                if (params.has('raw'))
                    return null;
                const collection = byName.get(params.get('collection') ?? '');
                if (!collection)
                    throw new Error(`${file}: no collection named ${params.get('collection')} (darjeeling({ collections }) in vite.config.ts)`);
                const development = this.environment.mode === 'dev';
                const key = `${id}\0${development}\0${createHash('sha1').update(code).digest('hex')}`;
                const hit = cache.get(key);
                if (hit) {
                    const result = await hit.result;
                    for (const watched of hit.watched)
                        this.addWatchFile(watched);
                    return result;
                }
                for (const k of cache.keys())
                    if (k.startsWith(`${id}\0`))
                        cache.delete(k);
                const watched = [];
                const addDependency = (dependency) => {
                    watched.push(dependency);
                    this.addWatchFile(dependency);
                };
                const result = compilerFor(development)
                    .then((compile) => compile(code, file, collection, addDependency))
                    .then(({ code, map }) => ({ code, map: map, moduleType: 'js' }))
                    .finally(collectAfterCompile);
                cache.set(key, { result, watched });
                return result;
            },
        },
    };
}
/**
 * Each MDX file is its own Fast Refresh boundary, in `vite dev`, so an edit re-renders only that
 * file's content. The refresh runtime refuses an MDX module's update when it exports anything but
 * components, and its `toc`, `frontmatter` and `structuredData` exports are new objects after every
 * edit, so the update climbed to the route and re-rendered the whole page (about 3 s on Reylo's page).
 * This accepts `toc` and `frontmatter` when they are equal as JSON (otherwise the update climbs as
 * before, so a new heading still reaches the table of contents) and `structuredData`, the search
 * index, always: a section edit then reloads in under a second.
 *
 * It registers the module's `accept` handler at once: Vite clears a module's handlers when a new
 * version of it runs, so a handler registered only after an asynchronous import resolved missed an
 * update arriving in between (an edit makes two or three in a row: the file, the files its compile
 * watched, Tailwind's rescan), and 6 of 20 edits to a section never reached the browser (measured
 * under React Router, before Darjeeling's own renderer). The handler waits for the old exports inside
 * itself instead.
 */
function refreshBoundary() {
    return {
        name: 'darjeeling:refresh-boundary',
        apply: 'serve',
        enforce: 'post',
        transform: {
            filter: { id: /\.mdx(\?|$)/ },
            handler(code, id) {
                if (this.environment.config.consumer !== 'client' || !/\bexport\s+default\b/.test(code))
                    return null;
                const source = JSON.stringify(id.split('?')[0]);
                const footer = `
import * as __dkRefresh from "/@react-refresh";
if (import.meta.hot) {
  const __dkCurrentExports = __dkRefresh.__hmr_import(import.meta.url);
  __dkCurrentExports.then((currentExports) => __dkRefresh.registerExportsForReactRefresh(${source}, currentExports));
  import.meta.hot.accept(async (nextExports) => {
    if (!nextExports) return;
    const currentExports = await __dkCurrentExports;
    const accepted = (k) => k !== "default" && (k === "structuredData" || JSON.stringify(currentExports[k]) === JSON.stringify(nextExports[k]));
    const pick = (exports) => Object.fromEntries(Object.entries(exports).filter(([k]) => !accepted(k)));
    const invalidateMessage = __dkRefresh.validateRefreshBoundaryAndEnqueueUpdate(${source}, pick(currentExports), pick(nextExports));
    if (invalidateMessage) import.meta.hot.invalidate(invalidateMessage);
  });
}`;
                return { code: code + footer, map: null };
            },
        },
    };
}
/** The names a site imports the package by: `darjeeling`, and its own name where a fork publishes it under another. */
const NAMES = [...new Set(['darjeeling', JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).name])];
const readJson = (file) => {
    try {
        return JSON.parse(readFileSync(file, 'utf8'));
    }
    catch {
        return undefined;
    }
};
/** A dependency's package.json, from the package that depends on it: the first `node_modules` up the tree that has it. */
function packageJsonOf(dep, from) {
    for (let dir = path.dirname(from);; dir = path.dirname(dir)) {
        const file = path.join(dir, 'node_modules', dep, 'package.json');
        if (existsSync(file))
            return realpathSync(file);
        if (path.dirname(dir) === dir)
            return undefined;
    }
}
const hasEsm = (exports) => typeof exports === 'string' ? exports.endsWith('.mjs') : Array.isArray(exports) ? exports.some(hasEsm) : !!exports && typeof exports === 'object' && Object.entries(exports).some(([key, value]) => key === 'import' || key === 'module' || hasEsm(value));
const hasJs = (exports) => typeof exports === 'string' ? /\.[cm]?js$/.test(exports) : Array.isArray(exports) ? exports.some(hasJs) : !!exports && typeof exports === 'object' && Object.entries(exports).some(([key, value]) => key !== 'types' && hasJs(value));
/** Whether a package is CommonJS, which the dev server must pre-bundle. */
function isCommonJs(pkg, file) {
    if (pkg.module || pkg.type === 'module')
        return false;
    if (pkg.exports)
        return !hasEsm(pkg.exports) && hasJs(pkg.exports);
    if (pkg.main)
        return ['', '.js', '.cjs'].includes(path.extname(pkg.main));
    return existsSync(path.join(path.dirname(file), 'index.js'));
}
const subpaths = (exports) => {
    if (!exports || typeof exports !== 'object' || Array.isArray(exports))
        return ['.'];
    const keys = Object.keys(exports).filter((key) => key.startsWith('.'));
    if (keys.length === 0)
        return ['.'];
    return keys.filter((key) => (key === '.' || /^\.\/[^*.]+$/.test(key)) && hasJs(exports[key]));
};
/**
 * The CommonJS packages darjeeling's own modules reach, for the dev server to pre-bundle, as
 * `darjeeling > …` chains, which Vite resolves from the package. darjeeling is served as source
 * (`optimizeDeps.exclude` below), so the dev server looks for no CommonJS package under it, and the
 * browser cannot load one unbundled: Base UI's `use-sync-external-store` left the page unhydrated.
 * Each package is crawled once, by its shortest chain (adapted; see THIRD_PARTY_LICENSES).
 */
function ownCommonJs() {
    const self = realpathSync(fileURLToPath(new URL('../package.json', import.meta.url)));
    const pkg = readJson(self);
    if (!pkg?.name)
        return [];
    const include = new Map();
    const subpathsOf = new Map();
    const seen = new Set([self]);
    const queue = [[self, pkg, [pkg.name]]];
    for (let next = queue.shift(); next; next = queue.shift()) {
        const [file, current, chain] = next;
        for (const dep of Object.keys(current.dependencies ?? {})) {
            if (['vite', 'waku', 'shiki'].includes(dep))
                continue;
            const depFile = packageJsonOf(dep, file);
            const depPkg = depFile && readJson(depFile);
            if (!depFile || !depPkg || seen.has(depFile))
                continue;
            seen.add(depFile);
            const depChain = [...chain, dep];
            if (isCommonJs(depPkg, depFile)) {
                include.set(depFile, depChain.join(' > '));
                subpathsOf.set(depFile, subpaths(depPkg.exports));
            }
            else
                queue.push([depFile, depPkg, depChain]);
        }
    }
    return [...include].flatMap(([file, chain]) => subpathsOf.get(file).map((sub) => (sub === '.' ? chain : chain + sub.slice(1)))).sort();
}
/**
 * @vercel/og, Darjeeling's own dependency, by the address Node loads it from: resolved from
 * Darjeeling, so the server build finds it where the package manager put it (under nub or pnpm, not
 * in the site's own `node_modules`).
 */
const VERCEL_OG = import.meta.resolve('@vercel/og');
/**
 * The site's own dependencies, which its server build leaves to Node: each name in its package.json's
 * `dependencies` and `devDependencies` that is in its own `node_modules` (by that path, as Node looks
 * it up, not where a link leads), but Darjeeling, whose modules import what only Vite resolves.
 */
function siteDependencies(root) {
    const pkg = readJson(path.join(root, 'package.json'));
    const names = Object.keys({ ...pkg?.dependencies, ...pkg?.devDependencies });
    return names.filter((name) => !NAMES.includes(name) && existsSync(path.join(root, 'node_modules', name)));
}
/** What the server side never bundles: Node loads each (`serverExternals`). */
const SERVER_EXTERNAL = ['typescript', 'twoslash', '@vercel/og'];
/**
 * @vercel/og loads its WebAssembly with a `require` Vite's module runner cannot run, so Node loads it,
 * and the server build imports it by its file's address (`VERCEL_OG`), since the build's output lives
 * in the site and Node would look for it there. Twoslash and TypeScript load at build time on the
 * server side, never bundled, and the package itself always is: its pages import the site's own
 * `@/docs.config` and `collections/…`, which only the site's aliases resolve, so neither the dev
 * server's pre-bundling nor Node may load it.
 *
 * The server build leaves out those three, `react` and `react-dom`, and the site's own dependencies
 * (`siteDependencies`), and bundles everything else. Node resolves a package left out of the bundle at
 * run time from `build/server`, walking up the site's tree, not from where its importer really lives:
 * - a site's own dependency is in the site's `node_modules`, so Node finds it there, and its files
 *   beside it (PGlite, which Reylo's `/play` loader runs, reads `pglite.data` and its WebAssembly
 *   from beside its own module, and failed once bundled into `build/server/assets`);
 * - Darjeeling's own dependencies are nested under it (nub, pnpm), so Node would miss them, or find a
 *   parent directory's copy: Pullfrog's docs, in `docs/` under a Next.js app, loaded the app's Radix,
 *   which loaded the app's React beside the site's, and the prerender died on a null `useState`.
 *   Bundled, they come from where the build resolved them.
 * `react` and `react-dom` stay the site's one copy, which `react-dom/static` renders with. Vite takes
 * each name for its subpaths too (`react-dom/static`, `react/jsx-runtime`).
 */
function serverExternals() {
    return {
        name: 'darjeeling:server-externals',
        config: (user, { command }) => ({
            environments: { ssr: { build: { rollupOptions: { output: { paths: { '@vercel/og': VERCEL_OG } } } } } },
            optimizeDeps: { exclude: NAMES, include: command === 'serve' ? ownCommonJs() : [] },
            // The build resolves `use-sync-external-store/shim`, which Base UI imports, to React's
            // own `useSyncExternalStore` (adapted; see THIRD_PARTY_LICENSES).
            resolve: command === 'build' ? { alias: [{ find: /^use-sync-external-store\/shim$/, replacement: 'react' }] } : {},
            ssr: command === 'build'
                ? { noExternal: true, external: [...new Set(['react', 'react-dom', ...SERVER_EXTERNAL, ...siteDependencies(path.resolve(user.root ?? process.cwd()))])] }
                : { external: SERVER_EXTERNAL, noExternal: NAMES.flatMap((name) => [name, new RegExp(`^${name}/`)]) },
            define: { __DARJEELING_OG__: JSON.stringify(fileURLToPath(new URL(import.meta.url.endsWith('.ts') ? './og.tsx' : './og.js', import.meta.url))) },
        }),
    };
}
/**
 * `@` for the site's root, which Darjeeling's modules import the site's config (`@/docs.config`) and
 * stylesheet (`@/global.css`) by, unless the site's vite.config.ts names its own `@`. The site's
 * tsconfig still maps `@/*` for TypeScript.
 */
function siteAlias() {
    return {
        name: 'darjeeling:site-alias',
        config(user) {
            const alias = user.resolve?.alias;
            const own = Array.isArray(alias) ? alias.some((entry) => entry.find === '@') : !!alias && '@' in alias;
            if (own)
                return;
            return { resolve: { alias: [{ find: '@', replacement: path.resolve(user.root ?? process.cwd()) }] } };
        },
    };
}
/**
 * Stops the dev server and the build when darjeeling, or a plugin it loads, would run on a Vite that
 * isn't the site's: each brings its own `import … from 'vite'`, and a second copy of Vite is a second
 * module graph's worth of state that the site's server never sees. package.json keeps it from
 * happening on npm, nub and pnpm (build.mjs checks it); this names the two copies if it ever does.
 */
function oneVite() {
    return {
        name: 'darjeeling:one-vite',
        configResolved(config) {
            const vite = (from) => realpathSync(createRequire(from).resolve('vite'));
            const site = vite(path.join(config.root, 'package.json'));
            const own = createRequire(import.meta.url);
            for (const [name, from] of [['darjeeling', fileURLToPath(import.meta.url)], ['@vitejs/plugin-react', own.resolve('@vitejs/plugin-react')], ['@tailwindcss/vite', own.resolve('@tailwindcss/vite')]]) {
                const theirs = vite(from);
                if (theirs !== site)
                    throw new Error(`darjeeling: ${name} would run on a second Vite, ${theirs}, not the site's, ${site}. \`npm ls vite\` (or nub's or pnpm's \`why vite\`) shows what installed it.`);
            }
        },
    };
}
/**
 * The plugins of a docs site: `@` for its root, its collections, Tailwind 4, React's Fast Refresh,
 * Darjeeling's renderer over the site's routes (`docsRoutes()` unless it names its own), and
 * Darjeeling's own for `vite dev`.
 */
export function darjeeling({ routes, root, appDirectory, buildDirectory, comments, notFoundScripts, ...options } = {}) {
    return [
        oneVite(),
        siteAlias(),
        collections({ ...options, comments }),
        slim(),
        tailwindcss(),
        react(),
        refreshBoundary(),
        serverExternals(),
        ...(comments === false ? [] : [commentsPlugin()]),
        router({ routes: routes ?? docsRoutes(), root, appDirectory, buildDirectory, comments, notFoundScripts }),
    ];
}
