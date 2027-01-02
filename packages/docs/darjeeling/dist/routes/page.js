import { jsx as _jsx } from "react/jsx-runtime";
// The page route of a site that has none of its own (`docsRoutes({ page })`): each page of
// content/docs, with the site's name as the link home and Darjeeling's MDX components, and on a site
// of several pages the list of them in the left column (`pageList`).
import site from '@/docs.config';
import { docsMdxComponents } from '../components/mdx';
import { Link } from '../components/link';
import { DocsPage, pageList, pageMeta } from '../page';
import { pageLoader } from '../page.server';
const components = docsMdxComponents();
export async function loader(args) {
    return pageLoader(args);
}
export function meta(args) {
    return pageMeta(args);
}
export default function Page({ loaderData }) {
    return _jsx(DocsPage, { data: loaderData, brand: _jsx(Link, { href: "/", children: site.name }), components: components, pages: pageList(loaderData), pageTitle: loaderData.title });
}
