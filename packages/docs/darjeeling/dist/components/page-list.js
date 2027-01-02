'use client';
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { ThemeRow } from './chrome';
import { Link } from './link';
import { ParseScript } from './parse-script';
import { SearchField } from './search-trigger';
/** Every page of the list in reading order: each linked page, then the pages under it. */
export const pagesOf = (groups) => groups.flatMap((group) => group.items.flatMap((item) => [...(item.href ? [item] : []), ...(item.items ?? [])]));
/*
 * The page being read is kept in view in the list, which otherwise opens at its top: a site with
 * more pages than a window shows would mark a page low in the list out of sight. When the mark is
 * out of the list's view, the list (not the window) scrolls to put it in the middle; when it is in
 * view, nothing moves, so picking a page the list shows leaves the list where it was. The column
 * does this from the first paint, by a script after the list, run as the page is parsed, and after
 * each navigation; the sheet each time it opens.
 */
const CENTER_CURRENT = `var item = list && list.querySelector('[aria-current="page"]');
if (!item) return;
var box = list.getBoundingClientRect(), at = item.getBoundingClientRect();
if (at.top < box.top || at.bottom > box.bottom) list.scrollTop += at.top - box.top - (box.height - at.height) / 2;`;
const centerCurrent = new Function('list', CENTER_CURRENT);
const CENTER_COLUMN_SCRIPT = `try { (function (list) { ${CENTER_CURRENT} })(document.currentScript.previousElementSibling); } catch (e) {}`;
/** A column with no button to bring it back stays, whatever the reader chose when it had one (./document.tsx). */
const SHOW_COLUMN_SCRIPT = "document.documentElement.removeAttribute('data-dk-sidebar-collapsed');";
function Groups({ list, onPick }) {
    const idPrefix = useId();
    const [toggled, setToggled] = useState({});
    const [prevCurrent, setPrevCurrent] = useState(list.current);
    if (list.current !== prevCurrent) {
        setPrevCurrent(list.current);
        let next = null;
        list.groups.forEach((group, i) => {
            group.items.forEach((item, j) => {
                if (!item.items?.length)
                    return;
                const key = item.href ? `${group.label ?? i}:${item.href}` : `${group.label ?? i}:${item.title}:${j}`;
                const holdsCurrent = item.href === list.current || item.items.some((child) => child.href === list.current);
                if (holdsCurrent && toggled[key] === false) {
                    next ??= { ...toggled };
                    delete next[key];
                }
            });
        });
        if (next)
            setToggled(next);
    }
    const entry = (item) => (_jsxs(Link, { href: item.href, className: "dk-pages-item", "aria-current": item.href === list.current ? 'page' : undefined, "data-dk-expandable": item.expandable ? '' : undefined, onClick: onPick, children: [item.code ? _jsx("code", { children: item.title }) : item.title, item.badge ? _jsx("span", { className: "dk-pages-badge", children: item.badge }) : null, item.chip ? _jsx("code", { className: "dk-pages-chip", children: item.chip }) : null, item.external ? (_jsx("span", { "aria-hidden": true, className: "dk-pages-out", children: "\u2197" })) : null] }, item.href));
    return (_jsx("nav", { className: "dk-pages", "aria-label": "Pages", children: list.groups.map((group, i) => (_jsxs("div", { className: "dk-pages-group", children: [group.label ? _jsx("div", { className: "dk-pages-label", children: group.label }) : null, group.items.map((item, j) => {
                    if (!item.href) {
                        const key = `${group.label ?? i}:${item.title}:${j}`;
                        const subId = `${idPrefix}-sub-${i}-${j}`;
                        const hasActive = Boolean(item.items?.some((child) => child.href === list.current));
                        const open = hasActive ? (toggled[key] ?? true) : Boolean(toggled[key]);
                        return (_jsxs(Fragment, { children: [_jsxs("button", { type: "button", className: "dk-pages-item", "data-dk-expandable": "", "data-dk-expanded": open ? '' : undefined, "aria-expanded": open, "aria-controls": item.items?.length ? subId : undefined, onClick: () => setToggled((prev) => ({ ...prev, [key]: !open })), children: [item.code ? _jsx("code", { children: item.title }) : item.title, item.badge ? _jsx("span", { className: "dk-pages-badge", children: item.badge }) : null, item.chip ? _jsx("code", { className: "dk-pages-chip", children: item.chip }) : null] }), open && item.items?.length ? (_jsx("div", { id: subId, className: "dk-pages-sub", children: item.items.map(entry) })) : null] }, key));
                    }
                    if (item.items?.length) {
                        const key = `${group.label ?? i}:${item.href}`;
                        const subId = `${idPrefix}-sub-${i}-${j}`;
                        const open = toggled[key] ?? true;
                        return (_jsxs(Fragment, { children: [_jsxs("div", { className: "dk-pages-row", children: [_jsxs(Link, { href: item.href, className: "dk-pages-item", "aria-current": item.href === list.current ? 'page' : undefined, onClick: onPick, children: [item.code ? _jsx("code", { children: item.title }) : item.title, item.badge ? _jsx("span", { className: "dk-pages-badge", children: item.badge }) : null, item.chip ? _jsx("code", { className: "dk-pages-chip", children: item.chip }) : null, item.external ? (_jsx("span", { "aria-hidden": true, className: "dk-pages-out", children: "\u2197" })) : null] }), _jsx("button", { type: "button", className: "dk-pages-toggle", "data-dk-expanded": open ? '' : undefined, "aria-expanded": open, "aria-controls": subId, "aria-label": `${open ? 'Collapse' : 'Expand'} ${item.title}`, onClick: () => setToggled((prev) => ({ ...prev, [key]: !open })) })] }), open ? (_jsx("div", { id: subId, className: "dk-pages-sub", children: item.items.map(entry) })) : null] }, item.href));
                    }
                    return entry(item);
                })] }, group.label ?? i))) }));
}
function Foot({ list, github, hideThemeRow }) {
    if (hideThemeRow && !list.links?.length)
        return null;
    return (_jsxs("div", { className: "dk-pages-foot", children: [list.linksLabel && list.links?.length ? _jsx("div", { className: "dk-pages-label", children: list.linksLabel }) : null, list.links?.map((link) => (_jsxs("a", { href: link.href, className: "dk-pages-link", children: [link.title, _jsx("span", { "aria-hidden": true, className: "dk-pages-out", children: "\u2197" })] }, link.href))), hideThemeRow ? null : (_jsx(ThemeRow, { children: _jsxs("a", { href: github, rel: "noreferrer noopener", target: "_blank", className: "dk-pages-link", children: ["GitHub", _jsx("span", { "aria-hidden": true, className: "dk-pages-out", children: "\u2197" })] }) }))] }));
}
const SIDEBAR_STORAGE_KEY = 'dk-sidebar-collapsed';
/** Lucide's panel-left (ISC; see THIRD_PARTY_LICENSES). */
function PanelLeftIcon() {
    return (_jsxs("svg", { viewBox: "0 0 24 24", width: "16", height: "16", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [_jsx("rect", { width: "18", height: "18", x: "3", y: "3", rx: "2" }), _jsx("path", { d: "M9 3v18" })] }));
}
/**
 * The left column: the name (with a desktop collapse toggle), the search field on a site with
 * search, then the pages and after them the links away from the docs and the theme switch.
 * Collapsing sets `data-dk-sidebar-collapsed` on `<html>` (persisted in `localStorage`) and
 * reveals a quiet top-left reopen button so the reader can bring the column back at any time. A
 * column that isn't `collapsible` has neither.
 */
export function PageListColumn({ list, brand, github, hasTopbar, collapsible = true }) {
    const scroll = useRef(null);
    const hideBtn = useRef(null);
    const reopenBtn = useRef(null);
    const [collapsed, setCollapsed] = useState(false);
    useLayoutEffect(() => centerCurrent(scroll.current), [list.current]);
    useEffect(() => {
        if (!collapsible)
            document.documentElement.removeAttribute('data-dk-sidebar-collapsed');
        setCollapsed(document.documentElement.hasAttribute('data-dk-sidebar-collapsed'));
    }, [collapsible]);
    const toggle = () => {
        const next = !document.documentElement.hasAttribute('data-dk-sidebar-collapsed');
        if (next)
            document.documentElement.setAttribute('data-dk-sidebar-collapsed', '');
        else
            document.documentElement.removeAttribute('data-dk-sidebar-collapsed');
        try {
            if (next)
                localStorage.setItem(SIDEBAR_STORAGE_KEY, '1');
            else
                localStorage.removeItem(SIDEBAR_STORAGE_KEY);
        }
        catch { }
        setCollapsed(next);
        (next ? reopenBtn : hideBtn).current?.focus();
    };
    const hideControl = collapsible ? (_jsx("button", { ref: hideBtn, type: "button", className: "dk-sidebar-toggle", "aria-label": "Hide sidebar", title: "Hide sidebar", "aria-controls": "dk-page-list", "aria-expanded": !collapsed, onClick: toggle, children: _jsx(PanelLeftIcon, {}) })) : null;
    return (_jsxs(_Fragment, { children: [_jsxs("aside", { id: "dk-page-list", "aria-hidden": collapsed || undefined, children: [_jsxs("div", { ref: scroll, className: "dk-pages-scroll", children: [hasTopbar ? null : (_jsxs("div", { className: "dk-pages-brand", children: [brand, hideControl] })), list.header ? _jsx("div", { className: "dk-pages-header", children: list.header }) : null, hasTopbar ? (_jsxs("div", { className: "dk-sidebar-search", children: [_jsx(SearchField, {}), hideControl] })) : (_jsx(SearchField, {})), _jsx(Groups, { list: list }), _jsx(Foot, { list: list, github: github, hideThemeRow: hasTopbar })] }), _jsx(ParseScript, { html: collapsible ? CENTER_COLUMN_SCRIPT : SHOW_COLUMN_SCRIPT + CENTER_COLUMN_SCRIPT })] }), collapsible ? (_jsx("button", { ref: reopenBtn, type: "button", className: "dk-sidebar-reopen", "aria-label": "Show sidebar", title: "Show sidebar", "aria-controls": "dk-page-list", "aria-expanded": !collapsed, onClick: toggle, children: _jsx(PanelLeftIcon, {}) })) : null] }));
}
function MenuIcon({ open }) {
    return (_jsx("svg", { viewBox: "0 0 24 24", width: "18", height: "18", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", "aria-hidden": "true", children: open ? _jsx("path", { d: "M18 6 6 18M6 6l12 12" }) : _jsx("path", { d: "M4 6h16M4 12h16M4 18h16" }) }));
}
/**
 * Below 64rem, where the left column is gone: the left end of the sticky strip above the page, the
 * current page's name, which opens the same list full screen. The strip's other half is the
 * headings' popover, whose trigger leaves room for this button (style.css).
 */
export function PageListMenu({ list, brand, github, title }) {
    const [open, setOpen] = useState(false);
    const scroll = useRef(null);
    useLayoutEffect(() => {
        if (open)
            centerCurrent(scroll.current);
    }, [open]);
    useEffect(() => {
        if (!open)
            return;
        const { overflow } = document.body.style;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = overflow;
        };
    }, [open]);
    return (_jsxs(_Fragment, { children: [_jsxs("button", { type: "button", className: "dk-pages-menu", "aria-expanded": open, "aria-label": "Open the list of pages", onClick: () => setOpen(true), children: [_jsx(MenuIcon, {}), _jsx("span", { children: title })] }), open ? (_jsxs("div", { className: "dk-pages-sheet", role: "dialog", "aria-modal": "true", "aria-label": "Pages", children: [_jsxs("div", { className: "dk-pages-sheet-head", children: [brand, _jsx("button", { type: "button", "aria-label": "Close the list of pages", onClick: () => setOpen(false), children: _jsx(MenuIcon, { open: true }) })] }), _jsxs("div", { ref: scroll, className: "dk-pages-scroll", children: [list.header ? _jsx("div", { className: "dk-pages-header", children: list.header }) : null, _jsx(SearchField, { onOpen: () => setOpen(false) }), _jsx(Groups, { list: list, onPick: () => setOpen(false) }), _jsx(Foot, { list: list, github: github })] })] })) : null] }));
}
