// A host routes a page request with ?section= to sectionPage after Markdown negotiation.
// Only the build's own page paths and headings ever supply a file name or a tag's content.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
const escapes = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Keep the canonical link and the document title. The router hydrates with the same preview the host sent. */
export function sectionHtml(html, id, tags) {
    const head = html.indexOf('</head>');
    const seen = new Set();
    const meta = (key) => {
        seen.add(key);
        const value = tags[key].replace(/[&<>"']/g, (ch) => escapes[ch]);
        return `<meta ${key.startsWith('og:') ? 'property' : 'name'}="${key}" content="${value}"/>`;
    };
    const rewritten = html.slice(0, head).replace(/<meta (?:property|name)="([^"]+)" content="[^"]*"\/?>/g, (tag, key) => Object.hasOwn(tags, key) ? meta(key) : tag);
    const missing = Object.keys(tags).filter((key) => !seen.has(key)).map(meta).join('');
    const state = JSON.stringify({ id, tags }).replace(/</g, '\\u003c');
    return rewritten + missing + html.slice(head).replace(/<script id="darjeeling-data" type="application\/json">\{/, (start) => `${start}"section":${state},`);
}
/** Serve a built page, with its section's card when the address names one. A rewrite can supply the original pathname. */
export async function sectionPage(request, { buildDirectory = 'build', pathname } = {}) {
    if (request.method !== 'GET' && request.method !== 'HEAD')
        return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
    const url = new URL(request.url);
    const page = (pathname ?? url.pathname).replace(/\/$/, '') || '/';
    const index = JSON.parse(await readFile(path.join(buildDirectory, 'sections.json'), 'utf8'));
    if (!Object.hasOwn(index, page))
        return new Response('Not found', { status: 404 });
    const cards = index[page];
    const id = url.searchParams.get('section');
    let html = null;
    if (request.method === 'GET') {
        html = await readFile(path.join(buildDirectory, 'client', page, 'index.html'), 'utf8');
        if (id && Object.hasOwn(cards, id))
            html = sectionHtml(html, id, cards[id]);
    }
    return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', Vary: 'Accept' } });
}
