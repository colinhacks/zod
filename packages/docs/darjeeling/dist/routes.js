// A docs site's routes, for `darjeeling({ routes })` in its vite.config.ts (HANDBOOK, "The routes").
// Darjeeling's own route modules are `./routes/`, given by absolute path, the page route among them;
// a site replaces any of them with its own file in `app/`, or leaves one out with `false`:
//
//   routes: [
//     ...docsRoutes({ llms: 'routes/llms.ts' }),
//     route('opengraph-image.png', 'routes/opengraph-image.tsx'),
//   ]
//
// Every route is written to a file at build time: a route of one address by itself, and a route with
// a `:param` at each address of its `prerender`.
import { fileURLToPath } from 'node:url';
import { ogSlugs, pageSlugs } from "./mdx/page-files.js";
/** A route of the site's (React Router's `route`): `route('blog/:slug', 'routes/post.tsx', { prerender: ['/blog/launch'] })`. */
export function route(path, file, options = {}) {
    return { id: options.id ?? file.replace(/^\.\//, '').replace(/\.[cm]?[jt]sx?$/, ''), path: path.replace(/^\//, ''), file, ...(options.prerender ? { prerender: options.prerender } : {}) };
}
/** One of Darjeeling's route modules, by absolute path: a `.js` beside this file once built, a `.ts` in its source. */
const own = (file) => here + (import.meta.url.endsWith('.ts') ? file : file.replace(/\.tsx?$/, '.js'));
const here = fileURLToPath(new URL('./routes/', import.meta.url));
/**
 * The id of one of Darjeeling's routes, in place of the one made from its file: the page's embedded state
 * names its route by id, and a file outside `app/` has an absolute path for one, the build machine's
 * directory, on the public site.
 */
const idOf = (file, name) => (file?.startsWith(here) ? { id: `darjeeling/${name}` } : {});
/**
 * The routes every docs site has: its pages, `/404`, `/llms.txt`, `/robots.txt`, `/sitemap.xml`,
 * `/manifest.webmanifest`, each page's link preview, and on a site of several pages each page's `.md`.
 */
export function docsRoutes({ page = own('page.tsx'), ...options } = {}) {
    const pick = (name, file) => (options[name] === false ? undefined : options[name] ?? own(file));
    const pages = pageSlugs();
    const markdown = pages.length > 1 ? pick('markdown', 'markdown.ts') : undefined;
    return [
        ...(page ? [route('*', page, { prerender: pages.map((slug) => `/${slug}`), ...idOf(page, 'page') })] : []),
        ...(markdown ? pages.map((slug) => `${slug || 'index'}.md`).map((file) => route(file, markdown, { id: `darjeeling/markdown/${file}` })) : []),
        ...[
            ['404', pick('notFound', 'not-found.tsx')],
            ['llms.txt', pick('llms', 'llms.ts')],
            ['robots.txt', pick('robots', 'robots.ts')],
            ['sitemap.xml', pick('sitemap', 'sitemap.ts')],
            ['manifest.webmanifest', pick('manifest', 'manifest.ts')],
        ].flatMap(([path, file]) => (file ? [route(path, file, idOf(file, path))] : [])),
        ...(options.og === false ? [] : ogRoutes({ file: options.og })),
    ];
}
/**
 * The link preview of each page whose card Darjeeling draws (`ogSlugs`), at `/og/<slug>.png` and
 * `/og/index.png` for the first page: Darjeeling's route (`routes/og.ts`), or the site's `file`. A site
 * that routes its pages itself spreads these beside its own, with the slugs of the pages it builds.
 */
export function ogRoutes({ file, pages } = {}) {
    return ogSlugs(pages).map((slug) => route(`og/${slug || 'index'}.png`, file ?? own('og.ts'), { id: `darjeeling/og/${slug || 'index'}` }));
}
