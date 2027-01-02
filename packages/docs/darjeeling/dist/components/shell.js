import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { DocsTopbar, MinimalFooter, TocFooter, TocHeader, TocStar, TopRow } from './chrome';
import { Link } from './link';
import { DocsBody, DocsLayout, DocsPage, DocsTitle } from './layout';
import { TocFollow } from './toc-follow';
import { PageListColumn, PageListMenu, pagesOf } from './page-list';
/**
 * The docs grid (`DocsLayout` in ./layout.tsx) with `toc` and `sidebar` swapped: the table of
 * contents on the left, where a site of several pages lists them, since this site is one page.
 */
const LEFT_TOC = {
    gridTemplate: `"toc toc header sidebar sidebar"
"toc toc toc-popover sidebar sidebar"
"toc toc main sidebar sidebar" 1fr / minmax(min-content, 1fr) var(--dk-toc-width) minmax(0, calc(var(--dk-layout-width) - var(--dk-sidebar-width) - var(--dk-toc-width))) var(--dk-sidebar-col) minmax(min-content, 1fr)`,
    // The table of contents (268px, 16.75rem) plus the page: one column (`--dk-column`, 40rem) and
    // its 2rem of padding on each side (`#dk-page` in style.css, "The reading measure").
    '--dk-layout-width': 'calc(var(--dk-column) + 20.75rem)',
};
/**
 * The table of contents without the h3s (and deeper) of the h2s whose anchors are in `fold`: a
 * site that wants the whole table on one screen (a window 900px tall, without squeezing the entries
 * closer) leaves out the h3s of its longest sections. The headings stay on the page, with their
 * anchors.
 */
export function foldToc(toc, fold = []) {
    const folded = new Set(fold.map((anchor) => (anchor.startsWith('#') ? anchor : `#${anchor}`)));
    let inside = false;
    return toc.filter((item) => {
        if (item.depth === 2)
            inside = folded.has(item.url);
        return !(inside && item.depth > 2);
    });
}
/**
 * The previous and next pages, as two large links at the foot of the page, in the order the page
 * list gives them; pages that leave the docs (`external`) are passed over. A page the list doesn't
 * hold, or the first or last, shows the one link it has.
 */
function Pager({ list }) {
    const pages = pagesOf(list.groups).filter((p) => !p.external);
    const at = pages.findIndex((p) => p.href === list.current);
    if (at < 0)
        return null;
    const prev = pages[at - 1];
    const next = pages[at + 1];
    if (!prev && !next)
        return null;
    const name = (p) => (p.code ? _jsx("code", { children: p.title }) : p.title);
    return (_jsxs("nav", { className: "dk-pager", "aria-label": "Previous and next pages", children: [prev ? (_jsxs(Link, { href: prev.href, className: "dk-pager-prev", rel: "prev", children: [_jsxs("span", { className: "dk-pager-label", children: [_jsx("svg", { viewBox: "0 0 16 16", "aria-hidden": "true", children: _jsx("path", { d: "M13.5 8h-11M7 3.5 2.5 8 7 12.5" }) }), "Previous"] }), _jsx("span", { className: "dk-pager-title", children: name(prev) })] })) : null, next ? (_jsxs(Link, { href: next.href, className: "dk-pager-next", rel: "next", children: [_jsxs("span", { className: "dk-pager-label", children: ["Next", _jsx("svg", { viewBox: "0 0 16 16", "aria-hidden": "true", children: _jsx("path", { d: "M2.5 8h11M9 3.5 13.5 8 9 12.5" }) })] }), _jsx("span", { className: "dk-pager-title", children: name(next) })] })) : null] }));
}
export function DocsShell({ tree, eyebrow, title, description, headerAfter, toc, hideToc = false, fold, centered, pages, pageTitle, brand, github, topbar = true, nav, editUrl, variadic, stars, star, pager = true, collapsible = true, before, titleAside, footer, children, }) {
    const showTopbar = Boolean(topbar && (pages || !centered));
    const showTocStar = star ?? !showTopbar;
    const resolvedFooter = showTopbar && (typeof footer === 'string' || footer === undefined) && (footer || github || editUrl || variadic) ? (_jsx(MinimalFooter, { legal: footer, github: github, editUrl: editUrl, variadic: variadic, stars: stars })) : (footer);
    const renderedEyebrow = Array.isArray(eyebrow) && eyebrow.every((seg) => typeof seg === 'string')
        ? eyebrow.map((seg, i) => (_jsxs("span", { className: "dk-eyebrow-seg", children: [i > 0 ? (_jsx("span", { className: "dk-eyebrow-sep", "aria-hidden": "true", children: "/" })) : null, _jsx("span", { children: seg })] }, `${seg}-${i}`)))
        : eyebrow;
    const body = (_jsxs(_Fragment, { children: [before, renderedEyebrow ? _jsx("div", { className: "dk-eyebrow", children: renderedEyebrow }) : null, titleAside ? (_jsxs("div", { className: "dk-title-row", children: [_jsx(DocsTitle, { children: title }), titleAside] })) : (_jsx(DocsTitle, { children: title })), description ? _jsx("p", { className: "dk-description", children: description }) : null, headerAfter, _jsx(DocsBody, { children: children }), pages && pager ? _jsx(Pager, { list: pages }) : null, resolvedFooter ? _jsx("footer", { className: "dk-footer", children: resolvedFooter }) : null] }));
    // The entries the table of contents lists. A page with none has no column for it, not one that
    // says "No headings": its room stays, so the page's column sits where every other page's does.
    const listed = centered || hideToc ? [] : foldToc(toc, fold);
    if (pages) {
        const wideStyle = centered ? { '--dk-column': centered } : undefined;
        return (_jsxs("div", { className: showTopbar ? 'dk-shell-bp' : undefined, style: showTopbar ? wideStyle : undefined, children: [showTopbar ? _jsx(DocsTopbar, { brand: brand, github: github, nav: nav, stars: stars }) : null, _jsxs(DocsLayout, { tree: tree, "data-dk-pages": "", "data-dk-topbar": showTopbar ? '' : undefined, "data-dk-wide": centered ? '' : undefined, style: showTopbar ? undefined : wideStyle, children: [_jsx(PageListColumn, { list: pages, brand: brand, github: github, hasTopbar: showTopbar, collapsible: collapsible }), _jsx(TopRow, { brand: brand, github: github, paged: true }), _jsx(PageListMenu, { list: pages, brand: brand, github: github, title: pageTitle ?? '' }), _jsx(DocsPage, { toc: listed, column: listed.length
                                ? {
                                    className: 'ps-4 pt-8',
                                    footer: (_jsxs(_Fragment, { children: [_jsx(TocFollow, {}), showTocStar && toc.length ? _jsx(TocStar, { github: github }) : null] })),
                                }
                                : undefined, popover: listed.length > 0, children: body })] })] }));
    }
    const singleLayout = (_jsxs(DocsLayout, { tree: tree, "data-dk-topbar": showTopbar ? '' : undefined, style: centered ? { '--dk-column': centered, '--dk-layout-width': 'calc(var(--dk-column) + 4rem)' } : LEFT_TOC, children: [_jsx(TopRow, { brand: brand, github: github, centered: centered !== undefined }), _jsx(DocsPage, { toc: listed, column: centered
                    ? undefined
                    : {
                        header: showTopbar ? undefined : _jsx(TocHeader, { brand: brand }),
                        footer: (_jsxs(_Fragment, { children: [_jsx(TocFollow, {}), showTopbar ? null : _jsx(TocFooter, { github: github })] })),
                        className: showTopbar ? 'justify-self-end' : 'justify-self-end ps-4 pt-8',
                    }, popover: !centered && listed.length > 0, children: body })] }));
    if (showTopbar) {
        return (_jsxs("div", { className: "dk-shell-bp", "data-dk-single": "", children: [_jsx(DocsTopbar, { brand: brand, github: github, nav: nav, stars: stars }), singleLayout] }));
    }
    return singleLayout;
}
