'use client';
import { jsx as _jsx } from "react/jsx-runtime";
import { useState } from 'react';
import { CheckIcon, CopyIcon } from './copy-icons';
/**
 * Empties each blank line of a copy of the page's code, before its text is read: the line holds one
 * space of its own (`fillEmptyLines`, ../mdx/rehype-code.ts), which isn't the code's.
 */
export function emptyBlankLines(clone) {
    clone.querySelectorAll('.line').forEach((line) => {
        if (line.childNodes.length === 1 && line.firstChild.nodeType === Node.TEXT_NODE && line.textContent === ' ')
            line.textContent = '';
    });
}
/**
 * Extracts the text a code block's copy button writes to the clipboard.
 *
 * For an ordinary code block, this copies the block's text with each `.dk-copy-ignore` (a Twoslash
 * popup) turned into a line break. For a terminal transcript (a `<pre>` carrying `.dk-prompt`
 * elements), it strips `.dk-prompt` and `.dk-term-out` lines so only the clean runnable command(s)
 * are copied, joined by single newlines with leading/trailing blank lines trimmed.
 */
function textToCopy(pre) {
    const clone = pre.cloneNode(true);
    emptyBlankLines(clone);
    if (!clone.querySelector('.dk-prompt')) {
        clone.querySelectorAll('.dk-copy-ignore').forEach((node) => node.replaceWith('\n'));
        return clone.textContent ?? '';
    }
    const lineNodes = Array.from(clone.querySelectorAll('.line'));
    if (!lineNodes.length) {
        clone.querySelectorAll('.dk-prompt, .dk-term-out').forEach((node) => node.remove());
        clone.querySelectorAll('.dk-copy-ignore').forEach((node) => node.replaceWith('\n'));
        return (clone.textContent ?? '').trim();
    }
    const kept = [];
    for (const line of lineNodes) {
        if (line.classList.contains('dk-term-out'))
            continue;
        line.querySelectorAll('.dk-prompt').forEach((node) => node.remove());
        line.querySelectorAll('.dk-copy-ignore').forEach((node) => node.replaceWith('\n'));
        kept.push(line.textContent ?? '');
    }
    while (kept.length && kept[0].trim() === '')
        kept.shift();
    while (kept.length && kept[kept.length - 1].trim() === '')
        kept.pop();
    return kept.join('\n');
}
/**
 * A code block's copy button, with the page's one copy icon and a tooltip, as the heading's copy
 * button has.
 */
export function CodeCopyButton() {
    const [copied, setCopied] = useState(false);
    const copy = (event) => {
        const pre = event.currentTarget.closest('figure')?.querySelector('pre');
        if (!pre)
            return;
        void navigator.clipboard
            ?.writeText(textToCopy(pre))
            .then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        })
            .catch(() => { });
    };
    return (_jsx("button", { type: "button", className: "dk-code-copy inline-flex items-center justify-center p-1 transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dk-ring hover:text-dk-accent-foreground data-checked:text-dk-accent-foreground", "data-checked": copied || undefined, "aria-label": copied ? 'Copied' : 'Copy code', title: "Copy code", onClick: copy, children: copied ? _jsx(CheckIcon, {}) : _jsx(CopyIcon, {}) }));
}
