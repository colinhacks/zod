import type { MDXComponents } from 'mdx/types';
import { type ComponentProps, type ReactNode } from 'react';
import type { MdxModule } from './collections';
import { DocsShell, type PageList } from './components/shell';
/** What a page's loader gives its route (`pageLoader`, darjeeling/page.server). */
export type PageData = {
    /** The page's slug: `''` for the first page, `postgres` for `/postgres`. */
    slug: string;
    /** Its file, from the site's folder of pages. */
    path: string;
    title: string;
    description: string;
    /** The page tree (`source.getPageTree()`), whose names are the pages' titles, plain strings. */
    tree: unknown;
    /** The link preview's address, when the site has one. */
    image?: string;
    /** Its alternative text. */
    imageAlt?: string;
    /** The address of the page's Markdown: its `.md` on a site of several pages, `/llms.txt` on a site of one. */
    markdown: string;
    /** Optional build-time formatted GitHub star count for `MinimalFooter`. */
    stars?: string | null;
};
/** A compiled MDX file of a page. */
export type PageFile = Pick<MdxModule, 'default' | 'toc'>;
/**
 * A page's files, compiled, in the order the page shows them: the page's own file, and for the first
 * page of `docs` each file of `content/sections/` after it. Each is its own module, so an edit under
 * the dev server compiles one section. The promise is kept, so `use` finds the same one on every render.
 */
export declare function loadPage(path: string, collection?: string): Promise<PageFile[]>;
/** A page's meta tags (`siteMeta`), from what its loader gave. */
export declare function pageMeta({ loaderData }: {
    loaderData?: PageData;
}): ({
    property: string;
    content: string;
} | {
    title: string;
    name?: undefined;
    content?: undefined;
    tagName?: undefined;
    rel?: undefined;
    href?: undefined;
    type?: undefined;
} | {
    name: string;
    content: string;
    title?: undefined;
    tagName?: undefined;
    rel?: undefined;
    href?: undefined;
    type?: undefined;
} | {
    tagName: string;
    rel: string;
    href: string;
    title?: undefined;
    name?: undefined;
    content?: undefined;
    type?: undefined;
} | {
    tagName: string;
    rel: string;
    type: string;
    href: string;
    title?: undefined;
    name?: undefined;
    content?: undefined;
})[];
/**
 * The list of pages for `DocsShell`'s `pages`, on a site of several pages: every page of the tree, in
 * the config's `pages` order when it gives one (the tree's otherwise: the first page, then by file
 * name), with the page being read marked. Nothing on a site of one page, which keeps the table of
 * contents on the left.
 */
export declare function pageList(data: PageData): PageList | undefined;
type ShellProps = ComponentProps<typeof DocsShell>;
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
export declare function DocsPage({ data, ...props }: Omit<ShellProps, 'tree' | 'title' | 'toc' | 'github' | 'children'> & {
    /** The route's `loaderData`. */
    data: PageData;
    /** The collection holding `data.path` (`'docs'` by default). */
    collection?: string;
    /** The MDX components (`docsMdxComponents` with the site's own). */
    components: MDXComponents;
    /** The title as drawn, in place of the page's own: a hero's. */
    title?: ReactNode;
}): import("react").JSX.Element;
export {};
