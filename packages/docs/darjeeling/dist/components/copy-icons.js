import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// The one copy icon and the one check every copy button of the page draws: the heading's, the code
// block's and "Copy agent prompt" (Lucide's copy and check), so one act has one icon.
const ICON = { viewBox: '0 0 24 24', width: 16, height: 16, fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
export function CopyIcon() {
    return (_jsxs("svg", { ...ICON, children: [_jsx("rect", { width: "14", height: "14", x: "8", y: "8", rx: "2" }), _jsx("path", { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" })] }));
}
export function CheckIcon() {
    return (_jsx("svg", { ...ICON, children: _jsx("path", { d: "M20 6 9 17l-5-5" }) }));
}
