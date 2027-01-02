'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { ThemeProvider, useTheme } from 'next-themes';
import { Suspense, createContext, use, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
/*
 * What every page sits in (adapted; see THIRD_PARTY_LICENSES): next-themes' theme provider with the
 * `d` key to switch, and, on a site with search, the search's context and its dialog.
 */
/** Whether a key press belongs to a field being typed in or an open dialog (the search's). */
function typing(event) {
    const target = event.composedPath?.()[0] ?? event.target;
    if (!(target instanceof HTMLElement))
        return false;
    if (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
        return true;
    return target.closest('[role="dialog"]') !== null;
}
/** The `d` key switches between light and dark. */
function ThemeHotKey() {
    const { setTheme, resolvedTheme } = useTheme();
    const resolved = useRef(resolvedTheme);
    resolved.current = resolvedTheme;
    useEffect(() => {
        const onKeyDown = (event) => {
            if (event.defaultPrevented || event.isComposing || typing(event))
                return;
            if (event.metaKey || event.ctrlKey || event.altKey || event.key.toLowerCase() !== 'd')
                return;
            event.preventDefault();
            const next = resolved.current === 'dark' ? 'light' : 'dark';
            if (document.startViewTransition)
                document.startViewTransition(() => flushSync(() => setTheme(next)));
            else
                setTheme(next);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [setTheme]);
    return null;
}
const SearchContext = createContext({ enabled: false, open: false, hotKey: [], setOpenSearch: () => undefined });
export const useSearchContext = () => use(SearchContext);
/** ⌘ on a Mac, Ctrl elsewhere, decided once the page is in a browser. */
function MetaOrControl() {
    const [key, setKey] = useState('⌘');
    useEffect(() => {
        if (/Windows|Linux/i.test(window.navigator.userAgent))
            setKey('Ctrl');
    }, []);
    return key;
}
const HOT_KEYS = [
    { key: (event) => event.metaKey || event.ctrlKey, display: _jsx(MetaOrControl, {}) },
    { key: 'k', display: 'K' },
];
/** ⌘K or Ctrl+K opens and closes the dialog, which is rendered from the first time it is asked for. */
function SearchProvider({ SearchDialog, children }) {
    const [open, setOpen] = useState(false);
    useEffect(() => {
        const onKeyDown = (event) => {
            if (HOT_KEYS.every((hotKey) => (typeof hotKey.key === 'string' ? event.key === hotKey.key : hotKey.key(event)))) {
                setOpen((open) => !open);
                event.preventDefault();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);
    const value = useMemo(() => ({ enabled: true, open, hotKey: HOT_KEYS, setOpenSearch: setOpen }), [open]);
    return (_jsxs(SearchContext, { value: value, children: [_jsx(Suspense, { fallback: null, children: _jsx(SearchDialog, { open: open, onOpenChange: setOpen }) }), children] }));
}
export function RootProvider({ search, theme, themeKey = true, children }) {
    return (_jsxs(ThemeProvider, { attribute: "class", defaultTheme: "system", enableSystem: true, disableTransitionOnChange: true, ...theme, children: [themeKey ? _jsx(ThemeHotKey, {}) : null, search ? _jsx(SearchProvider, { SearchDialog: search, children: children }) : children] }));
}
