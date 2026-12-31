import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Link } from './link';
/** Two-column grid of destination cards for overview pages (such as Deployment or Dialects). */
export function LinkCards({ children }) {
    return _jsx("div", { className: "dk-link-cards not-prose", children: children });
}
/** One clickable destination card with an optional icon tile, preview badge, and description. */
export function LinkCard({ title, href, description, icon, badge, }) {
    return (_jsxs(Link, { href: href, className: "dk-link-card", children: [_jsxs("div", { className: "dk-link-card-head", children: [icon ? (_jsx("span", { className: "dk-link-card-icon", "aria-hidden": "true", children: icon })) : null, _jsx("span", { className: "dk-link-card-title", children: title }), badge ? _jsx("span", { className: "dk-pages-badge", children: badge }) : null, _jsxs("svg", { className: "dk-link-card-arrow", viewBox: "0 0 24 24", width: "14", height: "14", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [_jsx("path", { d: "M5 12h14" }), _jsx("path", { d: "m12 5 7 7-7 7" })] })] }), _jsx("p", { className: "dk-link-card-desc", children: description })] }));
}
