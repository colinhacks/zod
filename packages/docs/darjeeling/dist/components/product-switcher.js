'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
import { Link } from './link';
function ChevronsIcon() {
    return (_jsxs("svg", { className: "dk-switcher-chevrons", viewBox: "0 0 24 24", width: "14", height: "14", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [_jsx("path", { d: "m7 15 5 5 5-5" }), _jsx("path", { d: "m7 9 5-5 5 5" })] }));
}
function CheckIcon() {
    return (_jsx("svg", { className: "dk-switcher-check", viewBox: "0 0 24 24", width: "14", height: "14", fill: "none", stroke: "currentColor", strokeWidth: "2.2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: _jsx("path", { d: "M20 6 9 17l-5-5" }) }));
}
/**
 * Top-left sidebar product switcher (sits in `PageList.header`).
 * Renders a dropdown button for the active product with single-line subtitle and menu items.
 */
export function ProductSwitcher({ items, active, label = 'Switch documentation', }) {
    const [open, setOpen] = useState(false);
    const rootRef = useRef(null);
    const triggerRef = useRef(null);
    const current = items.find((item) => item.id === active) ?? items[0];
    useEffect(() => {
        if (!open)
            return;
        const onPointerDown = (e) => {
            if (!rootRef.current?.contains(e.target))
                setOpen(false);
        };
        const onKeyDown = (e) => {
            if (e.key === 'Escape') {
                setOpen(false);
                triggerRef.current?.focus();
            }
        };
        addEventListener('pointerdown', onPointerDown, true);
        addEventListener('keydown', onKeyDown);
        return () => {
            removeEventListener('pointerdown', onPointerDown, true);
            removeEventListener('keydown', onKeyDown);
        };
    }, [open]);
    if (!current)
        return null;
    return (_jsxs("div", { ref: rootRef, className: "dk-switcher", children: [_jsxs("button", { ref: triggerRef, type: "button", className: "dk-switcher-trigger", "aria-haspopup": "menu", "aria-expanded": open, "aria-label": `Documentation: ${current.title}. ${label}`, onClick: () => setOpen((v) => !v), children: [current.icon ? (_jsx("span", { className: "dk-switcher-tile", "aria-hidden": "true", children: current.icon })) : null, _jsxs("span", { className: "dk-switcher-meta", children: [_jsx("span", { className: "dk-switcher-title", children: current.title }), current.subtitle ? _jsx("span", { className: "dk-switcher-sub", children: current.subtitle }) : null] }), _jsx(ChevronsIcon, {})] }), open ? (_jsx("div", { className: "dk-switcher-menu", role: "menu", "aria-label": label, children: items.map((item) => {
                    const selected = item.id === current.id;
                    return (_jsxs(Link, { href: item.href, role: "menuitemradio", "aria-checked": selected, className: "dk-switcher-option", "data-active": selected ? '' : undefined, onClick: () => setOpen(false), children: [item.icon ? (_jsx("span", { className: "dk-switcher-tile", "aria-hidden": "true", children: item.icon })) : null, _jsxs("span", { className: "dk-switcher-meta", children: [_jsx("span", { className: "dk-switcher-title", children: item.title }), item.subtitle ? _jsx("span", { className: "dk-switcher-sub", children: item.subtitle }) : null] }), _jsx(CheckIcon, {})] }, item.id));
                }) })) : null] }));
}
