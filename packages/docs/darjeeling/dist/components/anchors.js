'use client';
import { jsx as _jsx } from "react/jsx-runtime";
import { createContext, use, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import scrollIntoView from 'scroll-into-view-if-needed';
const idOf = (url) => (url.startsWith('#') ? url.slice(1) : null);
class Observer {
    items = [];
    observer = null;
    listeners = new Set();
    listen(listener) {
        this.listeners.add(listener);
    }
    unlisten(listener) {
        this.listeners.delete(listener);
    }
    setItems(toc) {
        if (this.observer) {
            for (const item of this.items) {
                const element = document.getElementById(item.id);
                if (element)
                    this.observer.unobserve(element);
            }
        }
        const next = [];
        for (const original of toc) {
            const id = idOf(original.url);
            if (id)
                next.push({ id, active: false, fallback: false, t: 0, original });
        }
        this.update(next);
        this.observeItems();
    }
    watch(options) {
        if (this.observer)
            return;
        this.observer = new IntersectionObserver(this.callback.bind(this), options);
        this.observeItems();
    }
    unwatch() {
        this.observer?.disconnect();
        this.observer = null;
    }
    callback(entries) {
        if (entries.length === 0)
            return;
        let hasActive = false;
        const updated = this.items.map((item) => {
            const entry = entries.find((entry) => entry.target.id === item.id);
            const active = entry ? entry.isIntersecting : item.active && !item.fallback;
            if (item.active !== active)
                item = { ...item, t: Date.now(), active, fallback: false };
            if (active)
                hasActive = true;
            return item;
        });
        const root = entries[0].rootBounds;
        if (!hasActive && root) {
            let min = Number.MAX_VALUE;
            let nearest = -1;
            updated.forEach((item, i) => {
                const element = document.getElementById(item.id);
                if (!element)
                    return;
                const distance = Math.abs(root.top - element.getBoundingClientRect().top);
                if (distance < min) {
                    nearest = i;
                    min = distance;
                }
            });
            if (nearest !== -1)
                updated[nearest] = { ...updated[nearest], active: true, fallback: true, t: Date.now() };
        }
        this.update(updated);
    }
    observeItems() {
        if (!this.observer)
            return;
        for (const item of this.items) {
            const element = document.getElementById(item.id);
            if (element)
                this.observer.observe(element);
        }
    }
    update(next) {
        this.items = next;
        for (const listener of this.listeners)
            listener(next);
    }
}
const ObserverContext = createContext(null);
const ScrollContext = createContext(null);
/** Watches the headings of `toc`'s entries. */
export function AnchorProvider({ toc, children }) {
    const observer = useMemo(() => new Observer(), []);
    useEffect(() => {
        observer.setItems(toc);
    }, [observer, toc]);
    useEffect(() => {
        observer.watch({ threshold: 0.9 });
        return () => observer.unwatch();
    }, [observer]);
    return _jsx(ObserverContext, { value: observer, children: children });
}
/** The box the entries scroll in, which keeps the last active entry in its middle. */
export function ScrollProvider({ containerRef, children }) {
    return _jsx(ScrollContext, { value: containerRef, children: children });
}
function useObserver() {
    const observer = use(ObserverContext);
    if (!observer)
        throw new Error('Component must be used under the <AnchorProvider /> component.');
    return observer;
}
/** The current items, and a way to hear of every change, without rendering on each. */
export function useTOC() {
    const observer = useObserver();
    return useMemo(() => ({ get: () => observer.items, listen: observer.listen.bind(observer), unlisten: observer.unlisten.bind(observer) }), [observer]);
}
export function useTOCListener(listener) {
    const observer = useObserver();
    const callback = useEffectEvent(listener);
    useEffect(() => {
        observer.listen(callback);
        return () => observer.unlisten(callback);
    }, [observer]);
}
const sameItems = (a, b) => a === b || (a.length === b.length && a.every((item, i) => item === b[i]));
/** The items, rendering again whenever one changes. */
export function useItems() {
    const observer = useObserver();
    const [items, setItems] = useState(() => observer.items);
    useTOCListener((next) => {
        if (!sameItems(items, next))
            setItems(next);
    });
    return items;
}
/** An entry's link, `data-active` while its heading counts as in view. */
export function TOCItem({ ref, ...props }) {
    const id = props.href ? idOf(props.href) : null;
    const containerRef = use(ScrollContext);
    const anchorRef = useRef(null);
    const initial = useRef(true);
    const observer = useObserver();
    const [active, setActive] = useState(() => observer.items.some((item) => item.id === id && item.active));
    const onUpdate = useEffectEvent((items, first) => {
        const data = id ? items.find((item) => item.id === id) : null;
        if (!data)
            return;
        if (data.active !== active)
            setActive(data.active);
        const anchor = anchorRef.current;
        const container = containerRef?.current;
        if (!anchor || !container)
            return;
        let last;
        for (const item of items)
            if (item.active && (!last || last.t < item.t))
                last = item;
        if (last?.id === id) {
            scrollIntoView(anchor, { behavior: first ? 'instant' : 'smooth', block: 'center', inline: 'center', scrollMode: 'always', boundary: container });
        }
    });
    useEffect(() => {
        onUpdate(observer.items, initial.current);
        initial.current = false;
    }, [observer]);
    useEffect(() => {
        const listener = (items) => onUpdate(items, false);
        observer.listen(listener);
        return () => observer.unlisten(listener);
    }, [observer]);
    return (_jsx("a", { ref: (element) => {
            anchorRef.current = element;
            if (typeof ref === 'function')
                ref(element);
            else if (ref)
                ref.current = element;
        }, "data-active": active, ...props }));
}
