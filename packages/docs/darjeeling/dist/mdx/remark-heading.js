// Each heading's id and the page's table of contents (adapted; see THIRD_PARTY_LICENSES): an id from
// GitHub's slugger, or the one written as `## Title [#id]`, and a `toc` export of every heading with
// an id, its title as JSX.
import Slugger from 'github-slugger';
import { toEstree } from 'hast-util-to-estree';
import { valueToEstree } from 'estree-util-value-to-estree';
import { visit } from 'unist-util-visit';
/** A node's text: its children's, joined, or its own value. */
export function flattenNode(node) {
    if ('children' in node)
        return node.children.map(flattenNode).join('');
    if ('value' in node && typeof node.value === 'string')
        return node.value;
    return '';
}
/** An MDX `export let <name> = <expression>`, as an mdast node. */
export function mdxExport(name, expression) {
    return {
        type: 'mdxjsEsm',
        value: '',
        data: {
            estree: {
                type: 'Program',
                sourceType: 'module',
                body: [
                    {
                        type: 'ExportNamedDeclaration',
                        attributes: [],
                        specifiers: [],
                        declaration: { type: 'VariableDeclaration', kind: 'let', declarations: [{ type: 'VariableDeclarator', id: { type: 'Identifier', name }, init: expression }] },
                    },
                ],
            },
        },
    };
}
/** `mdxExport` of a plain value. */
export const mdxValueExport = (name, value) => mdxExport(name, valueToEstree(value));
const customId = /\s*\[#(?<slug>[^]+?)]\s*$/;
/** Gives every heading its id, as `data.hProperties.id`. */
export function remarkHeading() {
    const slugger = new Slugger();
    return (root) => {
        slugger.reset();
        visit(root, 'heading', (heading) => {
            heading.data ||= {};
            heading.data.hProperties ||= {};
            const props = heading.data.hProperties;
            const last = heading.children.at(-1);
            if (last?.type === 'text') {
                const sep = withoutTag(last.value, '[toc-sep]');
                if (sep !== false) {
                    props['data-dk-toc-sep'] = '';
                    last.value = sep.trimEnd();
                }
                const match = customId.exec(last.value);
                if (match?.[1]) {
                    props.id = match[1];
                    last.value = last.value.slice(0, match.index);
                }
            }
            if (!props.id)
                props.id = slugger.slug(flattenNode(heading));
            return 'skip';
        });
    };
}
/** The value without `tag`, or `false` when it has none. */
function withoutTag(value, tag) {
    const at = value.indexOf(tag);
    return at === -1 ? false : value.slice(0, at).trimEnd() + value.slice(at + tag.length);
}
const HEADINGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6']);
const property = (name, value) => ({ type: 'Property', method: false, shorthand: false, computed: false, key: { type: 'Identifier', name }, value, kind: 'init' });
/**
 * Exports the page's headings as `toc`: `[!toc]` at a heading's end leaves it out, and `[toc]` keeps
 * it in the table of contents alone, out of the page.
 */
export function rehypeToc() {
    return (tree) => {
        const items = [];
        visit(tree, 'element', (element, index, parent) => {
            if (!HEADINGS.has(element.tagName) || element.children.length === 0)
                return;
            const id = element.properties.id;
            if (typeof id !== 'string')
                return 'skip';
            let tocOnly = false;
            let separator = false;
            if ('data-dk-toc-sep' in element.properties) {
                separator = true;
                delete element.properties['data-dk-toc-sep'];
            }
            const last = element.children[element.children.length - 1];
            if (last.type === 'text') {
                const noToc = withoutTag(last.value, '[!toc]');
                if (noToc !== false) {
                    last.value = noToc;
                    return 'skip';
                }
                const only = withoutTag(last.value, '[toc]');
                if (only !== false) {
                    tocOnly = true;
                    last.value = only;
                }
                const sep = withoutTag(last.value, '[toc-sep]');
                if (sep !== false) {
                    separator = true;
                    last.value = sep;
                }
            }
            items.push({ title: element, depth: Number(element.tagName[1]), url: `#${id}`, separator: separator || undefined });
            if (tocOnly && parent && typeof index === 'number')
                parent.children.splice(index, 1);
            return 'skip';
        });
        const elements = [];
        for (const item of items) {
            const root = toEstree(item.title, { elementAttributeNameCase: 'react', stylePropertyNameCase: 'dom' }).body[0];
            if (root.type !== 'ExpressionStatement' || root.expression.type !== 'JSXElement')
                continue;
            const object = {
                type: 'ObjectExpression',
                properties: [
                    property('depth', { type: 'Literal', value: item.depth }),
                    property('url', { type: 'Literal', value: item.url }),
                    property('title', {
                        type: 'JSXFragment',
                        openingFragment: { type: 'JSXOpeningFragment' },
                        closingFragment: { type: 'JSXClosingFragment' },
                        children: root.expression.children,
                    }),
                ],
            };
            if (item.separator)
                object.properties.push(property('separator', { type: 'Literal', value: true }));
            elements.push(object);
        }
        tree.children.push(mdxExport('toc', { type: 'ArrayExpression', elements }));
    };
}
