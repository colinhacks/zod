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
/**
 * Every page of `content/docs` (or `dir`) by slug, `''` for `index.mdx`: the first page first, the
 * rest by slug. Walks nested folders (`runtime/index.mdx` -> `runtime`, `runtime/ts.mdx` ->
 * `runtime/ts`) and skips pages marked `unpublished: true` in production builds.
 */
export function pageSlugs(root = process.cwd(), dir = path.join('content', 'docs')) {
    const docs = path.resolve(root, dir);
    if (!existsSync(docs))
        return [];
    const includeUnpublished = showUnpublished();
    const slugs = [];
    const walk = (current, prefix) => {
        for (const entry of readdirSync(current, { withFileTypes: true })) {
            if (entry.name.startsWith('.'))
                continue;
            const full = path.join(current, entry.name);
            if (entry.isDirectory()) {
                walk(full, prefix ? `${prefix}/${entry.name}` : entry.name);
            }
            else if (entry.name.endsWith('.mdx') || entry.name.endsWith('.md')) {
                if (!includeUnpublished && isUnpublishedFile(full))
                    continue;
                const base = entry.name.replace(/\.mdx?$/, '');
                const slug = base === 'index' ? prefix : prefix ? `${prefix}/${base}` : base;
                slugs.push(slug);
            }
        }
    };
    walk(docs, '');
    slugs.sort();
    return [...(slugs.includes('') ? [''] : []), ...slugs.filter((s) => s !== '')];
}
/** The file backing `slug` under `dir` (`content/docs` by default): `<slug>.mdx`, `<slug>/index.mdx`, or `.md`. */
export function pageFileFor(slug, root = process.cwd(), dir = path.join('content', 'docs')) {
    const docs = path.resolve(root, dir);
    const candidates = slug
        ? [path.join(docs, `${slug}.mdx`), path.join(docs, `${slug}.md`), path.join(docs, slug, 'index.mdx'), path.join(docs, slug, 'index.md')]
        : [path.join(docs, 'index.mdx'), path.join(docs, 'index.md')];
    return candidates.find((file) => existsSync(file)) ?? candidates[0];
}
/**
 * The first page's files, in the order the page shows them: `content/docs/index.mdx`, then each file
 * of `content/sections/`, one per h2 section, by name, so that an edit compiles one section.
 */
export function pageFiles(root = process.cwd()) {
    const sections = path.join(root, 'content', 'sections');
    const names = existsSync(sections) ? readdirSync(sections).filter((name) => name.endsWith('.mdx')).sort() : [];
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
/** The pages whose link preview Darjeeling draws (`drawsCard`), of `pages`: every page of `content/docs` by default. */
export function ogSlugs(pages = pageSlugs(), root = process.cwd()) {
    return pages.filter((slug) => drawsCard(slug, root));
}
/** Each page's files, the first page first: its files (`pageFiles`), then every other page's one file, by name. */
export function sitePages(root = process.cwd()) {
    return pageSlugs(root).map((slug) => (slug ? [pageFileFor(slug, root)] : pageFiles(root)));
}
