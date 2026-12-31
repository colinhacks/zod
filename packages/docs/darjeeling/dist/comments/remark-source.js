// Dev-only remark plugin that stamps `data-dk-source="<relPath>:<startLine>-<endLine>"` on
// block mdast nodes so inline browser selections resolve back to exact `.mdx` lines.
// Wired in `../mdx/compile.ts` only when `development === true`; never runs in production builds.
import path from 'node:path';
import { visit } from 'unist-util-visit';
const BLOCK_TYPES = new Set(['paragraph', 'heading', 'listItem', 'blockquote', 'code', 'tableRow']);
/** Stamps `data-dk-source` on block mdast nodes using the file's path relative to `root`. */
export function remarkSource(root) {
    return (tree, file) => {
        if (!file.path)
            return;
        const base = root || file.cwd || process.cwd();
        const rel = path.relative(base, file.path).split(path.sep).join('/');
        if (!rel || rel.startsWith('..'))
            return;
        visit(tree, (node) => {
            if (!node.type || !BLOCK_TYPES.has(node.type))
                return;
            const start = node.position?.start?.line;
            const end = node.position?.end?.line;
            if (typeof start !== 'number' || typeof end !== 'number' || start < 1 || end < start)
                return;
            node.data ??= {};
            node.data.hProperties = {
                ...node.data.hProperties,
                'data-dk-source': `${rel}:${start}-${end}`,
            };
        });
    };
}
