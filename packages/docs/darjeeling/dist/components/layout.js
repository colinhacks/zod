'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import * as Collapsible from '@radix-ui/react-collapsible';
import { createContext, use, useEffect, useMemo, useRef, useState } from 'react';
import { useItems } from './anchors';
import { useLocation } from "../router/context.js";
import { findPage } from '../page-tree';
import { TOCItems, TOCProvider, TOCScrollArea } from './toc';
/*
 * The page's grid and its parts (adapted; see THIRD_PARTY_LICENSES). style.css and the sites'
 * stylesheets select their ids (`#dk-docs-layout`, `#dk-page`, `#dk-toc`) and set their variables
 * (`--dk-toc-width` and the rest). `DocsShell` (./shell.tsx) arranges them.
 */
const cx = (...parts) => parts.filter(Boolean).join(' ');
/** The name of the page being read, from the page tree: the popover's label before a heading is in view. */
const PageNameContext = createContext(undefined);
/**
 * The grid: the table of contents' column, the page's column and the sidebar's (empty but for a
 * site's own), with the header row and the popover's row above the page. `style` sets or replaces
 * the variables and the grid's template.
 */
export function DocsLayout({ tree, children, style, ...props }) {
    const { pathname } = useLocation();
    const name = useMemo(() => findPage(tree, pathname)?.name, [tree, pathname]);
    return (_jsx(PageNameContext, { value: name, children: _jsx("div", { id: "dk-docs-layout", ...props, style: {
                gridTemplate: `"sidebar sidebar header toc toc"
"sidebar sidebar toc-popover toc toc"
"sidebar sidebar main toc toc" 1fr / minmax(min-content, 1fr) var(--dk-sidebar-col) minmax(0, calc(var(--dk-layout-width,97rem) - var(--dk-sidebar-width) - var(--dk-toc-width))) var(--dk-toc-width) minmax(min-content, 1fr)`,
                '--dk-docs-row-1': 'var(--dk-banner-height, 0px)',
                '--dk-docs-row-2': 'calc(var(--dk-docs-row-1) + var(--dk-header-height))',
                '--dk-docs-row-3': 'calc(var(--dk-docs-row-2) + var(--dk-toc-popover-height))',
                '--dk-sidebar-col': 'var(--dk-sidebar-width)',
                ...style,
            }, className: "grid overflow-x-clip min-h-(--dk-docs-height) [--dk-docs-height:100dvh] [--dk-header-height:0px] [--dk-toc-popover-height:0px] [--dk-sidebar-width:0px] [--dk-toc-width:0px]", children: children }) }));
}
/**
 * The page in the grid's main area, with the table of contents' column (`column`) and, below xl, its
 * popover above the page (`popover`). Either is left out when not given.
 */
export function DocsPage({ toc, column, popover, children }) {
    return (_jsxs(TOCProvider, { toc: column || popover ? toc : [], children: [popover && _jsx(TOCPopover, {}), _jsx("main", { className: "contents", children: _jsx("article", { id: "dk-page", className: "flex flex-col w-full max-w-[900px] mx-auto [grid-area:main] px-4 py-6 gap-4 md:px-6 md:pt-8 xl:px-8 xl:pt-14", children: children }) }), column && _jsx(TOC, { ...column })] }));
}
/** The page's prose (`prose`, ../typography.ts). */
export function DocsBody({ children }) {
    return _jsx("div", { className: "prose flex-1", children: children });
}
export function DocsTitle({ children }) {
    return _jsx("h1", { className: "text-[1.75em] font-semibold", children: children });
}
/** Lucide's text-align-start (ISC; see THIRD_PARTY_LICENSES). */
const textIcon = (_jsxs("svg", { xmlns: "http://www.w3.org/2000/svg", width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className: "size-4", "aria-hidden": "true", children: [_jsx("path", { d: "M21 5H3" }), _jsx("path", { d: "M15 12H3" }), _jsx("path", { d: "M17 19H3" })] }));
function TOC({ header, footer, className }) {
    return (_jsxs("div", { id: "dk-toc", className: cx('sticky top-(--dk-docs-row-1) h-[calc(var(--dk-docs-height)-var(--dk-docs-row-1))] flex flex-col [grid-area:toc] w-(--dk-toc-width) pe-4 pb-2 xl:layout:[--dk-toc-width:268px] max-xl:hidden', className), children: [header, _jsxs("h3", { id: "toc-title", className: "inline-flex items-center gap-1.5 text-sm text-dk-muted-foreground", children: [textIcon, "On this page"] }), _jsx(TOCScrollArea, { children: _jsx(TOCItems, {}) }), footer] }));
}
/**
 * Below xl: a strip above the page with a circle that fills as the page is read and the heading in
 * view, which opens the entries over the page. A press outside it closes it.
 */
function TOCPopover() {
    const ref = useRef(null);
    const [open, setOpen] = useState(false);
    const isOpen = useRef(open);
    isOpen.current = open;
    useEffect(() => {
        const onClick = (event) => {
            if (isOpen.current && event.target instanceof HTMLElement && ref.current && !ref.current.contains(event.target))
                setOpen(false);
        };
        window.addEventListener('click', onClick);
        return () => window.removeEventListener('click', onClick);
    }, []);
    // Mounted: the content's animations wait for hydration, so the closed content's server state does not animate.
    const [mounted, setMounted] = useState(false);
    useEffect(() => setMounted(true), []);
    return (_jsx(Collapsible.Root, { open: open, onOpenChange: setOpen, "data-toc-popover": "", className: "sticky top-(--dk-docs-row-2) z-10 [grid-area:toc-popover] h-(--dk-toc-popover-height) xl:hidden max-xl:layout:[--dk-toc-popover-height:--spacing(10)]", children: _jsxs("header", { ref: ref, className: cx('border-b backdrop-blur-sm transition-colors bg-dk-background/80', open && 'shadow-lg'), children: [_jsx(PopoverTrigger, { open: open }), _jsx(Collapsible.Content, { "data-toc-popover-content": "", className: mounted ? 'overflow-hidden data-[state=closed]:animate-dk-collapsible-up data-[state=open]:animate-dk-collapsible-down' : 'overflow-hidden', children: _jsx("div", { className: "flex flex-col px-4 max-h-[50vh] md:px-6", children: _jsx(TOCScrollArea, { children: _jsx(TOCItems, { curved: true, onClickItem: () => setOpen(false) }) }) }) })] }) }));
}
function PopoverTrigger({ open }) {
    const items = useItems();
    const name = use(PageNameContext);
    const selected = items.findIndex((item) => item.active);
    const showItem = selected !== -1 && !open;
    return (_jsxs(Collapsible.Trigger, { className: "flex w-full h-10 items-center text-sm text-dk-muted-foreground gap-2.5 px-4 py-2.5 text-start focus-visible:outline-none [&_svg]:size-4 md:px-6", "data-toc-popover-trigger": "", children: [_jsx(ProgressCircle, { value: (items.findLastIndex((item) => item.active) + 1) / Math.max(1, items.length), className: cx('shrink-0', open && 'text-dk-primary') }), _jsxs("span", { className: "grid flex-1 *:my-auto *:row-start-1 *:col-start-1", children: [_jsx("span", { className: cx('truncate transition-[opacity,translate,color]', open && 'text-dk-foreground', showItem && 'opacity-0 -translate-y-full pointer-events-none'), children: name ?? 'On this page' }), _jsx("span", { className: cx('truncate transition-[opacity,translate]', !showItem && 'opacity-0 translate-y-full pointer-events-none'), children: items[selected]?.original.title })] }), _jsx("svg", { xmlns: "http://www.w3.org/2000/svg", width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className: cx('shrink-0 transition-transform mx-0.5', open && 'rotate-180'), "aria-hidden": "true", children: _jsx("path", { d: "m6 9 6 6 6-6" }) })] }));
}
/** The share of the page's headings read, as a circle 18px across. */
function ProgressCircle({ value, className }) {
    const size = 18;
    const strokeWidth = 1.5;
    const progress = Math.min(Math.max(value, 0), 1);
    const radius = size / 2 - strokeWidth;
    const circumference = 2 * Math.PI * radius;
    const circle = { cx: size / 2, cy: size / 2, r: radius, fill: 'none', strokeWidth };
    return (_jsxs("svg", { role: "progressbar", viewBox: `0 0 ${size} ${size}`, "aria-valuenow": progress, "aria-valuemin": 0, "aria-valuemax": 1, style: { width: size, height: size }, className: className, children: [_jsx("circle", { ...circle, className: "stroke-current/25" }), _jsx("circle", { ...circle, stroke: "currentColor", strokeDasharray: circumference, strokeDashoffset: circumference - progress * circumference, strokeLinecap: "round", transform: `rotate(-90 ${size / 2} ${size / 2})`, className: "transition-all" })] }));
}
