'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { createContext, use } from 'react';
import { BaseTabs, BaseTabsContent, BaseTabsList, BaseTabsTrigger } from './tabs';
/*
 * A code block and a group of code tabs (adapted; see THIRD_PARTY_LICENSES): a card around Shiki's
 * `<pre>`, with the file name in a bar when the block has a `title`, and a group's tabs in a strip
 * above its blocks. ./mdx.tsx gives it its copy button (./code-copy.tsx) as `Actions`.
 */
/** Set inside a group of code tabs, whose blocks lose their own card. */
const InTabsContext = createContext(false);
export function Pre({ className, ...props }) {
    return _jsx("pre", { ...props, className: ['min-w-full w-max *:flex *:flex-col', className].filter(Boolean).join(' ') });
}
export function CodeBlock({ ref, title, keepBackground = false, icon, Actions = () => null, children, className, ...props }) {
    const inTab = use(InTabsContext);
    return (_jsxs("figure", { ref: ref, dir: "ltr", ...props, tabIndex: -1, className: [
            inTab ? 'bg-dk-secondary -mx-px -mb-px' : 'my-4 bg-dk-card',
            keepBackground && 'bg-(--shiki-light-bg) dark:bg-(--shiki-dark-bg)',
            'shiki relative border not-prose text-sm',
            className,
        ]
            .filter(Boolean)
            .join(' '), children: [title ? (_jsxs("div", { className: "flex text-dk-muted-foreground items-center gap-2 h-9.5 border-b px-4", children: [typeof icon === 'string' ? _jsx("div", { className: "[&_svg]:size-3.5", dangerouslySetInnerHTML: { __html: icon } }) : icon, _jsx("figcaption", { className: "flex-1 truncate", children: title }), Actions({ className: '-me-2' })] })) : (Actions({ className: 'absolute top-3 right-2 z-2 backdrop-blur-lg text-dk-muted-foreground' })), _jsx("div", { role: "region", tabIndex: 0, className: "text-[0.8125rem] py-3.5 overflow-auto max-h-[600px] dk-scroll-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-dk-ring", style: {
                    '--padding-right': !title ? 'calc(var(--spacing) * 8)' : undefined,
                    maxHeight: props['data-max-lines'] ? `calc(${Number(props['data-max-lines'])} * 1.7 * var(--dk-code-size, 13px) + 1.75rem)` : undefined,
                    counterSet: props['data-line-numbers'] ? `line ${Number(props['data-line-numbers-start'] ?? 1) - 1}` : undefined,
                }, children: children })] }));
}
/** A group of code tabs (remark-code-tab writes one for consecutive blocks with a `tab`). */
export function CodeBlockTabs({ className, children, ...props }) {
    const nested = use(InTabsContext);
    return (_jsx(BaseTabs, { ...props, className: ['bg-dk-card border', !nested && 'my-4', className].filter(Boolean).join(' '), children: _jsx(InTabsContext, { value: true, children: children }) }));
}
export function CodeBlockTabsList({ className, ...props }) {
    return _jsx(BaseTabsList, { ...props, className: ['flex flex-row px-2 overflow-x-auto text-dk-muted-foreground', className].filter(Boolean).join(' ') });
}
export function CodeBlockTabsTrigger({ children, className, ...props }) {
    return (_jsx(BaseTabsTrigger, { ...props, className: [
            'relative group inline-flex text-sm font-medium text-nowrap items-center transition-colors gap-2 px-2 py-1.5 hover:text-dk-accent-foreground data-[state=active]:text-dk-primary [&_svg]:size-3.5',
            className,
        ]
            .filter(Boolean)
            .join(' '), children: children }));
}
export function CodeBlockTab(props) {
    return _jsx(BaseTabsContent, { ...props });
}
