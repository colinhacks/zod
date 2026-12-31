'use client';
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import * as Primitive from '@radix-ui/react-accordion';
import { createContext, use, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
const ItemsContext = createContext(null);
const isOpen = (value, item) => (typeof value === 'string' ? value === item : value.includes(item));
/** A list of items, any number open at once (`type="multiple"`, the default) or one at a time (`type="single"`). */
export function Accordions({ type = 'multiple', defaultValue, ref, children, ...props }) {
    const rootRef = useRef(null);
    // Items the reader opened before the page hydrated (the head script's, ./head-scripts.ts) start
    // open, as the head script already shows them, so they neither close nor animate again.
    const [value, setValue] = useState(() => {
        const opened = typeof window === 'undefined' ? [] : [...(window.__dkAccordionPending ?? [])].filter(([, isOpen]) => isOpen).map(([item]) => item);
        if (type === 'single')
            return opened.at(-1) ?? defaultValue ?? '';
        return [...new Set([...(defaultValue ?? []), ...opened])];
    });
    useEffect(() => {
        window.__dkAccordionPending?.clear();
    }, []);
    const open = useCallback((item) => setValue((prev) => (typeof prev === 'string' ? item : prev.includes(item) ? prev : [...prev, item])), []);
    // An address whose fragment or `?section=` names an item's heading opens that item.
    useEffect(() => {
        const id = window.location.hash.slice(1) || new URLSearchParams(window.location.search).get('section') || '';
        const selected = id ? document.getElementById(id) : null;
        const item = selected && rootRef.current?.contains(selected) ? selected.getAttribute('data-accordion-value') : null;
        if (item)
            open(item);
    }, [open]);
    const setRef = (element) => {
        rootRef.current = element;
        if (typeof ref === 'function')
            ref(element);
        else if (ref)
            ref.current = element;
    };
    const root = type === 'single'
        ? { type, collapsible: true, value: value, onValueChange: (next) => setValue(next) }
        : { type, value: value, onValueChange: (next) => setValue(next) };
    return (_jsx(ItemsContext, { value: useMemo(() => ({ value, open }), [value, open]), children: _jsx(Primitive.Root, { ref: setRef, ...props, className: ['divide-y divide-dk-border overflow-hidden rounded-lg border bg-dk-card dk-accordions', props.className].filter(Boolean).join(' '), ...root, children: children }) }));
}
/** Hides a closed item's content, still searchable by find-in-page. */
const conceal = (element) => element.setAttribute('hidden', 'until-found');
/** One item: its `title` is the trigger, an `id` makes its heading a link target with a Copy Link button. */
export function Accordion({ title, id, value = String(title), children, ...props }) {
    const items = use(ItemsContext);
    const open = items ? isOpen(items.value, value) : false;
    const ref = useRef(null);
    const openItem = items?.open;
    // Once hydrated: the server's rule in style.css stops applying, and a found match opens the item.
    useLayoutEffect(() => {
        const element = ref.current;
        if (!element)
            return;
        element.setAttribute('data-dk-ready', '');
        const onMatch = () => flushSync(() => openItem?.(value));
        element.addEventListener('beforematch', onMatch);
        return () => element.removeEventListener('beforematch', onMatch);
    }, [openItem, value]);
    // Each time the item opens or closes, after Radix's own layout effect and before the paint: the
    // content shown again if it opens, its height measured for the animation, and, if it closes with
    // no closing animation to wait for (on hydration, or with animations off), hidden at once;
    // otherwise `onAnimationEnd` hides it. Radix measures the height itself, but writes it to
    // `--radix-collapsible-content-height` only when it re-renders, which a content always mounted
    // never makes it do, so without this the opening animation ran from 0 to nothing and the content
    // appeared at its full height when it ended.
    useLayoutEffect(() => {
        const element = ref.current;
        if (!element)
            return;
        if (open)
            element.removeAttribute('hidden');
        const animation = element.style.animationName;
        element.style.animationName = 'none';
        const height = element.getBoundingClientRect().height;
        element.style.animationName = animation;
        if (height)
            element.style.setProperty('--radix-collapsible-content-height', `${height}px`);
        if (!open && !element.getAnimations().some((running) => running.playState === 'running'))
            conceal(element);
    }, [open]);
    return (_jsxs(Primitive.Item, { value: value, ...props, className: ['scroll-m-24', props.className].filter(Boolean).join(' '), children: [_jsxs(Primitive.Header, { id: id, "data-accordion-value": value, className: "not-prose flex flex-row items-center text-dk-card-foreground font-medium has-focus-visible:bg-dk-accent", children: [_jsxs(Primitive.Trigger, { className: "group flex flex-1 items-center gap-2 px-3 py-2.5 text-start focus-visible:outline-none", children: [_jsx("svg", { xmlns: "http://www.w3.org/2000/svg", width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className: "size-4 shrink-0 text-dk-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-90", "aria-hidden": "true", children: _jsx("path", { d: "m9 18 6-6-6-6" }) }), title] }), id ? _jsx(CopyLink, { id: id }) : null] }), _jsx(Primitive.Content, { ref: ref, forceMount: true, "data-dk-accordion-panel": "", className: "overflow-hidden data-[state=closed]:animate-dk-accordion-up data-[state=open]:animate-dk-accordion-down", onAnimationEnd: (event) => {
                    if (event.target === event.currentTarget && event.currentTarget.dataset.state === 'closed')
                        conceal(event.currentTarget);
                }, children: _jsx("div", { className: "px-4 pb-2 text-[0.9375rem] prose-no-margin", children: children }) })] }));
}
/** The button that copies a link to the item, with Lucide's link and check icons. */
function CopyLink({ id }) {
    const [checked, setChecked] = useState(false);
    const timer = useRef(undefined);
    useEffect(() => () => window.clearTimeout(timer.current), []);
    const onClick = () => {
        const url = new URL(window.location.href);
        url.searchParams.set('section', id);
        url.hash = id;
        history.replaceState(null, '', url);
        void navigator.clipboard.writeText(url.toString()).then(() => {
            window.clearTimeout(timer.current);
            setChecked(true);
            timer.current = window.setTimeout(() => setChecked(false), 1500);
        });
    };
    return (_jsx("button", { type: "button", "aria-label": "Copy Link", className: "inline-flex items-center justify-center rounded-md p-2 text-sm font-medium transition-colors duration-100 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dk-ring hover:bg-dk-accent hover:text-dk-accent-foreground text-dk-muted-foreground me-2", onClick: onClick, children: _jsx("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className: "size-3.5", "aria-hidden": "true", children: checked ? (_jsx("path", { d: "M20 6 9 17l-5-5" })) : (_jsxs(_Fragment, { children: [_jsx("path", { d: "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" }), _jsx("path", { d: "M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" })] })) }) }));
}
