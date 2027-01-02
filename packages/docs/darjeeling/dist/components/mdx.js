import { jsx as _jsx } from "react/jsx-runtime";
import { Accordion, Accordions } from './accordion';
import { Callout } from './callout';
import { Compare, CompareCell, CompareEntry, CompareList, CompareRow } from './compare';
import { CodeBlock, CodeBlockTab, CodeBlockTabsList, CodeBlockTabsTrigger, Pre } from './codeblock';
import { CodeCopyButton } from './code-copy';
import { CodeTabs } from './code-tabs';
import { Details } from './details';
import { Heading } from './heading';
import { InlineCode } from './inline-code';
import { LinkCard, LinkCards } from './link-cards';
import { defaultMdxComponents } from './mdx-defaults';
import { Tab, Tabs } from './tabs';
import * as Twoslash from './twoslash';
/**
 * The MDX components every page gets: the plain ones (./mdx-defaults.tsx); headings with the link
 * icon in the left margin and the copy-as-Markdown button (./heading.tsx); inline code whose words
 * are never cut at a hyphen (./inline-code.tsx); accordions whose closed items are in the HTML
 * (./accordion.tsx); tabs, every panel rendered (./tabs.tsx); the quiet `<Details>`; the callout with
 * its header bar (./callout.tsx); code-tab groups that put a shared file name at the end of the
 * strip (./code-tabs.tsx); and Twoslash's popups, opening fast. A site spreads its own components
 * over these (its variant tabs, its agent card with its title, its figures).
 *
 * No content of the page is left out of its HTML for being folded away, in a closed accordion, an
 * inactive tab or a closed `<Details>`. Radix renders only the active
 * tab's panel, so a reader of the HTML (a coding agent, a search engine) saw one of Reylo's ten
 * Setup tabs; every `<Tab>` is now rendered (`forceMount`) and an inactive one hidden by
 * `[role=tabpanel][data-state=inactive]` in style.css.
 */
export function docsMdxComponents(components) {
    return {
        ...defaultMdxComponents,
        code: InlineCode,
        h2: (props) => _jsx(Heading, { as: "h2", ...props }),
        h3: (props) => _jsx(Heading, { as: "h3", ...props }),
        h4: (props) => _jsx(Heading, { as: "h4", ...props }),
        Accordion,
        Accordions,
        Callout,
        Compare,
        CompareRow,
        CompareCell,
        CompareList,
        CompareEntry,
        Details,
        LinkCard,
        LinkCards,
        Tab: (props) => _jsx(Tab, { forceMount: true, ...props }),
        Tabs,
        CodeBlockTabs: CodeTabs,
        CodeBlockTabsList,
        CodeBlockTabsTrigger,
        CodeBlockTab,
        // The code block with its copy button (./code-copy.tsx): the page's one copy icon, with a tooltip.
        pre: ({ ref: _ref, allowCopy, ...props }) => (_jsx(CodeBlock, { ...props, Actions: ({ className }) => String(allowCopy) === 'false' ? null : (_jsx("div", { className: ['empty:hidden', className].filter(Boolean).join(' '), children: _jsx(CodeCopyButton, {}) })), children: _jsx(Pre, { children: props.children }) })),
        // The hover popups of `ts twoslash` blocks.
        ...Twoslash,
        // A popup waits 300ms by default before it opens and as long before it closes (./twoslash.tsx).
        // 60ms opens it as soon as the pointer settles on a name, and still leaves time to move into it.
        Popup: (props) => _jsx(Twoslash.Popup, { ...props, delay: 60 }),
        ...components,
    };
}
