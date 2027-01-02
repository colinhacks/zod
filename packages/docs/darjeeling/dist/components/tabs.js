'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import * as Primitive from '@radix-ui/react-tabs';
import { createContext, use, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
/*
 * Tabs, on Radix's (adapted; see THIRD_PARTY_LICENSES). A root with a `groupId` joins every other
 * root of that id, on the page and across visits: a choice in one switches them all and is saved
 * under the id in sessionStorage (and localStorage with `persist`), which a root reads as it mounts.
 * The head scripts (./head-scripts.ts) read and write the same keys before React does.
 */
const listeners = new Map();
const PanelsContext = createContext(null);
const mergeRefs = (...refs) => (value) => {
    for (const ref of refs) {
        if (typeof ref === 'function')
            ref(value);
        else if (ref)
            ref.current = value;
    }
};
/** A tabs root: Radix's, with the shared and saved choice of a `groupId`, and an address's fragment opening the tab that holds it. */
export function BaseTabs({ ref, groupId, persist = false, defaultValue, value: controlled, onValueChange, ...props }) {
    const root = useRef(null);
    const valueToId = useMemo(() => new Map(), []);
    const panels = useMemo(() => new Map(), []);
    const [own, setOwn] = useState(defaultValue);
    const change = useRef(onValueChange);
    change.current = onValueChange;
    const value = controlled === undefined ? own : controlled;
    const setValue = useMemo(() => (controlled === undefined ? setOwn : (v) => change.current?.(v)), [controlled === undefined]);
    useLayoutEffect(() => {
        if (!groupId)
            return;
        let previous = sessionStorage.getItem(groupId);
        if (persist)
            previous ??= localStorage.getItem(groupId);
        if (previous)
            setValue(previous);
        const group = listeners.get(groupId) ?? new Set();
        group.add(setValue);
        listeners.set(groupId, group);
        return () => {
            group.delete(setValue);
        };
    }, [groupId, persist, setValue]);
    useLayoutEffect(() => {
        const openFromHash = () => {
            const hash = window.location.hash.slice(1);
            if (!hash)
                return;
            for (const [value, id] of valueToId) {
                if (id !== hash)
                    continue;
                setValue(value);
                root.current?.scrollIntoView();
                return;
            }
            const target = document.getElementById(hash);
            if (!target)
                return;
            for (const [value, panel] of panels) {
                if (!panel.contains(target))
                    continue;
                setValue(value);
                requestAnimationFrame(() => target.scrollIntoView());
                return;
            }
        };
        openFromHash();
        window.addEventListener('hashchange', openFromHash);
        return () => window.removeEventListener('hashchange', openFromHash);
    }, [setValue, valueToId, panels]);
    return (_jsx(Primitive.Root, { ref: mergeRefs(ref, root), value: value, onValueChange: (v) => {
            if (groupId) {
                for (const listener of listeners.get(groupId) ?? [])
                    listener(v);
                sessionStorage.setItem(groupId, v);
                if (persist)
                    localStorage.setItem(groupId, v);
            }
            else
                setValue(v);
        }, ...props, children: _jsx(PanelsContext, { value: useMemo(() => ({ valueToId, panels }), [valueToId, panels]), children: props.children }) }));
}
export const BaseTabsList = Primitive.List;
/**
 * A tab. Radix focuses a pressed tab from its script, and a browser draws an element focused that way
 * with the ring meant for the keyboard. So a press Radix takes (the main button, without Control)
 * marks the tab until it loses focus or takes a key, and base.css leaves a marked tab's ring out.
 */
export function BaseTabsTrigger({ onMouseDown, onKeyDown, onBlur, ...props }) {
    return (_jsx(Primitive.Trigger, { ...props, onMouseDown: (event) => {
            if (event.button === 0 && !event.ctrlKey)
                event.currentTarget.setAttribute('data-pressed', '');
            onMouseDown?.(event);
        }, onKeyDown: (event) => {
            event.currentTarget.removeAttribute('data-pressed');
            onKeyDown?.(event);
        }, onBlur: (event) => {
            event.currentTarget.removeAttribute('data-pressed');
            onBlur?.(event);
        } }));
}
/** A panel, registered so that a fragment naming it, or an element inside it, opens it. */
export function BaseTabsContent({ value, ref, ...props }) {
    const context = use(PanelsContext);
    if (!context)
        throw new Error('A tab panel must be inside its tabs root');
    if (props.id)
        context.valueToId.set(value, props.id);
    return (_jsx(Primitive.Content, { ref: mergeRefs(ref, (element) => {
            if (element)
                context.panels.set(value, element);
            else
                context.panels.delete(value);
        }), value: value, ...props }));
}
/*
 * The styled tabs, for `<Tabs>` and `<Tab>` in a page and for `<VariantTabs>`: a card with the
 * strip on top and each panel on the page's background. `<Tabs items>` writes the strip itself and
 * names each `<Tab>` by its place, its value the item lowercased.
 */
const ItemsContext = createContext(null);
const escapeValue = (v) => v.toLowerCase().replace(/\s/, '-');
export function TabsList({ className, ...props }) {
    return _jsx(Primitive.List, { ...props, className: ['flex gap-1 text-dk-secondary-foreground overflow-x-auto px-2 py-1 not-prose', className].filter(Boolean).join(' ') });
}
export function TabsTrigger({ className, ...props }) {
    return (_jsx(BaseTabsTrigger, { ...props, className: [
            'inline-flex items-center gap-2 whitespace-nowrap text-dk-muted-foreground py-1.5 px-2 text-sm font-medium transition-colors [&_svg]:size-4 hover:text-dk-accent-foreground disabled:pointer-events-none disabled:opacity-50 data-[state=active]:text-dk-primary',
            className,
        ]
            .filter(Boolean)
            .join(' ') }));
}
export function Tabs({ className, items, label, defaultIndex = 0, defaultValue = items ? escapeValue(items[defaultIndex]) : undefined, ...props }) {
    const [value, setValue] = useState(defaultValue);
    const collection = useMemo(() => [], []);
    return (_jsxs(BaseTabs, { className: ['dk-tabs flex flex-col border bg-dk-secondary my-4', className].filter(Boolean).join(' '), value: value, onValueChange: (v) => {
            if (items && !items.some((item) => escapeValue(item) === v))
                return;
            setValue(v);
        }, ...props, children: [items && (_jsxs(TabsList, { children: [label && _jsx("span", { className: "text-sm font-medium my-auto me-auto", children: label }), items.map((item) => (_jsx(TabsTrigger, { value: escapeValue(item), children: item }, item)))] })), _jsx(ItemsContext, { value: useMemo(() => ({ items, collection }), [collection, items]), children: props.children })] }));
}
/** A panel of `<Tabs>`: with `<Tabs items>` and no `value`, named by its place among its siblings. */
export function Tab({ value, ...props }) {
    const context = use(ItemsContext);
    if (!context)
        throw new Error('A <Tab> must be inside <Tabs>');
    // Called only for a tab without a value: each call takes an id, so an unneeded one would change the page's ids.
    const resolved = value ?? context.items?.at(useCollectionIndex(context.collection));
    if (!resolved)
        throw new Error('Failed to resolve tab `value`, please pass a `value` prop to the Tab component.');
    return _jsx(TabsContent, { value: escapeValue(resolved), ...props });
}
export function TabsContent({ className, ...props }) {
    return (_jsx(BaseTabsContent, { className: [
            'p-4 text-[0.9375rem] bg-dk-background outline-none prose-no-margin data-[state=inactive]:hidden [&>figure:only-child]:-m-4 [&>figure:only-child]:border-none',
            className,
        ]
            .filter(Boolean)
            .join(' '), ...props }));
}
/** A child's place among the panels, by the order they render in (Headless UI's way). */
function useCollectionIndex(collection) {
    const key = useId();
    useEffect(() => () => {
        const at = collection.indexOf(key);
        if (at !== -1)
            collection.splice(at, 1);
    }, [key, collection]);
    if (!collection.includes(key))
        collection.push(key);
    return collection.indexOf(key);
}
