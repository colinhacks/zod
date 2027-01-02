'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link } from './link';
import { SearchButton } from './search-trigger';
import { ThemeSwitch } from './theme-switch';
export function GitHubIcon({ className }) {
    // The GitHub mark, as nub's site draws it.
    return (_jsx("svg", { viewBox: "0 0 24 24", fill: "currentColor", "aria-hidden": true, className: className, children: _jsx("path", { d: "M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" }) }));
}
function StarOutlineIcon() {
    return (_jsx("svg", { viewBox: "0 0 24 24", width: "13", height: "13", fill: "none", stroke: "currentColor", strokeWidth: "1.9", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: _jsx("path", { d: "m12 2.75 2.82 5.72 6.31.92-4.57 4.45 1.08 6.29L12 17.16l-5.64 2.97 1.08-6.29-4.57-4.45 6.31-.92Z" }) }));
}
/** Compact circular sun/moon theme button for the desktop Blueprint Rails topbar. */
export function ThemeToggle() {
    const { setTheme, resolvedTheme } = useTheme();
    const [mounted, setMounted] = useState(false);
    useEffect(() => setMounted(true), []);
    const dark = mounted ? resolvedTheme !== 'light' : true;
    const toggle = () => {
        const next = dark ? 'light' : 'dark';
        if (document.startViewTransition)
            document.startViewTransition(() => flushSync(() => setTheme(next)));
        else
            setTheme(next);
    };
    return (_jsx("button", { type: "button", className: "dk-theme-btn", onClick: toggle, "aria-label": dark ? 'Switch to light theme' : 'Switch to dark theme', "data-theme-toggle": "", children: dark ? (_jsxs("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.75", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [_jsx("circle", { cx: "12", cy: "12", r: "4" }), _jsx("path", { d: "M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" })] })) : (_jsx("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.75", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: _jsx("path", { d: "M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" }) })) }));
}
/**
 * Sticky translucent desktop topbar (`>= 64rem`), pixel-flush with the outer Blueprint Rails
 * borders and `+` drafting crosshairs: brand on the left, right-aligned nav links, circular
 * `ThemeToggle`, and GitHub `Star` pill on the right, which shows `stars` in place of its word.
 */
export function DocsTopbar({ brand, github, nav, stars, }) {
    return (_jsx("header", { className: "dk-topbar", children: _jsxs("div", { className: "dk-topbar-inner", children: [_jsx("div", { className: "dk-topbar-brand", children: brand }), _jsxs("div", { className: "dk-topbar-right", children: [nav?.length ? (_jsx("nav", { className: "dk-topnav", "aria-label": "Primary", children: nav.map((item) => {
                                const external = /^https?:\/\//.test(item.href);
                                if (external) {
                                    return (_jsx("a", { href: item.href, rel: "noreferrer noopener", target: "_blank", children: item.label }, item.href));
                                }
                                return (_jsx(Link, { href: item.href, "aria-current": item.active ? 'page' : undefined, children: item.label }, item.href));
                            }) })) : null, _jsxs("div", { className: "dk-topbar-actions", children: [_jsx(ThemeToggle, {}), github ? (_jsxs("a", { href: github, rel: "noreferrer noopener", target: "_blank", className: "dk-topbar-star", "data-dk-count": stars ? '' : undefined, children: [_jsx(GitHubIcon, { className: stars ? 'size-4.5' : 'size-3.5 shrink-0' }), stars ? _jsx("span", { className: "sr-only", children: "Star on GitHub" }) : null, _jsx(StarOutlineIcon, {}), _jsx("span", { children: stars || 'Star' })] })) : null] })] })] }) }));
}
const VARIADIC_SQUARES = [
    { x: 93.95, y: 93.95, fill: '#65adff' },
    { x: 141.09, y: 93.95, fill: '#c88ef1' },
    { x: 329.66, y: 93.95, fill: '#00c89c' },
    { x: 376.8, y: 93.95, fill: '#00bdf1' },
    { x: 93.95, y: 141.09, fill: '#65adff' },
    { x: 141.09, y: 141.09, fill: '#c88ef1' },
    { x: 329.66, y: 141.09, fill: '#00c89c' },
    { x: 376.8, y: 141.09, fill: '#00bdf1' },
    { x: 93.95, y: 188.23, fill: '#65adff' },
    { x: 141.09, y: 188.23, fill: '#c88ef1' },
    { x: 329.66, y: 188.23, fill: '#00c89c' },
    { x: 376.8, y: 188.23, fill: '#00bdf1' },
    { x: 93.95, y: 235.38, fill: '#65adff' },
    { x: 141.09, y: 235.38, fill: '#c88ef1' },
    { x: 282.52, y: 235.38, fill: '#a8b532' },
    { x: 329.66, y: 235.38, fill: '#00c89c' },
    { x: 93.95, y: 282.52, fill: '#65adff' },
    { x: 141.09, y: 282.52, fill: '#c88ef1' },
    { x: 235.38, y: 282.52, fill: '#ee9138' },
    { x: 282.52, y: 282.52, fill: '#a8b532' },
    { x: 93.95, y: 329.66, fill: '#65adff' },
    { x: 141.09, y: 329.66, fill: '#c88ef1' },
    { x: 188.23, y: 329.66, fill: '#f77f9e' },
    { x: 235.38, y: 329.66, fill: '#ee9138' },
    { x: 93.95, y: 376.8, fill: '#65adff' },
    { x: 141.09, y: 376.8, fill: '#c88ef1' },
    { x: 188.23, y: 376.8, fill: '#f77f9e' },
];
function VariadicMark() {
    return (_jsx("svg", { viewBox: "80 80 352 352", width: "14", height: "14", "aria-hidden": "true", children: VARIADIC_SQUARES.map((s) => (_jsx("rect", { x: s.x, y: s.y, width: 41.25, height: 41.25, rx: 8.66, fill: s.fill }, `${s.x}-${s.y}`))) }));
}
/**
 * Single-row minimal docs footer (Option B): legal & optional Variadic attribution on the left,
 * per-page `Edit page ↗` and GitHub `Star` (with optional build-time `stars` count) pill on the
 * right. Never makes offsite browser requests; sites pass `stars` from their build-time loader.
 */
export function MinimalFooter({ legal, github, editUrl, variadic, stars = null, }) {
    return (_jsxs("div", { className: "dk-footer-row", children: [_jsxs("div", { className: "dk-footer-legal", children: [legal ? _jsx("span", { children: legal }) : null, legal && variadic ? _jsx("span", { "aria-hidden": "true", children: "\u00B7" }) : null, variadic ? (_jsxs("a", { className: "dk-footer-variadic", href: "https://variadic.sh", rel: "noreferrer noopener", target: "_blank", children: [_jsx(VariadicMark, {}), _jsx("span", { children: "Variadic" })] })) : null] }), _jsxs("div", { className: "dk-footer-right", children: [editUrl ? (_jsxs("a", { className: "dk-footer-edit", href: editUrl, rel: "noreferrer noopener", target: "_blank", children: ["Edit page", _jsx("span", { "aria-hidden": "true", className: "dk-pages-out", children: "\u2197" })] })) : null, github ? (_jsxs("a", { className: "dk-gh-split", href: github, rel: "noreferrer noopener", target: "_blank", children: [_jsxs("span", { className: "dk-gh-split-left", children: [_jsx(GitHubIcon, { className: "size-3.5 shrink-0" }), _jsx(StarOutlineIcon, {}), _jsx("span", { children: "Star" })] }), stars ? _jsx("span", { className: "dk-gh-split-count", children: stars }) : null] })) : null] })] }));
}
const linkClass = 'inline-flex items-center gap-1.5 text-sm text-dk-muted-foreground transition-colors hover:text-dk-foreground';
/** Above "On this page", in the left column. */
export function TocHeader({ brand }) {
    return _jsx("div", { className: "mb-6", children: brand });
}
/**
 * Below the entries, in the left column: the repository, then the theme switch, and under the
 * link nub's handwritten "Leave a star!" (nub/site/src/components/toc-star-nudge.tsx), its arrow
 * rising to the link's bottom middle. The column has a fixed width, so the arrow is a static
 * drawing: the link (icon and "GitHub") is about 64px wide, so its bottom middle is (32, 32) and
 * the tip sits 6px under it, at (32, 38). The note is in `--dk-star`, by default the accent that
 * carries text (`--color-dk-primary`), so it keeps its contrast in both themes.
 *
 * The note is drawn over the footer's bottom padding, which ends 8px above the window's edge. 48px
 * of padding would hold the note alone and leave it just above that edge, where the address bubble
 * Chrome shows in the window's bottom-left corner while a link is hovered (about 24px tall) covered
 * it; the 40px beyond those 48 keep the note clear of the bubble at every window height.
 */
export function TocFooter({ github }) {
    // The row holds the theme switch's 36px from the first paint: on a slow connection the browser
    // painted the row before the switch had streamed in, and the switch then grew it by 9px.
    return (_jsx("div", { className: "mt-6 border-t pt-3 pb-[88px]", children: _jsx(ThemeRow, { children: _jsx(GitHubStar, { github: github }) }) }));
}
/** A row with the theme switch at its right end. */
export function ThemeRow({ children }) {
    return (_jsxs("div", { className: "flex min-h-9 items-center justify-between gap-3", children: [children, _jsx(ThemeSwitch, {})] }));
}
/** The repository's link with its handwritten note (`TocFooter`). */
export function GitHubStar({ github }) {
    return (_jsxs("div", { className: "relative", children: [_jsxs("a", { href: github, rel: "noreferrer noopener", target: "_blank", className: `${linkClass} py-1.5`, children: ["GitHub", _jsx("span", { "aria-hidden": true, className: "dk-pages-out", children: "\u2197" })] }), _jsxs("div", { "aria-hidden": true, className: "dk-star pointer-events-none absolute left-0 top-0 select-none", children: [_jsxs("svg", { viewBox: "0 0 120 100", fill: "none", className: "absolute left-0 top-0 h-[100px] w-[120px]", children: [_jsx("path", { d: "M44 62 C 34 56, 28 48, 32 38", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round" }), _jsx("path", { d: "M26 46 L 32 38 L 39 45", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round" })] }), _jsx("span", { className: "absolute left-[50px] top-[62px] block w-fit -rotate-3 whitespace-nowrap font-[family-name:var(--font-hand)] text-lg leading-none", children: "Leave a star!" })] })] }));
}
/**
 * Under the table of contents, on a site of several pages (`DocsShell`'s `pages`), as nub's docs end
 * theirs (nub/site/src/components/toc-star-nudge.tsx): a hairline, the repository's mark and name,
 * and under them the handwritten "Leave a star!", its arrow rising to the link's bottom middle. The
 * drawing hangs from the link's own box (`.dk-toc-star-note`, style.css), so it lands on the middle
 * whatever the name's width.
 */
export function TocStar({ github }) {
    const name = github.replace(/^https?:\/\/github\.com\//, '').replace(/\/$/, '');
    return (_jsx("div", { className: "dk-toc-star", children: _jsxs("span", { className: "dk-toc-star-anchor", children: [_jsxs("a", { href: github, rel: "noreferrer noopener", target: "_blank", className: "dk-toc-star-link", children: [_jsx(GitHubIcon, { className: "size-3.5 shrink-0" }), _jsx("span", { children: name })] }), _jsxs("span", { "aria-hidden": true, className: "dk-star dk-toc-star-note", children: [_jsxs("svg", { viewBox: "0 0 120 100", fill: "none", children: [_jsx("path", { d: "M44 62 C 34 56, 28 48, 32 38" }), _jsx("path", { d: "M26 46 L 32 38 L 39 45" })] }), _jsx("span", { children: "Leave a star!" })] })] }) }));
}
/**
 * Below xl, where the left column is hidden: one row above the title, not sticky. On a `centered`
 * page, which has no left column, it stays at every width and shares both edges of the page's column.
 */
export function TopRow({ brand, github, centered, paged }) {
    const shape = paged ? 'max-w-[900px] pb-4 lg:hidden' : centered ? 'max-w-[calc(var(--dk-column)+4rem)] xl:px-8 xl:pt-8' : 'max-w-[900px] xl:hidden';
    return (_jsxs("div", { className: `[grid-area:header] mx-auto flex w-full items-center gap-3 px-4 pt-4 md:px-6 ${shape}`, children: [brand, _jsx("div", { className: "flex-1" }), _jsx(SearchButton, { className: `${linkClass} -my-2 -ml-2 -mr-2.5 p-2` }), _jsx("a", { href: github, rel: "noreferrer noopener", target: "_blank", className: linkClass, "aria-label": "GitHub", children: _jsx(GitHubIcon, { className: "size-4" }) }), _jsx(ThemeSwitch, {})] }));
}
