// Code blocks side by side in tabs (adapted; see THIRD_PARTY_LICENSES): consecutive blocks with a
// `tab="…"` become one `<CodeBlockTabs>`, and `tab-group="…"` keeps the choice across every group of
// that name; an `npm` block becomes one tab per package manager.
import convert from 'npm-to-yarn';
import { visit } from 'unist-util-visit';
const attributeRegex = /(?<=^|\s)(?<name>[a-zA-Z0-9_-]+)(?:=(?:"([^"]*)"|'([^']*)'|(\d+)))?/g;
/** A code fence's attributes among `names`, and the meta string without them. */
export function parseCodeBlockAttributes(meta, names) {
    const attributes = {};
    const rest = meta.replaceAll(attributeRegex, (match, name, double, single, number) => {
        if (names && !names.includes(name))
            return match;
        attributes[name] = typeof number === 'string' ? Number(number) : (double ?? single ?? null);
        return '';
    });
    return { rest, attributes };
}
const attribute = (name, value) => ({ type: 'mdxJsxAttribute', name, value });
function codeBlockTabs({ persist = false, defaultValue, triggers, tabs }) {
    const attributes = [];
    if (defaultValue)
        attributes.push(attribute('defaultValue', defaultValue));
    if (typeof persist === 'object')
        attributes.push(attribute('groupId', persist.id), attribute('persist', null));
    const children = [
        {
            type: 'mdxJsxFlowElement',
            name: 'CodeBlockTabsList',
            attributes: [],
            children: triggers.map((trigger) => ({ type: 'mdxJsxFlowElement', attributes: [attribute('value', trigger.value)], name: 'CodeBlockTabsTrigger', children: trigger.children })),
        },
    ];
    for (const tab of tabs)
        children.push({ type: 'mdxJsxFlowElement', name: 'CodeBlockTab', attributes: [attribute('value', tab.value)], children: tab.children });
    return { type: 'mdxJsxFlowElement', name: 'CodeBlockTabs', attributes, children };
}
/** The blocks by tab name, in order; a block with no name is `Tab <n>`. */
function byTab(nodes) {
    const out = new Map();
    nodes.forEach((node, i) => {
        const name = node.data?.tab ?? `Tab ${i + 1}`;
        const list = out.get(name) ?? [];
        list.push(node);
        out.set(name, list);
    });
    return out;
}
function codeTabs(nodes, withParent) {
    const options = { triggers: [], tabs: [] };
    let first = true;
    for (const [value, list] of byTab(nodes)) {
        if (first) {
            const group = list[0].data?.tabGroup;
            options.defaultValue = value;
            if (group)
                options.persist = { id: group };
            first = false;
        }
        options.triggers.push({ value, children: [{ type: 'text', value }] });
        options.tabs.push({ value, children: list });
    }
    const node = codeBlockTabs(options);
    return withParent ? [node] : node.children;
}
/** A `<Tab value="…">` per tab name, for the `<Tabs>` they are in. */
const tabs = (nodes) => [...byTab(nodes)].map(([value, children]) => ({ type: 'mdxJsxFlowElement', name: 'Tab', attributes: [attribute('value', value)], children }));
/**
 * Consecutive code blocks with a `tab="…"` attribute become one `<CodeBlockTabs>`; inside a
 * `<CodeBlockTabs>` or `<Tabs>` the site writes itself, they become its tabs.
 */
export function remarkCodeTab() {
    return (tree) => {
        visit(tree, (node) => {
            if (!('children' in node) || node.data?._code_tab_visited)
                return 'skip';
            const inside = node.type === 'mdxJsxFlowElement' && (node.name === 'CodeBlockTabs' || node.name === 'Tabs') ? node.name : undefined;
            let start = -1;
            let end = 0;
            const close = () => {
                if (start === -1 || start === end)
                    return;
                const blocks = node.children.slice(start, end);
                const replacement = inside === 'Tabs' ? tabs(blocks) : codeTabs(blocks, !inside);
                for (const element of replacement) {
                    element.data ??= {};
                    element.data._code_tab_visited = true;
                }
                node.children.splice(start, end - start, ...replacement);
                end = start;
                start = -1;
            };
            for (; end < node.children.length; end++) {
                const child = node.children[end];
                if (child.type !== 'code' || !child.meta) {
                    close();
                    continue;
                }
                const meta = parseCodeBlockAttributes(child.meta, ['tab', 'tab-group']);
                if (typeof meta.attributes.tab !== 'string') {
                    close();
                    continue;
                }
                if (start === -1)
                    start = end;
                child.meta = meta.rest;
                child.data ??= {};
                child.data.tab = meta.attributes.tab;
                if (typeof meta.attributes['tab-group'] === 'string')
                    child.data.tabGroup = meta.attributes['tab-group'];
            }
            close();
        });
    };
}
const MANAGERS = [
    { name: 'npm', command: (cmd) => cmd },
    ...['pnpm', 'yarn', 'bun'].map((to) => ({ name: to, command: (cmd) => cmd.split('\n').map((line) => convert(line, to)).join('\n') })),
];
/** An `npm` block (or `package-install`, a package list) becomes a tab per package manager. */
export function remarkNpm() {
    return (tree) => {
        visit(tree, 'code', (node, index, parent) => {
            if (typeof index !== 'number' || !parent)
                return;
            let code;
            if (node.lang === 'package-install') {
                code = node.value;
                if (!code.startsWith('npm') && !code.startsWith('npx'))
                    code = `npm install ${code}`;
            }
            else if (node.lang === 'npm')
                code = node.value;
            else
                return;
            const options = { persist: false, tabs: [], triggers: [] };
            for (const manager of MANAGERS) {
                const command = manager.command(code);
                if (!command)
                    continue;
                options.defaultValue ??= manager.name;
                options.triggers.push({ value: manager.name, children: [{ type: 'text', value: manager.name }] });
                options.tabs.push({ value: manager.name, children: [{ type: 'code', lang: 'bash', meta: node.meta, value: command }] });
            }
            parent.children[index] = codeBlockTabs(options);
            return 'skip';
        });
    };
}
