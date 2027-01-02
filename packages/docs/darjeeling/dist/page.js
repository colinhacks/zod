import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
// A docs page's route, the browser's half: `<DocsPage>`, `pageMeta` and `pageList`. The site's
// `app/routes/page.tsx` renders `<DocsPage>` with its own brand, MDX components and title-row extras,
// and takes its loader from `darjeeling/page.server` (HANDBOOK, "The page route"):
//
//   export async function loader(args: Route.LoaderArgs) { return pageLoader(args); }
//   export function meta(args: Route.MetaArgs<typeof loader>) { return pageMeta(args); }
//   export default function Page({ loaderData }: Route.ComponentProps<typeof loader>) {
//     return <DocsPage data={loaderData} brand={<Brand />} components={getMDXComponents()} pages={pageList(loaderData)} />;
//   }
import browserCollections from 'collections/browser';
import { use, useMemo } from 'react';
import site from '@/docs.config';
import { ParseScript } from './components/parse-script';
import { DocsShell } from './components/shell';
import { siteMeta, structuredData, titleOf, urlOf } from './site';
const collections = browserCollections;
/** content/sections/, each a module of its own, by name, the order the first page shows them in. */
const sections = Object.entries(collections.sections?.raw ?? {})
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, load]) => load);
const loaded = new Map();
/**
 * A page's files, compiled, in the order the page shows them: the page's own file, and for the first
 * page of `docs` each file of `content/sections/` after it. Each is its own module, so an edit under
 * the dev server compiles one section. The promise is kept, so `use` finds the same one on every render.
 */
export function loadPage(path, collection = 'docs') {
    const key = `${collection}:${path}`;
    let files = loaded.get(key);
    if (!files) {
        const own = collections[collection]?.raw[`./${path}`];
        if (!own)
            throw new Error(`collection "${collection}" has no page at ${path}`);
        files = Promise.all([own(), ...(collection === 'docs' && path === 'index.mdx' ? sections.map((load) => load()) : [])]);
        loaded.set(key, files);
    }
    return files;
}
/** A page's meta tags (`siteMeta`), from what its loader gave. */
export function pageMeta({ loaderData }) {
    if (!loaderData)
        return [];
    const { slug, title, description, image, imageAlt, markdown } = loaderData;
    return siteMeta(site, { title: titleOf(site, slug, title), description, url: urlOf(site, slug), markdown, image, imageAlt, type: slug ? 'article' : 'website' });
}
/**
 * The list of pages for `DocsShell`'s `pages`, on a site of several pages: every page of the tree, in
 * the config's `pages` order when it gives one (the tree's otherwise: the first page, then by file
 * name), with the page being read marked. Nothing on a site of one page, which keeps the table of
 * contents on the left.
 */
export function pageList(data) {
    const items = data.tree.children.filter((node) => node.type === 'page');
    if (items.length < 2)
        return undefined;
    const order = site.pages ?? [];
    // A page the config leaves out goes after the ones it lists, in the tree's order.
    const rank = (item) => {
        const at = order.indexOf(item.url.slice(1));
        return at === -1 ? order.length : at;
    };
    const sorted = [...items].sort((a, b) => rank(a) - rank(b));
    return { groups: [{ items: sorted.map((item) => ({ title: String(item.name), href: item.url })) }], current: data.slug ? `/${data.slug}` : '/' };
}
/**
 * A docs page: the shell (`DocsShell`) around the page's MDX, the site's footer, and on the first
 * page the structured data (`structuredData`). Its table of contents is the page's files' in order,
 * to the h3s.
 *
 * A link to a heading of the page (`#setup`, in the table of contents or the text) is a navigation to
 * the router, which renders the route again on the `popstate` the browser fires: the whole page held
 * the main thread before the browser could paint the jump (Reylo's page: 270ms built, 1.1s under the
 * dev server). The page is the same, so the rendered tree is kept for as long as the route's data is,
 * and the jump is the browser's own. The other props are the route's own, so they never change while
 * its data stays the same.
 */
export function DocsPage({ data, ...props }) {
    return useMemo(() => _jsx(PageContent, { data: data, ...props }), [data]);
}
function PageContent({ data, collection = 'docs', components, title, before, footer, nav, editUrl, variadic, stars, ...props }) {
    const files = use(loadPage(data.path, collection));
    const json = collection === 'docs' && !data.slug ? structuredData(site, data.description) : undefined;
    const resolvedEditUrl = editUrl ?? (site.editBase ? `${site.editBase.replace(/\/$/, '')}/${data.path}` : undefined);
    return (_jsx(DocsShell, { ...props, tree: data.tree, title: title ?? data.title, toc: files.flatMap((file) => file.toc).filter((item) => item.depth <= 3), github: site.repo, nav: nav ?? site.nav, editUrl: resolvedEditUrl, variadic: variadic ?? site.variadic, stars: stars ?? data.stars, before: _jsxs(_Fragment, { children: [json ? _jsx(ParseScript, { type: "application/ld+json", html: json }) : null, before] }), footer: footer ?? site.footer, children: files.map((file, i) => (_jsx(file.default, { components: components }, i))) }));
}
