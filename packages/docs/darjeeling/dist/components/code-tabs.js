import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
import { CodeBlockTabsList } from './codeblock';
import { Children, Fragment, cloneElement, isValidElement } from 'react';
import { PrepaintCodeBlockTabs } from './prepaint';
/** The elements among `children`, with fragments opened: MDX wraps a tab's block in one. */
const elements = (children) => Children.toArray(children).filter(isValidElement).flatMap((child) => (child.type === Fragment ? elements(child.props.children) : [child]));
/**
 * A code-tab group (`CodeBlockTabs`, which remark-code-tab writes for consecutive blocks with a
 * `tab`). When every tab's block carries the same `title`, as `title="get_user.sql" tab="Postgres"`
 * blocks do, the file name moves to the right end of the tab strip and leaves the blocks, so the
 * group has one bar, the tabs on the left and the file on the right, instead of the strip above a
 * second bar with the name. Each block keeps its copy button, which floats over the code of a block
 * without a title. A group whose tabs carry different titles, or none (a hero of `main.ts` beside
 * the file it imports), keeps each title on its block. Every group server-renders every panel, so
 * that a reader of the HTML (a coding agent, a search engine) gets every tab's code, and a group
 * whose choice is saved (`tab-group`) shows the saved one from the first paint (./prepaint.tsx); an
 * inactive panel is hidden by style.css. A child of the group marked `aside` (a `<VariantSwitch
 * aside>`, which a site's remark plugin can add) is drawn at the right end of the strip, after the
 * file name when there is one.
 */
export function CodeTabs({ children, className, ...props }) {
    const all = elements(children);
    const asides = all.filter((part) => part.props.value === undefined && part.props.aside !== undefined);
    const parts = all.filter((part) => !asides.includes(part)).map((part) => (part.props.value !== undefined ? cloneElement(part, { forceMount: true }) : part));
    const tabs = parts.filter((part) => part.props.value !== undefined);
    const blocks = tabs.map((tab) => elements(tab.props.children));
    const titles = new Set(blocks.map((inner) => (inner.length === 1 ? inner[0].props.title : undefined)));
    const [title] = titles;
    const classes = ['dk-code-tabs', className].filter(Boolean).join(' ');
    const end = asides.map((aside, i) => cloneElement(aside, { key: aside.key ?? `aside-${i}` }));
    if (titles.size !== 1 || typeof title !== 'string' || title === '') {
        return (_jsx(PrepaintCodeBlockTabs, { ...props, className: classes, children: end.length ? parts.map((part, i) => (part.props.value === undefined ? _jsxs(CodeBlockTabsList, { children: [part.props.children, end] }, part.key ?? i) : part)) : parts }));
    }
    return (_jsx(PrepaintCodeBlockTabs, { ...props, className: classes, "data-file": title, children: parts.map((part, i) => {
            if (part.props.value === undefined) {
                // The strip: the triggers, then the file name, then any aside.
                return (_jsxs(CodeBlockTabsList, { children: [part.props.children, _jsx("span", { className: "dk-code-tabs-file", "aria-label": `File: ${title}`, children: title }), end] }, part.key ?? i));
            }
            return cloneElement(part, { key: part.key ?? i }, elements(part.props.children).map((block, j) => cloneElement(block, { key: block.key ?? j, title: undefined })));
        }) }));
}
