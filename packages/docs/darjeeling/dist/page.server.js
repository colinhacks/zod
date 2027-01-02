// A docs site's build-time half: the page source, each page's loader, and its files and Markdown. Run
// only while the site is built or served by the dev server, never in the browser: a route imports it
// from its loader alone, which Darjeeling's renderer takes out of the browser's copy of the route
// (./router/plugin.ts, `removeServerExports`).
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { docs } from 'collections/server';
import site from '@/docs.config';
import { drawsCard, pageFileFor, pageFiles, pageSlugs } from "./mdx/page-files.js";
import { pageMarkdown } from "./mdx/remark-sections.js";
import { createSource } from "./source.js";
export { createSource } from "./source.js";
/** The site's pages (`content/docs`): each page by its slugs, and the page tree. A page's `data` is its entry of the `docs` collection: its frontmatter, `toc`, `structuredData` and `getText`. */
export const source = createSource(docs.docs);
/** The site's pages in reading order, by slug (`''` for the first): the config's `pages`, or every page of `content/docs`. */
export function sitePageSlugs() {
    return [...(site.pages ?? pageSlugs())];
}
/**
 * A page as Markdown, for an agent (`pageMarkdown`): its files' sources, each first rewritten by
 * `transform` where the site writes into the Markdown what its own components show (Reylo's inferred
 * types and errors).
 */
export async function markdownOf(slug, transform = (source) => source) {
    const files = slug ? [pageFileFor(slug)] : pageFiles();
    const sources = await Promise.all(files.map(async (file) => transform(await readFile(file, 'utf8'))));
    return pageMarkdown(sources, { site: site.url, page: slug ? `/${slug}` : '/' });
}
/** The address of a page's Markdown: its own `.md` on a site of several pages, `/llms.txt` on a site of one. */
export function markdownHref(slug) {
    return pageSlugs().length > 1 ? `${site.url}/${slug || 'index'}.md` : `${site.url}/llms.txt`;
}
const hashOf = (...parts) => {
    const hash = createHash('sha256');
    for (const part of parts)
        hash.update(part);
    return hash.digest('hex').slice(0, 16);
};
/**
 * The hash a drawn card's address carries (`?<hash>`): of what the card is drawn from, the page's
 * title (`parts`), the drawing (`./og.tsx`) and the site's config, so that a preview cached under
 * the old card is fetched again once the card changes. For a site's own route that draws a card too.
 */
export async function ogCardHash(...parts) {
    const drawing = await readFile(__DARJEELING_OG__);
    const config = await Promise.all(['docs.config.ts', 'docs.config.tsx'].filter((file) => existsSync(file)).map((file) => readFile(file)));
    return hashOf(...parts.flatMap((part) => [part, '\0']), drawing, ...config);
}
/**
 * A page's link preview: its own image, `public/og/<slug>.png`; else the card Darjeeling draws for it
 * (`drawsCard`), at `/og/<slug>.png?<ogCardHash>`; else the image the site's
 * `app/routes/opengraph-image.tsx` draws, whose address carries a hash of that route. None when the
 * site has no image for the page.
 */
export async function ogImage(slug = '') {
    const name = slug || 'index';
    if (existsSync(`public/og/${name}.png`))
        return `${site.url}/og/${name}.png`;
    if (drawsCard(slug)) {
        const page = source.getPage(slug ? slug.split('/') : []);
        return page ? `${site.url}/og/${name}.png?${await ogCardHash(page.data.title ?? '')}` : undefined;
    }
    if (existsSync('public/og/index.png'))
        return `${site.url}/og/index.png`;
    if (!existsSync('app/routes/opengraph-image.tsx'))
        return undefined;
    return `${site.url}/opengraph-image.png?${hashOf(await readFile('app/routes/opengraph-image.tsx'))}`;
}
/** The alternative text of a page's link preview: for a card Darjeeling draws, the site's name and the page's title; else the site's `ogAlt`. */
export function ogAltOf(slug = '') {
    const page = source.getPage(slug ? slug.split('/') : []);
    if (!page || !drawsCard(slug))
        return site.ogAlt;
    return `${site.name}: ${page.data.title ?? ''}`;
}
let cachedStars = null;
function formatStarCount(count) {
    return count >= 1000 ? `${(count / 1000).toFixed(1).replace(/\.0$/, '')}k` : String(count);
}
/**
 * Fetch the repository's GitHub star count at build/prerender time (cached for 15 minutes in the
 * process, with a Shields.io fallback if unauthenticated GitHub API rate-limits). Never runs in the
 * browser, preserving Darjeeling's zero-offsite-request guarantee.
 */
export async function fetchGitHubStars(repoUrl = site.repo) {
    const slug = repoUrl.replace(/^https?:\/\/github\.com\//, '').replace(/\/$/, '');
    if (!slug || !slug.includes('/'))
        return null;
    if (cachedStars && cachedStars.repo === slug && Date.now() - cachedStars.at < 15 * 60 * 1000) {
        return cachedStars.value;
    }
    let value = null;
    try {
        const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'darjeeling-docs' };
        if (process.env.GITHUB_TOKEN)
            headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
        const res = await fetch(`https://api.github.com/repos/${slug}`, { headers, signal: AbortSignal.timeout(4000) });
        if (res.ok) {
            const json = (await res.json());
            if (typeof json.stargazers_count === 'number')
                value = formatStarCount(json.stargazers_count);
        }
        if (!value) {
            const shields = await fetch(`https://img.shields.io/github/stars/${slug}.json`, { signal: AbortSignal.timeout(4000) });
            if (shields.ok) {
                const json = (await shields.json());
                // Shields answers 200 with a phrase in `value` when it has no count.
                if (typeof json.value === 'string' && /^[\d.]+[kM]?$/.test(json.value))
                    value = json.value;
            }
        }
    }
    catch {
        value = null;
    }
    cachedStars = { repo: slug, value, at: Date.now() };
    return value;
}
/**
 * A page's loader, for the site's `app/routes/page.tsx`: run at build time only, when the page is
 * rendered to a file, it gives the page as its meta tags and its shell need it, without its content,
 * which `<DocsPage>` loads itself (`loadPage`).
 */
export async function pageLoader({ params }) {
    const slug = (params.slug ?? params['*'] ?? '').replace(/^\/+|\/+$/g, '');
    const page = source.getPage(slug ? slug.split('/') : []);
    if (!page)
        throw new Response('Not found', { status: 404 });
    return {
        slug,
        path: page.path,
        title: page.data.title ?? '',
        description: page.data.description ?? '',
        tree: source.getPageTree(),
        image: await ogImage(slug),
        imageAlt: ogAltOf(slug),
        markdown: markdownHref(slug),
    };
}
