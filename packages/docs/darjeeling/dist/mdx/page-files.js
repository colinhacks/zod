// A docs site's pages as files, read from its folder: what a page is made of, for the routes that
// serve its Markdown and for a site's build-time scripts and remark plugins, which load this in Node
// itself (so it imports nothing that only Vite resolves).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
/**
 * Whether pages marked `unpublished: true` in their frontmatter stay visible: always in dev, and
 * in a production build only when `SITE_SHOW_UNPUBLISHED=1` or `DARJEELING_SHOW_UNPUBLISHED=1`.
 */
export function showUnpublished() {
    const prod = process.env.NODE_ENV === 'production' || process.argv.includes('build');
    if (!prod)
        return true;
    return process.env.SITE_SHOW_UNPUBLISHED === '1' || process.env.DARJEELING_SHOW_UNPUBLISHED === '1';
}
/** Whether a Markdown/MDX file's YAML frontmatter carries `unpublished: true`. */
export function isUnpublishedFile(filePath) {
    try {
        const raw = readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
        if (!raw.startsWith('---\n'))
            return false;
        const end = raw.indexOf('\n---', 4);
        if (end === -1)
            return false;
        return /^\s*unpublished\s*:\s*true\s*$/m.test(raw.slice(4, end));
    }
    catch {
        return false;
    }
}
const tidy = (file) => file.split(/[\\/]/).filter((part) => part && part !== '.').join('/');
/**
 * Where a site's pages are: `content/docs`, or what its package.json names, which every process that
 * reads the pages can read (the Vite config, the build, a site's own scripts):
 *
 *   "darjeeling": { "docs": "content" }
 *   "darjeeling": { "docs": { "dir": "content", "exclude": ["blog"] } }
 */
export function docsFolder(root = process.cwd()) {
    const file = path.join(root, 'package.json');
    const own = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).darjeeling?.docs : undefined;
    if (own === undefined)
        return { dir: 'content/docs', exclude: [] };
    const { dir, exclude = [] } = (typeof own === 'string' ? { dir: own } : (own ?? {}));
    if (typeof dir !== 'string' || !tidy(dir) || !Array.isArray(exclude) || !exclude.every((name) => typeof name === 'string' && tidy(name)))
        throw new Error(`darjeeling: "darjeeling.docs" in ${file} is a folder, "content", or { "dir": "content", "exclude": ["blog"] }, not ${JSON.stringify(own)}`);
    if (!existsSync(path.join(root, dir)))
        throw new Error(`darjeeling: "darjeeling.docs" in ${file} names ${dir}, which does not exist`);
    return { dir: tidy(dir), exclude: exclude.map(tidy) };
}
/** Every `.mdx` and `.md` file under `dir`, from it with forward slashes, but hidden ones and `exclude`'s files and folders. */
function filesIn(dir, exclude = []) {
    const files = [];
    const walk = (prefix) => {
        for (const entry of readdirSync(path.join(dir, prefix), { withFileTypes: true })) {
            const file = prefix + entry.name;
            if (entry.name.startsWith('.') || exclude.includes(file))
                continue;
            if (entry.isDirectory())
                walk(`${file}/`);
            else if (/\.mdx?$/.test(entry.name))
                files.push(file);
        }
    };
    if (existsSync(dir))
        walk('');
    return files;
}
/**
 * The files of a collection's folder that a build leaves out, from the folder: those marked
 * `unpublished: true`, unless they are shown (`showUnpublished`). Not only its routes: a file the
 * collection holds is a script of the public site, which its address not being linked doesn't hide.
 */
export function hiddenFiles(dir) {
    return showUnpublished() ? [] : filesIn(dir).filter((file) => isUnpublishedFile(path.join(dir, file)));
}
/**
 * Every page of the site (`docsFolder`), or of `dir`, by slug, `''` for `index.mdx`: the first page
 * first, the rest by slug. Walks nested folders (`runtime/index.mdx` -> `runtime`, `runtime/ts.mdx` ->
 * `runtime/ts`) and skips pages marked `unpublished: true` in production builds.
 */
export function pageSlugs(root = process.cwd(), dir) {
    const folder = dir === undefined ? docsFolder(root) : { dir, exclude: [] };
    const docs = path.resolve(root, folder.dir);
    const hidden = new Set(hiddenFiles(docs));
    const slugs = filesIn(docs, folder.exclude)
        .filter((file) => !hidden.has(file))
        .map((file) => file.replace(/\.mdx?$/, '').replace(/(^|\/)index$/, ''))
        .sort();
    return [...(slugs.includes('') ? [''] : []), ...slugs.filter((s) => s !== '')];
}
/** The file backing `slug` in the site's folder of pages (`docsFolder`), or in `dir`: `<slug>.mdx`, `<slug>/index.mdx`, or `.md`. */
export function pageFileFor(slug, root = process.cwd(), dir = docsFolder(root).dir) {
    const docs = path.resolve(root, dir);
    const candidates = slug
        ? [path.join(docs, `${slug}.mdx`), path.join(docs, `${slug}.md`), path.join(docs, slug, 'index.mdx'), path.join(docs, slug, 'index.md')]
        : [path.join(docs, 'index.mdx'), path.join(docs, 'index.md')];
    return candidates.find((file) => existsSync(file)) ?? candidates[0];
}
/**
 * The first page's files, in the order the page shows them: its own, `content/docs/index.mdx`, then each file
 * of `content/sections/`, one per h2 section, by name, so that an edit compiles one section.
 */
export function pageFiles(root = process.cwd()) {
    const sections = path.join(root, 'content', 'sections');
    const hidden = new Set(hiddenFiles(sections));
    const names = existsSync(sections) ? readdirSync(sections).filter((name) => name.endsWith('.mdx') && !hidden.has(name)).sort() : [];
    return [pageFileFor('', root), ...names.map((name) => path.join(sections, name))];
}
/**
 * Whether Darjeeling draws a page's link preview (`darjeeling/og`): every page without its own image,
 * `public/og/<slug>.png` (`index.png` for the first), but the first page when the site draws its own
 * card, `app/routes/opengraph-image.tsx`, which stays the first page's.
 */
export function drawsCard(slug, root = process.cwd()) {
    if (existsSync(path.join(root, 'public', 'og', `${slug || 'index'}.png`)))
        return false;
    return slug !== '' || !existsSync(path.join(root, 'app', 'routes', 'opengraph-image.tsx'));
}
/** The pages whose link preview Darjeeling draws (`drawsCard`), of `pages`: every page of the site by default. */
export function ogSlugs(pages = pageSlugs(), root = process.cwd()) {
    return pages.filter((slug) => drawsCard(slug, root));
}
/** Each page's files, the first page first: its files (`pageFiles`), then every other page's one file, by name. */
export function sitePages(root = process.cwd()) {
    return pageSlugs(root).map((slug) => (slug ? [pageFileFor(slug, root)] : pageFiles(root)));
}
