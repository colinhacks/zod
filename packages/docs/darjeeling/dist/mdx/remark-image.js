// Markdown images. One beside the page or under `public/` is imported, so the bundler copies it and
// names it by its hash; one on the web keeps its address (adapted; see
// THIRD_PARTY_LICENSES).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { visit } from 'unist-util-visit';
/** The file an image names, or undefined for one on the web. */
function imageFile(src, dir) {
    if (/^https?:\/\//.test(src))
        return;
    if (src.startsWith('file:///'))
        return fileURLToPath(src);
    return src.startsWith('/') ? path.join(process.cwd(), 'public', src) : path.join(dir, src);
}
function importPath(file, dir) {
    const relative = path.relative(dir, file).replaceAll(path.sep, '/');
    return relative.startsWith('../') ? relative : `./${relative}`;
}
export function remarkImage() {
    return (tree, { dirname }) => {
        if (!dirname)
            throw new Error('remarkImage: the page has no path, which its images are found from');
        const imports = [];
        visit(tree, 'image', (node, index, parent) => {
            if (index === undefined || !parent)
                return;
            const file = imageFile(decodeURI(node.url), dirname);
            if (!file)
                return;
            const local = { type: 'Identifier', name: `__img${imports.length}` };
            imports.push({ type: 'ImportDeclaration', source: { type: 'Literal', value: importPath(file, dirname) }, specifiers: [{ type: 'ImportDefaultSpecifier', local }] });
            const estree = { type: 'Program', sourceType: 'script', body: [{ type: 'ExpressionStatement', expression: local }] };
            parent.children[index] = {
                type: 'mdxJsxFlowElement',
                name: 'img',
                children: [],
                attributes: [
                    { type: 'mdxJsxAttribute', name: 'alt', value: node.alt ?? 'image' },
                    { type: 'mdxJsxAttribute', name: 'src', value: { type: 'mdxJsxAttributeValueExpression', value: local.name, data: { estree } } },
                    ...(node.title ? [{ type: 'mdxJsxAttribute', name: 'title', value: node.title }] : []),
                ],
            };
        });
        tree.children.unshift(...imports.map((declaration) => ({ type: 'mdxjsEsm', data: { estree: { type: 'Program', body: [declaration] } } })));
    };
}
