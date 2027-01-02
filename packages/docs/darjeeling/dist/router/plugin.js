// Darjeeling's renderer, a Vite plugin: the site's routes as modules of three virtual entries (the
// browser's, the server's, and the route table they share), each address drawn on request under the
// dev server, and under `vite build` the client and server built and every address written to a file
// in build/client. React Router did all of this before 5d4405b (HANDBOOK, "The renderer").
var __rewriteRelativeImportExtension = (this && this.__rewriteRelativeImportExtension) || function (path, preserveJsx) {
    if (typeof path === "string" && /^\.\.?\//.test(path)) {
        return path.replace(/\.(tsx)$|((?:\.d)?)((?:\.[^./]+?)?)\.([cm]?)ts$/i, function (m, tsx, d, ext, cm) {
            return tsx ? preserveJsx ? ".jsx" : ".js" : d && (!ext || !cm) ? m : (d + ext + "." + cm.toLowerCase() + "js");
        });
    }
    return path;
};
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createServerModuleRunner, parseAst } from 'vite';
import { sectionPage } from "../sections.js";
import { sectionCards } from "./section-cards.js";
import { dataPath, isStatic, stripBase, trimBase } from "./match.js";
const ROUTES = 'virtual:darjeeling/routes';
const CLIENT = 'virtual:darjeeling/client';
const SERVER = 'virtual:darjeeling/server';
/** Darjeeling's own modules, by absolute path: a `.js` beside this file once built, the source's `.tsx` in development. */
const own = (file) => fileURLToPath(new URL(import.meta.url.endsWith('.ts') ? file : file.replace(/\.tsx?$/, '.js'), import.meta.url));
/** A module of the build alone: the site's content as `collections/server` has it, and any file named `*.server.ts` (`darjeeling/page.server`), but one imported as its text or address (`?raw`, `?url`). */
const isServerModule = (id) => id === '\0collections/server' || /\.server\.[cm]?[jt]sx?(?:$|\?(?!(?:.*&)?(?:raw|url)\b))/.test(id);
/** Whether a module's source has a default export: a route without one only answers with a file. */
const hasDefault = (source) => /\bexport\s+default\b|\bexport\s*\{[^}]*\bas\s+default\b/.test(source);
/**
 * The keys of a node that hold a name rather than a reference: a property's, a method's, a label's.
 * `data.nav` and `{ nav: … }` don't use an import called `nav`; `{ nav }`, whose value is the
 * identifier, and `data[nav]` do.
 */
const NAME_KEYS = {
    MemberExpression: { key: 'property', unless: 'computed' },
    Property: { key: 'key', unless: 'computed' },
    MethodDefinition: { key: 'key', unless: 'computed' },
    PropertyDefinition: { key: 'key', unless: 'computed' },
    AccessorProperty: { key: 'key', unless: 'computed' },
    LabeledStatement: { key: 'label' },
    BreakStatement: { key: 'label' },
    ContinueStatement: { key: 'label' },
    ExportSpecifier: { key: 'exported' },
    JSXAttribute: { key: 'name' },
    JSXMemberExpression: { key: 'property' },
};
/**
 * Every name a node refers to, into `into`. A name a function declares for itself counts as the
 * module's (overcounting keeps an import, never drops one wrongly).
 */
function namesIn(node, into) {
    if (!node || typeof node !== 'object')
        return;
    if (Array.isArray(node)) {
        for (const child of node)
            namesIn(child, into);
        return;
    }
    const n = node;
    if (n.type === 'Identifier' && typeof n.name === 'string')
        into.add(n.name);
    if (n.type === 'JSXIdentifier' && typeof n.name === 'string')
        into.add(n.name);
    const named = NAME_KEYS[n.type];
    const skip = named && !(named.unless && n[named.unless]) ? named.key : undefined;
    for (const key in n)
        if (key !== 'type' && key !== 'start' && key !== 'end' && key !== skip)
            namesIn(n[key], into);
}
/** The names a top-level statement declares, for those that only declare: imports, functions, classes, variables. */
function declared(node) {
    if (node.type === 'FunctionDeclaration' || node.type === 'ClassDeclaration')
        return [node.id.name];
    if (node.type === 'VariableDeclaration') {
        const ids = node.declarations.map((d) => (d.id.type === 'Identifier' ? d.id.name : null));
        return ids.every(Boolean) ? ids : null;
    }
    return null;
}
/**
 * A route module for the browser: its `loader` taken out, then whatever only the loader used (the
 * imports of `darjeeling/page.server`, of `node:fs`), so none of it reaches the browser's bundle, as React
 * Router took a route's server half out.
 */
export function removeServerExports(code, exports = new Set(['loader', 'action', 'headers'])) {
    const body = parseAst(code, { lang: 'js' }).body;
    const cut = new Map();
    for (const node of body) {
        if (node.type !== 'ExportNamedDeclaration')
            continue;
        const declaration = node.declaration;
        if (declaration) {
            const names = declared(declaration);
            if (names?.every((name) => exports.has(name)))
                cut.set(node, '');
        }
        else if (!node.source) {
            const specifiers = node.specifiers;
            const kept = specifiers.filter((s) => !exports.has(s.exported.name));
            if (kept.length === specifiers.length)
                continue;
            node.specifiers = kept;
            cut.set(node, kept.length ? `export { ${kept.map((s) => (s.local.name === s.exported.name ? s.local.name : `${s.local.name} as ${s.exported.name}`)).join(', ')} };` : '');
        }
    }
    if (cut.size === 0)
        return null;
    // Then each import or top-level declaration nothing left names, until none is left.
    for (let changed = true; changed;) {
        changed = false;
        const live = body.filter((node) => cut.get(node) !== '');
        for (const node of live) {
            // The names the rest of the module uses (an import names nothing it uses itself).
            const used = new Set();
            for (const other of live)
                if (other !== node && other.type !== 'ImportDeclaration')
                    namesIn(other, used);
            if (node.type === 'ImportDeclaration') {
                const specifiers = node.specifiers;
                if (specifiers.length === 0)
                    continue; // a module imported for its effect: a stylesheet
                const kept = specifiers.filter((s) => used.has(s.local.name));
                if (kept.length === specifiers.length)
                    continue;
                changed = true;
                node.specifiers = kept;
                const text = (type) => kept.filter((s) => s.type === type).map((s) => code.slice(s.start, s.end));
                const named = text('ImportSpecifier');
                const parts = [...text('ImportDefaultSpecifier'), ...text('ImportNamespaceSpecifier'), ...(named.length ? [`{ ${named.join(', ')} }`] : [])];
                cut.set(node, parts.length ? `import ${parts.join(', ')} from ${JSON.stringify(node.source.value)};` : '');
            }
            else {
                const names = declared(node);
                if (!names || names.some((name) => used.has(name)))
                    continue;
                changed = true;
                cut.set(node, '');
            }
        }
    }
    let out = '';
    let at = 0;
    for (const node of body) {
        if (!cut.has(node))
            continue;
        out += code.slice(at, node.start) + cut.get(node);
        at = node.end;
    }
    return out + code.slice(at);
}
/**
 * The bare base, `/docs` under a base of `/docs/`, answered as the base itself, for the dev server and
 * `vite preview`. A host with `trailingSlash: false` (Vercel) serves the first page there, and `Link`
 * writes `/` as `/docs` (`withBase`); Vite's own base middleware would answer it with a 404.
 */
function bareBase(base) {
    const bare = trimBase(base);
    return (req, _res, next) => {
        if (bare && req.url) {
            const at = req.url.search(/[?#]/);
            const pathname = at === -1 ? req.url : req.url.slice(0, at);
            if (pathname === bare)
                req.url = base + (at === -1 ? '' : req.url.slice(at));
        }
        next();
    };
}
/**
 * The renderer: route table, dev server middleware, and the build of `build/client`.
 */
export function router(options) {
    const appDirectory = options.appDirectory ?? 'app';
    const buildDirectory = options.buildDirectory ?? 'build';
    let config;
    let root = process.cwd();
    let rootFile = '';
    let routes = [];
    let routeFiles = new Set();
    const setup = (projectRoot) => {
        root = projectRoot;
        const app = path.resolve(root, appDirectory);
        rootFile = options.root ? path.resolve(root, options.root) : own('../root.tsx');
        if (!existsSync(rootFile))
            throw new Error(`darjeeling: no root module at ${path.relative(root, rootFile)}, whose default export draws the document`);
        routes = options.routes.map((route) => {
            const abs = path.resolve(app, route.file);
            if (!existsSync(abs))
                throw new Error(`darjeeling: route ${route.path || '/'} names ${route.file}, which does not exist`);
            return { ...route, abs, resource: !hasDefault(readFileSync(abs, 'utf8')) };
        });
        routeFiles = new Set([rootFile, ...routes.map((route) => route.abs)]);
    };
    const routesModule = (client) => [
        `import * as root from ${JSON.stringify(rootFile)};`,
        `export { root };`,
        `export const base = ${JSON.stringify(config.base)};`,
        `export const routes = [`,
        ...routes.map((route) => `  { id: ${JSON.stringify(route.id)}, path: ${JSON.stringify(route.path)}, resource: ${route.resource}, load: ${client && route.resource ? '() => Promise.resolve({})' : `() => import(${JSON.stringify(route.abs)})`} },`),
        `];`,
    ].join('\n');
    /**
     * The dev server's runner of the server side, whose modules an edit marks stale rather than reloads:
     * Vite's own runner re-ran every module of the server side as soon as a file changed (none of them
     * accepts an update, so each edit was a "program reload"), on the thread that sends the browser its
     * update, which then arrived a second or two late. A stale module runs again on the next request.
     */
    let runner;
    const runnerOf = (server) => {
        if (!runner) {
            runner = createServerModuleRunner(server.environments.ssr, { hmr: false });
            server.httpServer?.once('close', () => void runner?.close());
        }
        return runner;
    };
    const invalidate = (ids, files) => {
        if (!runner)
            return;
        const graph = runner.evaluatedModules;
        const stale = new Set();
        const mark = (id) => {
            const node = graph.getModuleById(id);
            if (!node || stale.has(id))
                return;
            stale.add(id);
            for (const importer of node.importers)
                mark(importer);
        };
        for (const id of ids)
            mark(id);
        for (const file of files)
            for (const node of graph.getModulesByFile(file) ?? [])
                mark(node.id);
        for (const id of stale)
            graph.invalidateModule(graph.getModuleById(id));
    };
    const virtual = {
        name: 'darjeeling:router',
        config(user) {
            setup(path.resolve(user.root ?? process.cwd()));
            const out = path.resolve(root, buildDirectory);
            // Under a base (Pullfrog's `/docs/`), the whole site goes in that directory of build/client, its
            // pages, Vite's assets and the files of public/ alike, as the host serves it; 404.html stays at the top.
            const site = path.join(out, 'client', trimBase(user.base ?? '/'));
            return {
                appType: 'custom',
                optimizeDeps: {
                    entries: [...routeFiles].map((file) => path.relative(root, file)).filter((file) => !file.startsWith('..')),
                    include: ['react', 'react/jsx-runtime', 'react/jsx-dev-runtime', 'react-dom', 'react-dom/client'],
                },
                environments: {
                    client: {
                        build: { outDir: site, manifest: true, rollupOptions: { input: { client: CLIENT } } },
                    },
                    ssr: {
                        build: { outDir: path.join(out, 'server'), rollupOptions: { input: { server: SERVER } } },
                    },
                },
                builder: {
                    async buildApp(builder) {
                        const started = performance.now();
                        rmSync(path.join(out, 'client'), { recursive: true, force: true });
                        await builder.build(builder.environments.client);
                        await builder.build(builder.environments.ssr);
                        const count = await prerender(config, path.join(out, 'client'), site, path.join(out, 'server'));
                        config.logger.info(`darjeeling: built the site and wrote its ${count} addresses to ${path.relative(root, path.join(out, 'client'))} in ${((performance.now() - started) / 1000).toFixed(1)} s`);
                    },
                },
            };
        },
        configResolved(resolved) {
            config = resolved;
        },
        resolveId: {
            filter: { id: /^virtual:darjeeling\// },
            handler(id) {
                if (id === ROUTES || id === CLIENT || id === SERVER)
                    return `\0${id}`;
            },
        },
        load: {
            filter: { id: /^\0virtual:darjeeling\// },
            handler(id) {
                const client = this.environment.config.consumer === 'client';
                if (id === `\0${ROUTES}`)
                    return routesModule(client);
                if (id === `\0${CLIENT}`) {
                    const dev = config.command === 'serve';
                    const devComments = dev && options.comments !== false;
                    return [
                        ...(dev
                            ? [
                                `import '@vitejs/plugin-react/preamble';`,
                                // A route module stays a Fast Refresh boundary though it exports \`meta\` and \`links\` beside its component.
                                `const files = new Set(${JSON.stringify([rootFile, ...routes.filter((route) => !route.resource).map((route) => route.abs)])});`,
                                `window.__getReactRefreshIgnoredExports = ({ id }) => (files.has(id) ? ['meta', 'links', 'handle'] : []);`,
                            ]
                            : []),
                        `import { start } from ${JSON.stringify(own('./client.tsx'))};`,
                        ...(devComments ? [`import { startComments } from ${JSON.stringify(own('../comments/client.ts'))};`] : []),
                        `import { routes, root, base } from ${JSON.stringify(ROUTES)};`,
                        dev
                            ? devComments
                                ? `start({ routes, root, base, dev: true, files: [...files] }).then(() => startComments({ base }));`
                                : `start({ routes, root, base, dev: true, files: [...files] });`
                            : `start({ routes, root, base, dev: false });`,
                    ].join('\n');
                }
                if (id === `\0${SERVER}`)
                    return [
                        `import { routes, root, base } from ${JSON.stringify(ROUTES)};`,
                        `export { resolve, renderPage, pageData, requestFor } from ${JSON.stringify(own('./server.tsx'))};`,
                        // Section cards run in the plugin so fonts resolve from Darjeeling, not the temporary server bundle.
                        `export { default as config } from '@/docs.config';`,
                        `export const site = { routes, root, base };`,
                    ].join('\n');
            },
        },
        // The browser's copy of a route module, without its loader.
        transform: {
            order: 'post',
            handler(code, id) {
                if (this.environment.config.consumer !== 'client')
                    return null;
                const file = id.split('?')[0];
                if (!routeFiles.has(file))
                    return null;
                const out = removeServerExports(code);
                return out === null ? null : { code: out, map: null };
            },
        },
        // A build-only module that reached the browser after all. Nothing would fail: every page would
        // load every other page's script (zod.dev's loaded 825 KB of them, 2026-12-23), and only a
        // warning about `node:fs` would say so.
        generateBundle(_, bundle) {
            if (this.environment.config.consumer !== 'client')
                return;
            const found = Object.values(bundle).flatMap((chunk) => (chunk.type === 'chunk' ? Object.entries(chunk.modules) : [])).filter(([id, { renderedLength }]) => renderedLength > 0 && isServerModule(id));
            if (!found.length)
                return;
            const name = (id) => (id.startsWith('\0') ? id.slice(1) : path.relative(root, id.split('?')[0]));
            // From the module back to the route that imports it, the shortest way.
            const wayTo = (id) => {
                const ways = [[id]];
                const seen = new Set([id]);
                for (let way = ways.shift(); way; way = ways.shift()) {
                    if (routeFiles.has(way[0].split('?')[0]))
                        return way;
                    for (const importer of this.getModuleInfo(way[0])?.importers ?? [])
                        if (!seen.has(importer))
                            (seen.add(importer), ways.push([importer, ...way]));
                }
                return [id];
            };
            const ways = [...new Set(found.map(([id]) => wayTo(id).map(name).join(' > ')))];
            this.error(`darjeeling: modules of the build alone are in the browser's scripts:\n${ways.map((way) => `  ${way}`).join('\n')}\n` +
                'The browser gets a route without its `loader` and the imports only the loader uses, so something else there uses one of these, or has a variable of the same name. Move that use into the loader and its result into what the loader returns, or rename the variable.');
        },
        // An edit marks the server side's modules stale (`runnerOf`), and nothing more happens there.
        hotUpdate: {
            handler({ file, modules }) {
                if (this.environment.name !== 'ssr')
                    return;
                invalidate(modules.flatMap((node) => (node.id ? [node.id] : [])), [file]);
                return [];
            },
        },
        configureServer(server) {
            // Before Vite's own middleware: the bare base (`/docs`) is the first page, as the host serves it.
            server.middlewares.use(bareBase(config.base));
            // After Vite's own middleware, so modules, stylesheets and `public/` are its to serve.
            return () => server.middlewares.use(async (req, res, next) => {
                try {
                    const answer = await serve(server, req.originalUrl ?? req.url ?? '/', req.method ?? 'GET');
                    if (!answer)
                        return next();
                    res.statusCode = answer.status;
                    answer.headers.forEach((value, name) => res.setHeader(name, value));
                    res.end(Buffer.from(await answer.arrayBuffer()));
                }
                catch (error) {
                    next(error);
                }
            });
        },
        configurePreviewServer(server) {
            // `vite preview` serves the build's files, and no page for an app of type `custom`: each page is
            // its folder's index.html, and an address with no file gets 404.html, as the host serves them.
            const out = path.resolve(root, buildDirectory, 'client');
            const site = path.join(out, trimBase(server.config.base));
            const build = path.dirname(out);
            if (existsSync(path.join(build, 'sections.json'))) {
                server.middlewares.use(async (req, res, next) => {
                    try {
                        const url = new URL(req.url ?? '/', 'http://localhost');
                        if (!url.searchParams.has('section') || (req.method !== 'GET' && req.method !== 'HEAD'))
                            return next();
                        const answer = await sectionPage(new Request(url, { method: req.method }), { buildDirectory: build });
                        if (answer.status === 404)
                            return next();
                        res.statusCode = answer.status;
                        answer.headers.forEach((value, name) => res.setHeader(name, value));
                        res.end(Buffer.from(await answer.arrayBuffer()));
                    }
                    catch (error) {
                        next(error);
                    }
                });
            }
            server.middlewares.use(bareBase(server.config.base));
            return () => server.middlewares.use((req, res, next) => {
                if (req.method !== 'GET' && req.method !== 'HEAD')
                    return next();
                const page = path.join(site, decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname), 'index.html');
                const found = page.startsWith(site + path.sep) && existsSync(page);
                const file = found ? page : path.join(out, '404.html');
                if (!existsSync(file))
                    return next();
                res.statusCode = found ? 200 : 404;
                res.setHeader('Content-Type', 'text/html; charset=utf-8');
                res.end(req.method === 'HEAD' ? undefined : readFileSync(file));
            });
        },
    };
    /** An address under the dev server: a page, its data (`dataPath`), or a route's file; null to leave it to Vite. */
    async function serve(server, url, method) {
        if (method !== 'GET' && method !== 'HEAD')
            return null;
        const env = server.environments.ssr;
        const entry = (await runnerOf(server).import(SERVER));
        const address = new URL(url, 'http://localhost');
        const pathname = stripBase(address.pathname, config.base);
        if (pathname === null)
            return null;
        const data = /^\/__data(\/.*)\.json$/.exec(pathname);
        if (data) {
            const page = data[1] === '/index' ? '/' : data[1];
            const resolved = await entry.resolve(entry.site, entry.requestFor(entry.site, address.origin, page));
            if (resolved.kind !== 'page' || resolved.error !== undefined)
                return new Response('Not found', { status: 404 });
            return new Response(entry.pageData(resolved), { headers: { 'Content-Type': 'application/json' } });
        }
        const resolved = await entry.resolve(entry.site, new Request(address));
        if (resolved.kind === 'file')
            return resolved.response;
        const files = [rootFile, ...(resolved.route ? [routes.find((route) => route.id === resolved.route.id).abs] : [])];
        // Vite's client goes in as a module of the page, so the document React hydrates is the one it drew
        // (`transformIndexHtml` adds it to the HTML instead, where hydration finds a script it never rendered).
        const styles = await Promise.all(stylesheets(env.moduleGraph.getModulesByFile.bind(env.moduleGraph), files).map((url) => cssOf(server, url)));
        const assets = { entry: `${config.base}@id/__x00__${CLIENT}`, modules: [`${config.base}@vite/client`], preloads: [], css: [], styles };
        let html;
        try {
            html = await entry.renderPage(entry.site, resolved, assets, true);
        }
        catch (error) {
            if (error instanceof Error)
                server.ssrFixStacktrace(error);
            html = await entry.renderPage(entry.site, { ...resolved, status: 500, error }, assets, true);
        }
        return new Response(html, { status: resolved.status, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    }
    /**
     * A stylesheet's CSS under the dev server, from the module the browser imports it as (as React
     * Router took it): served as a file of its own (\`?direct\`) it was a second module, which Tailwind
     * compiled again on every edit before the dev server sent the browser its update.
     */
    async function cssOf(server, url) {
        const code = (await server.environments.client.transformRequest(url))?.code ?? '';
        const css = /\bconst __vite__css = ("(?:[^"\\]|\\.)*")/.exec(code)?.[1];
        return css ? JSON.parse(css) : '';
    }
    /** The stylesheets the modules of `files` import, by the address the dev server serves them at, for the first paint. */
    function stylesheets(modulesOf, files) {
        const seen = new Set();
        const css = [];
        const visit = (node) => {
            if (seen.has(node))
                return;
            seen.add(node);
            // A stylesheet a module imports; not the ones it imports itself, which its own compile takes in (`@import`).
            if (node.file && /\.(css|pcss|postcss|scss|sass|less|styl)$/.test(node.file)) {
                if (!node.url.includes('?'))
                    css.push(node.url);
                return;
            }
            for (const imported of node.importedModules)
                visit(imported);
        };
        for (const file of files)
            for (const node of modulesOf(file) ?? [])
                visit(node);
        return css;
    }
    /** Writes every address of every route to build/client, then the 404 page, and takes the server build away. */
    async function prerender(resolved, clientDir, site, serverDir) {
        const entry = (await import(__rewriteRelativeImportExtension(pathToFileURL(path.join(serverDir, 'server.js')).href)));
        const sections = entry.config.og?.sections;
        const previews = Object.create(null);
        const manifestFile = path.join(site, '.vite', 'manifest.json');
        const manifest = JSON.parse(readFileSync(manifestFile, 'utf8'));
        const base = resolved.base;
        const start = Object.entries(manifest).find(([, chunk]) => chunk.isEntry && chunk.name === 'client');
        if (!start)
            throw new Error('darjeeling: the client build has no entry');
        const assetsOf = (file) => {
            const files = [];
            const css = [];
            const seen = new Set();
            const visit = (key) => {
                if (seen.has(key) || !manifest[key])
                    return;
                seen.add(key);
                const chunk = manifest[key];
                files.push(chunk.file);
                css.push(...(chunk.css ?? []));
                for (const imported of chunk.imports ?? [])
                    visit(imported);
            };
            visit(start[0]);
            if (file)
                visit(path.relative(root, file).split(path.sep).join('/'));
            return { entry: base + start[1].file, preloads: [...new Set(files)].map((f) => base + f), css: [...new Set(css)].map((f) => base + f) };
        };
        const write = (file, body) => {
            mkdirSync(path.dirname(file), { recursive: true });
            writeFileSync(file, body);
        };
        const addresses = routes.flatMap((route) => (route.prerender ?? (isStatic(route.path) ? [`/${route.path}`] : [])).map((address) => ({ route, address })));
        let next = 0;
        const one = async () => {
            while (next < addresses.length) {
                const { route, address } = addresses[next++];
                const answer = await entry.resolve(entry.site, entry.requestFor(entry.site, 'http://localhost', address));
                if (answer.kind === 'file') {
                    if (!answer.response.ok)
                        throw new Error(`darjeeling: ${address} answered ${answer.response.status}`);
                    write(path.join(site, address), new Uint8Array(await answer.response.arrayBuffer()));
                    continue;
                }
                if (answer.status !== 200)
                    throw new Error(`darjeeling: ${address} answered ${answer.status}${answer.error ? `: ${String(answer.error)}` : ''}`);
                const html = await entry.renderPage(entry.site, answer, assetsOf(route.abs));
                if (sections) {
                    const page = (base + address.slice(1)).replace(/\/$/, '') || '/';
                    previews[page] = await sectionCards(entry.config, address, html, answer.loaderData, (file, png) => write(path.join(site, file), png));
                }
                write(path.join(site, address, 'index.html'), html);
                write(path.join(site, dataPath(address)), entry.pageData(answer));
            }
        };
        // A few at a time: a page's loader waits on files, a link preview on its drawing.
        await Promise.all(Array.from({ length: 4 }, one));
        const index = path.join(path.dirname(clientDir), 'sections.json');
        if (sections) {
            if (sections !== true) {
                for (const key of Object.keys(sections)) {
                    const [address, id] = key.split('#');
                    const page = (base + address.slice(1)).replace(/\/$/, '') || '/';
                    if (!id || !previews[page]?.[id])
                        throw new Error(`darjeeling: no visible heading for section card ${key}`);
                }
            }
            write(index, JSON.stringify(Object.fromEntries(Object.keys(previews).sort().map((page) => [page, previews[page]]))));
        }
        else
            rmSync(index, { force: true });
        // The page a static host serves for an address it has no file for: `/404`, without the module that
        // starts the router unless the site keeps it.
        const missing = path.join(site, '404', 'index.html');
        if (existsSync(missing) && options.notFoundScripts)
            writeFileSync(path.join(clientDir, '404.html'), readFileSync(missing));
        else if (existsSync(missing)) {
            const html = readFileSync(missing, 'utf8').replace(/<script\b[^>]*\btype="module"[^>]*>[\s\S]*?<\/script>|<link\b[^>]*\brel="modulepreload"[^>]*>/g, '');
            if (/\btype="module"/.test(html))
                throw new Error('darjeeling: 404.html still holds a module script');
            writeFileSync(path.join(clientDir, '404.html'), html);
        }
        rmSync(path.join(site, '.vite'), { recursive: true, force: true });
        rmSync(serverDir, { recursive: true, force: true });
        return addresses.length;
    }
    return [virtual];
}
