import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Children, createContext, isValidElement, useContext } from 'react';
import { Link } from './link';
const ColumnsContext = createContext([]);
const CellIndexContext = createContext(null);
/**
 * Row-aligned editorial comparison columns (`Option 2`): sits flat on the page canvas with no card
 * boxes, no fills, and no accordions. Each `<CompareRow>` spans full width under a shared `1px`
 * hairline with a plain question-style label above 2 or 3 aligned `<CompareCell>` columns.
 */
export function Compare({ columns, children, }) {
    const count = Math.max(1, columns.length);
    return (_jsx(ColumnsContext.Provider, { value: columns, children: _jsxs("div", { className: "dk-compare not-prose", "data-cols": count, style: { '--dk-compare-cols': count }, children: [_jsx("div", { className: "dk-compare-head", role: "row", children: columns.map((col) => (_jsxs("div", { className: "dk-compare-hcol", "data-accent": col.accent ? '' : undefined, role: "columnheader", children: [_jsx("span", { className: "dk-compare-hname", children: col.name }), col.sub ? _jsx("span", { className: "dk-compare-hsub", children: col.sub }) : null] }, col.name))) }), _jsx("div", { className: "dk-compare-body", children: children })] }) }));
}
/** One comparison dimension spanning the full reading column above its aligned tool cells. */
export function CompareRow({ label, children }) {
    let idx = 0;
    const cells = Children.map(children, (child) => {
        if (!isValidElement(child))
            return child;
        const i = idx++;
        return _jsx(CellIndexContext.Provider, { value: i, children: child });
    });
    return (_jsxs("div", { className: "dk-compare-row", children: [_jsx("div", { className: "dk-compare-label", children: label }), _jsx("div", { className: "dk-compare-cells", children: cells })] }));
}
/** One tool's flat editorial answer inside a `<CompareRow>`, with a bold lead phrase and calm detail. */
export function CompareCell({ lead, tool, children, }) {
    const columns = useContext(ColumnsContext);
    const idx = useContext(CellIndexContext);
    const col = idx !== null ? columns[idx] : undefined;
    const mobileTool = tool ?? col?.name;
    return (_jsxs("div", { className: "dk-compare-cell", "data-accent": col?.accent ? '' : undefined, children: [mobileTool ? _jsx("span", { className: "dk-compare-mobile-tool", children: mobileTool }) : null, lead ? _jsx("strong", { className: "dk-compare-lead", children: lead }) : null, children ? _jsx("div", { className: "dk-compare-copy", children: children }) : null] }));
}
/** Flat hairline-ruled landscape list for multi-tool overviews (replaces wide multi-column prose tables). */
export function CompareList({ children }) {
    return _jsx("div", { className: "dk-compare-list not-prose", children: children });
}
/** One system in a `<CompareList>`: name + placement on the left, mono summary line + prose on the right. */
export function CompareEntry({ name, href, where, meta, accent, children, }) {
    const isExternal = href ? /^https?:\/\//.test(href) : false;
    const heading = href ? (isExternal ? (_jsx("a", { className: "dk-compare-entry-link", href: href, rel: "noreferrer noopener", target: "_blank", children: name })) : (_jsx(Link, { className: "dk-compare-entry-link", href: href, children: name }))) : (name);
    return (_jsxs("div", { className: "dk-compare-entry", "data-accent": accent ? '' : undefined, children: [_jsxs("div", { className: "dk-compare-entry-who", children: [_jsx("div", { className: "dk-compare-entry-name", children: heading }), where ? _jsx("div", { className: "dk-compare-entry-where", children: where }) : null] }), _jsxs("div", { className: "dk-compare-entry-body", children: [meta ? _jsx("div", { className: "dk-compare-entry-meta", children: meta }) : null, children ? _jsx("div", { className: "dk-compare-entry-copy", children: children }) : null] })] }));
}
