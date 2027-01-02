// What `collections/server` and `collections/browser` (./vite.ts) make of each collection's files, as
// Vite's `import.meta.glob` gives them, by their path from the site's root (`/content/docs/index.mdx`).
/** The files by their path in the collection's folder, `./index.mdx`. */
function byPath(dir, files) {
    const prefix = `/${dir}/`;
    const out = {};
    for (const [file, value] of Object.entries(files))
        out[`./${file.startsWith(prefix) ? file.slice(prefix.length) : file}`] = value;
    return out;
}
/** A collection's entries, at build time: each file's frontmatter, compiled content and where it is. */
export async function serverCollection(dir, files) {
    return Object.entries(byPath(dir, files)).map(([key, module]) => {
        const path = key.slice(2);
        const fullPath = `${dir}/${path}`;
        const exports = module;
        return {
            body: module.default,
            toc: module.toc,
            structuredData: module.structuredData,
            _exports: exports,
            lastModified: exports.lastModified,
            extractedReferences: exports.extractedReferences,
            ...module.frontmatter,
            info: { path, fullPath },
            async getText() {
                const { readFile } = await import('node:fs/promises');
                return readFile(fullPath, 'utf-8');
            },
        };
    });
}
/** `docs`: its pages as `docs.docs`. */
export const serverDocs = async (dir, files) => ({ docs: await serverCollection(dir, files) });
/** A collection in the browser: each file's module, loaded when it is first asked for. */
export const browserCollection = (dir, files) => ({ raw: byPath(dir, files) });
