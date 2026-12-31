'use client';
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { Image, Link } from './link';
/*
 * The plainer MDX components every page gets (adapted, the icons Lucide's; see
 * THIRD_PARTY_LICENSES): links through the router, images, tables in a scrolling box, h1, h5 and h6
 * with a button that copies a link to them, and cards. ./mdx.tsx adds the rest.
 */
const SVG = { xmlns: 'http://www.w3.org/2000/svg', width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
const linkIcon = (_jsxs("svg", { ...SVG, children: [_jsx("path", { d: "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" }), _jsx("path", { d: "M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" })] }));
const copyCheckIcon = (_jsxs("svg", { ...SVG, children: [_jsx("path", { d: "m12 15 2 2 4-4" }), _jsx("rect", { width: "14", height: "14", x: "8", y: "8", rx: "2", ry: "2" }), _jsx("path", { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" })] }));
/** A heading: the text a link to itself, and a button that copies that link, shown on hover. */
function Heading({ as: As, ...props }) {
    const [checked, setChecked] = useState(false);
    if (!props.id)
        return _jsx(As, { ...props });
    const copy = () => {
        const url = new URL(window.location.href);
        url.hash = props.id;
        void navigator.clipboard.writeText(url.href).then(() => {
            setChecked(true);
            setTimeout(() => setChecked(false), 1500);
        });
    };
    return (_jsxs(As, { ...props, className: ['group/heading flex scroll-m-28 flex-row items-center gap-1', props.className].filter(Boolean).join(' '), children: [_jsx("a", { "data-card": "", href: `#${props.id}`, children: props.children }), _jsx("button", { "aria-label": "Copy Anchor Link", className: "inline-flex items-center justify-center rounded-md text-sm font-medium duration-100 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dk-ring hover:bg-dk-accent hover:text-dk-accent-foreground p-1 [&_svg]:size-4 not-prose shrink-0 text-dk-muted-foreground opacity-0 transition-opacity group-hover/heading:opacity-100", onClick: copy, children: checked ? copyCheckIcon : linkIcon })] }));
}
function Cards({ className, ...props }) {
    return _jsx("div", { ...props, className: ['grid grid-cols-2 gap-3 @container', className].filter(Boolean).join(' ') });
}
/** A card, a link when it has an `href`. */
function Card({ icon, title, description, className, children, ...props }) {
    const classes = ['block rounded-xl border bg-dk-card p-4 text-dk-card-foreground transition-colors @max-lg:col-span-full', props.href && 'hover:bg-dk-accent/80', className].filter(Boolean).join(' ');
    const body = (_jsxs(_Fragment, { children: [icon ? _jsx("div", { className: "not-prose mb-2 w-fit shadow-md rounded-lg border bg-dk-muted p-1.5 text-dk-muted-foreground [&_svg]:size-4", children: icon }) : null, _jsx("h3", { className: "not-prose mb-1 text-sm font-medium", children: title }), description ? _jsx("p", { className: "my-0! text-sm text-dk-muted-foreground", children: description }) : null, _jsx("div", { className: "text-sm text-dk-muted-foreground prose-no-margin empty:hidden", children: children })] }));
    if (props.href) {
        return (_jsx(Link, { ...props, "data-card": true, className: classes, children: body }));
    }
    return (_jsx("div", { ...props, "data-card": true, className: classes, children: body }));
}
export const defaultMdxComponents = {
    a: Link,
    img: (props) => _jsx(Image, { sizes: "(max-width: 768px) 100vw, (max-width: 1200px) 70vw, 900px", ...props, className: ['rounded-lg', props.className].filter(Boolean).join(' ') }),
    h1: (props) => _jsx(Heading, { as: "h1", ...props }),
    h5: (props) => _jsx(Heading, { as: "h5", ...props }),
    h6: (props) => _jsx(Heading, { as: "h6", ...props }),
    table: (props) => (_jsx("div", { className: "relative overflow-auto prose-no-margin my-6", children: _jsx("table", { ...props }) })),
    Card,
    Cards,
};
