import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { InlineCode } from './inline-code';
/**
 * A detail the reader can open, drawn quietly: a muted line with a chevron, and the opened text set
 * off by a thin rule on its left. `<Accordion>` is a bordered card, which reads as the most
 * important thing on the page; this reads as a detail, so it does not seem so visually important.
 *
 * A native `<details>`, so it opens without JavaScript and the browser's find-in-page opens it. The
 * `id` goes on the summary, inside the `<details>`: a link to `#id` then opens it, because a
 * fragment's target inside a closed `<details>` opens it. The summary is a string attribute, so
 * that `remarkSections` can read it from the source; a part of it between backticks is code, as in
 * Markdown.
 */
export function Details({ summary, id, children }) {
    const parts = summary.split('`').map((part, i) => (i % 2 ? _jsx(InlineCode, { children: part }, i) : part));
    return (_jsxs("details", { className: "dk-details", children: [_jsx("summary", { id: id, children: _jsx("span", { children: parts }) }), _jsx("div", { className: "dk-details-body", children: children })] }));
}
