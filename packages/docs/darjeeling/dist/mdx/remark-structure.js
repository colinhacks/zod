// A page's text for search (adapted; see THIRD_PARTY_LICENSES): each heading by its id, and each paragraph, quote, table cell and empty JSX
// element under the heading before it, as Markdown, exported as `structuredData`.
import { mdxToMarkdown } from 'mdast-util-mdx';
import { toMarkdown } from 'mdast-util-to-markdown';
import { visit } from 'unist-util-visit';
import { mdxValueExport } from "./remark-heading.js";
const TYPES = ['heading', 'paragraph', 'blockquote', 'tableCell', 'mdxJsxFlowElement'];
/** Which JSX elements show in the text: `File`, `TypeTable`, `Callout` and `Card` whole, any other by its children only. */
function visibility(node) {
    if (node.type !== 'mdxJsxFlowElement' && node.type !== 'mdxJsxTextElement')
        return true;
    return ['File', 'TypeTable', 'Callout', 'Card'].includes(node.name) ? true : 'children-only';
}
/** A node as Markdown, with the processor's own Markdown extensions (GFM's, MDX's). */
function stringifier(root, ctx) {
    const own = {
        link: (node, _, state, info) => state.containerPhrasing(node, info),
        heading: (node, _, state, info) => state.containerPhrasing(node, info),
        image: () => '',
    };
    const wrap = (handler) => function (node, parent, state, info) {
        let shown = visibility(node);
        if (node.data?.structuredData)
            ctx.addContent(...node.data.structuredData.contents);
        const extra = node.data?._stringify;
        if (extra) {
            if (extra === 'children-only')
                shown = 'children-only';
            else if ('text' in extra)
                return extra.text;
            else
                node = extra.node;
        }
        if (shown === 'children-only') {
            if (!('children' in node))
                return '';
            switch (node.type) {
                case 'mdxJsxTextElement':
                case 'paragraph':
                    return state.containerPhrasing(node, info);
                case 'mdxJsxFlowElement':
                    return state.containerFlow(node, info);
                default:
                    return state.containerFlow({ type: 'root', children: node.children }, info);
            }
        }
        if (node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') {
            const attributes = [];
            for (const attr of node.attributes) {
                if (attr.type === 'mdxJsxExpressionAttribute')
                    continue;
                const value = typeof attr.value === 'string' ? attr.value : attr.value?.value;
                if (value)
                    attributes.push({ type: 'mdxJsxAttribute', name: attr.name, value });
            }
            return handler({ ...node, attributes }, parent, state, info);
        }
        return handler(node, parent, state, info);
    };
    const custom = {
        handlers: {
            _custom(node, _, state, info) {
                const handlers = state.handlers;
                for (const k in handlers)
                    handlers[k] = wrap(handlers[k]);
                return state.handle(node.root, undefined, state, info);
            },
        },
    };
    return toMarkdown({ type: '_custom', root }, {
        ...this?.data('settings'),
        extensions: [mdxToMarkdown(), ...(this?.data('toMarkdownExtensions') ?? []), custom, { handlers: own }],
    });
}
/** Collects the page's text as `structuredData`, on the file and as an export. */
export function remarkStructure() {
    return (tree, file) => {
        const data = { contents: [], headings: [] };
        let lastHeading;
        const openapi = file.data.frontmatter?._openapi?.structuredData;
        if (openapi) {
            data.headings.push(...openapi.headings);
            data.contents.push(...openapi.contents);
        }
        const ctx = {
            addContent(...content) {
                for (const item of content)
                    data.contents.push({ ...item, heading: item.heading ?? lastHeading });
            },
        };
        visit(tree, (element) => {
            if (!TYPES.includes(element.type))
                return;
            if (element.type === 'mdxJsxFlowElement' && element.children && element.children.length > 0)
                return;
            if (element.type === 'heading') {
                element.data ||= {};
                element.data.hProperties ||= {};
                const id = element.data.hProperties.id;
                if (typeof id !== 'string') {
                    console.warn('[remark-structure] hProperties.id is missing in heading node, it is required to generate heading data. You can add remark-heading prior to remark-structure to generate heading IDs.');
                    return 'skip';
                }
                const content = stringifier.call(this, element, ctx).trim();
                if (content.length > 0)
                    data.headings.push({ id, content });
                lastHeading = id;
                return 'skip';
            }
            const content = stringifier.call(this, element, ctx).trim();
            if (content.length > 0)
                data.contents.push({ heading: lastHeading, content });
            return 'skip';
        });
        file.data.structuredData = data;
        tree.children.unshift(mdxValueExport('structuredData', data));
    };
}
