// A site's page tree (adapted; see THIRD_PARTY_LICENSES), which a site's own route may hand the
// shell: the pages of `content/docs` under one root, whose names are the pages' titles. ./source.ts builds it.
/** A path as the tree's URLs write it: a leading slash, and no trailing one. */
function normalizeUrl(url) {
    if (url.startsWith('http://') || url.startsWith('https://'))
        return url;
    if (!url.startsWith('/'))
        url = `/${url}`;
    return url.length > 1 && url.endsWith('/') ? url.slice(0, -1) : url;
}
function findIn(nodes, url) {
    for (const node of nodes) {
        if (node.type === 'page' && node.url === url)
            return node;
        if (node.type !== 'folder')
            continue;
        const found = node.index?.url === url ? node.index : findIn(node.children, url);
        if (found)
            return found;
    }
}
/** The tree's page at `pathname`, or among the fallback's pages. */
export function findPage(tree, pathname) {
    const url = normalizeUrl(pathname);
    return findIn(tree.children, url) ?? (tree.fallback ? findIn(tree.fallback.children, url) : undefined);
}
