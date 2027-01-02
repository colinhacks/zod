'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useSearchContext } from './provider';
import { createContext, lazy, use, useEffect } from 'react';
import { flushSync } from 'react-dom';
// What opens the search of a site with several pages (HANDBOOK, "Search"): the field under the name
// in the left column, the icon in the top row and the field at the head of the list on a phone, and
// the `/` key. The dialog itself (./search.tsx) and the search it runs (../search/engine.ts) load
// apart from the page, and the index only once a reader goes to search.
const dialog = () => import('./search');
/** The dialog, for the search provider (./provider.tsx), which opens it on ⌘K and Ctrl+K. */
export const SearchDialog = lazy(dialog);
/** The address of the site's search index, or nothing on a site without search. */
export const SearchIndexUrl = createContext(undefined);
export function SearchIcon({ size = 16 }) {
    return (_jsxs("svg", { viewBox: "0 0 24 24", width: size, height: size, fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [_jsx("circle", { cx: "11", cy: "11", r: "7.5" }), _jsx("path", { d: "m20.5 20.5-4.2-4.2" })] }));
}
/**
 * How a control opens the search: at once, inside the press, so a phone raises its keyboard for
 * the input the dialog focuses; and the index is fetched as soon as a pointer or the keyboard
 * reaches the control, before the press.
 */
function useOpenSearch(before) {
    const { setOpenSearch } = useSearchContext();
    const index = use(SearchIndexUrl);
    const warm = () => {
        if (index)
            void dialog().then((module) => module.loadIndex(index));
    };
    return {
        onPointerEnter: warm,
        onFocus: warm,
        onTouchStart: warm,
        onClick: () => flushSync(() => {
            before?.();
            setOpenSearch(true);
        }),
    };
}
/** The search field's look, as a button: an icon, "Search", and the keys that open it. `onOpen` runs first, to close what holds the field. */
export function SearchField({ onOpen }) {
    const { enabled, hotKey } = useSearchContext();
    const open = useOpenSearch(onOpen);
    if (!enabled)
        return null;
    return (_jsxs("button", { type: "button", className: "dk-search-field", "aria-haspopup": "dialog", "aria-keyshortcuts": "Meta+K Control+K /", ...open, children: [_jsx(SearchIcon, { size: 15 }), _jsx("span", { children: "Search" }), _jsx("kbd", { "aria-hidden": "true", children: hotKey.map((key, i) => (_jsx("span", { children: key.display }, i))) })] }));
}
/** A button that opens the search, for a site's own header too: an icon, or `children`. Nothing on a site without search. */
export function SearchButton({ children, ...props }) {
    const { enabled } = useSearchContext();
    const open = useOpenSearch();
    if (!enabled)
        return null;
    return (_jsx("button", { type: "button", "aria-label": children ? undefined : 'Search', "aria-haspopup": "dialog", "aria-keyshortcuts": "Meta+K Control+K /", ...props, ...open, children: children ?? _jsx(SearchIcon, { size: 18 }) }));
}
const typing = (event) => {
    const target = event.composedPath?.()[0] ?? event.target;
    return target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
};
/** The `/` key opens the search from anywhere on the page but a field being typed in. */
export function SearchKeys() {
    const { setOpenSearch } = useSearchContext();
    useEffect(() => {
        const onKeyDown = (event) => {
            if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented || typing(event))
                return;
            event.preventDefault();
            setOpenSearch(true);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [setOpenSearch]);
    return null;
}
