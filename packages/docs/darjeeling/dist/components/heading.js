'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import site from '@/docs.config';
import { CheckIcon, CopyIcon } from './copy-icons';
const ICON = { viewBox: '0 0 24 24', width: 16, height: 16, fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
const linkIcon = (_jsxs("svg", { ...ICON, children: [_jsx("path", { d: "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" }), _jsx("path", { d: "M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" })] }));
/** A button that copies `text()` to the clipboard and shows a check for a moment. */
function CopyButton({ className, label, icon, text }) {
    const [copied, setCopied] = useState(false);
    const copy = () => {
        const value = text();
        void navigator.clipboard
            ?.writeText(value)
            .then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        })
            .catch(() => { });
    };
    return (_jsx("button", { type: "button", className: `${className} not-prose`, "aria-label": label, title: label, onClick: copy, children: copied ? _jsx(CheckIcon, {}) : icon }));
}
/**
 * A section heading. A link icon sits in the margin to its left, in a light gray, shown while the
 * heading is hovered or the icon has keyboard focus, and always on a device without hover (a
 * phone): clicking it copies the section's URL (`#<id>`, and `?section=<id>` with it where a server
 * answers for the section, `sectionLinks` in ../site.ts) and updates the address bar. An h2 and
 * an h3 also carry, at the right end of the line, a button that copies the section as Markdown
 * (`remarkSections` in ../mdx/remark-sections.ts), to paste into an agent. The heading text is
 * plain text, not a link, so it carries none of the link underline.
 */
export function Heading({ as: As, id, children, className, 'data-section': section, ...props }) {
    if (!id)
        return _jsx(As, { className: className, ...props, children: children });
    const url = () => {
        const url = new URL(window.location.href);
        if (site.sectionLinks ?? site.og?.sections)
            url.searchParams.set('section', id);
        else
            url.searchParams.delete('section');
        url.hash = id;
        history.replaceState(null, '', url);
        return url.href;
    };
    return (_jsxs(As, { id: id, className: ['dk-heading', className].filter(Boolean).join(' '), ...props, children: [_jsx(CopyButton, { className: "dk-anchor", label: "Copy a link to this section", icon: linkIcon, text: url }), _jsx("span", { className: "dk-heading-text", children: children }), section && _jsx(CopyButton, { className: "dk-copy-section", label: "Copy this section as Markdown", icon: _jsx(CopyIcon, {}), text: () => section })] }));
}
