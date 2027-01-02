'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
/*
 * The light and dark switch: a pill holding a sun and a moon, the current one on a wash (adapted,
 * the icons Lucide's; see THIRD_PARTY_LICENSES). Until the page hydrates neither is marked,
 * since the server cannot know the reader's theme.
 */
const SVG = { xmlns: 'http://www.w3.org/2000/svg', width: 24, height: 24, viewBox: '0 0 24 24', fill: 'currentColor', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
const icon = (active) => `size-6.5 p-1.5 ${active ? 'bg-dk-accent text-dk-accent-foreground' : 'text-dk-muted-foreground'}`;
export function ThemeSwitch() {
    const { setTheme, resolvedTheme } = useTheme();
    const [mounted, setMounted] = useState(false);
    useEffect(() => setMounted(true), []);
    const value = mounted ? resolvedTheme : null;
    const change = (theme) => {
        if (document.startViewTransition)
            document.startViewTransition(() => flushSync(() => setTheme(theme)));
        else
            setTheme(theme);
    };
    return (_jsxs("button", { className: "inline-flex items-center rounded-full border p-1 overflow-hidden *:rounded-full", "aria-label": "Toggle Theme", onClick: () => change(value === 'light' ? 'dark' : 'light'), "data-theme-toggle": "", children: [_jsxs("svg", { ...SVG, className: icon(value === 'light'), children: [_jsx("circle", { cx: "12", cy: "12", r: "4" }), _jsx("path", { d: "M12 2v2" }), _jsx("path", { d: "M12 20v2" }), _jsx("path", { d: "m4.93 4.93 1.41 1.41" }), _jsx("path", { d: "m17.66 17.66 1.41 1.41" }), _jsx("path", { d: "M2 12h2" }), _jsx("path", { d: "M20 12h2" }), _jsx("path", { d: "m6.34 17.66-1.41 1.41" }), _jsx("path", { d: "m19.07 4.93-1.41 1.41" })] }), _jsx("svg", { ...SVG, className: icon(value === 'dark'), children: _jsx("path", { d: "M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401" }) })] }));
}
