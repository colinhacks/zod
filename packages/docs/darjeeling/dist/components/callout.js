import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { InlineCode } from './inline-code';
const lightbulb = (_jsxs("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [_jsx("path", { d: "M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" }), _jsx("path", { d: "M9 18h6" }), _jsx("path", { d: "M10 22h4" })] }));
const warning = (_jsxs("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [_jsx("path", { d: "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" }), _jsx("path", { d: "M12 9v4" }), _jsx("path", { d: "M12 17h.01" })] }));
/**
 * A note set apart from the prose: a flat card whose header bar, ruled off like a code block's
 * title bar, holds an amber icon and the label (the title, or "Note"; "Warning" for a warning), and
 * the text below it two sizes under the body's and a step dimmer, so it reads as an aside. A note's
 * icon is a lightbulb: an amber circled "i" read as an exclamation mark, a warning, and amber on a
 * lightbulb reads as light. A part of a title between backticks is code, as in Markdown.
 */
export function Callout({ title, type = 'info', children }) {
    const warns = type === 'warn' || type === 'warning' || type === 'error';
    const label = title ?? (warns ? 'Warning' : 'Note');
    const parts = label.split('`').map((part, i) => (i % 2 ? _jsx(InlineCode, { children: part }, i) : part));
    return (_jsxs("aside", { className: "dk-callout", "data-type": warns ? 'warning' : 'info', children: [_jsxs("div", { className: "dk-callout-head", children: [warns ? warning : lightbulb, _jsx("span", { children: parts })] }), _jsx("div", { className: "dk-callout-body", children: children })] }));
}
