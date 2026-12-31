// A site's rendered headings are the source of truth: a custom route can combine several
// MDX files or leave some of their sections out. Keep one HTML file per page, not per heading.
import { createHash } from 'node:crypto';
import { ogCard } from "../og.js";
const entities = { amp: '&', lt: '<', gt: '>', quot: '"', '#x27': "'", '#39': "'" };
const text = (s) => s.replace(/<[^>]+>/g, '').replace(/&([a-z]+|#x27|#39);/g, (match, key) => entities[key] ?? match);
// Preserve the code runs before flattening the heading for the text-only social tags.
// A title override is plain text with optional backticks, never HTML.
function titleParts(label, override) {
    const parts = override === undefined ? label.split(/<code\b[^>]*>([\s\S]*?)<\/code>/g).map(text) : override.split(/`([^`]+)`/g);
    return parts.map((text, i) => ({ text, code: i % 2 === 1 })).filter((part) => part.text);
}
/** Draw each requested card once. Its URL changes when the rendered bytes change. */
export async function sectionCards(site, address, html, loaderData, write) {
    const sections = site.og?.sections;
    const cards = Object.create(null);
    if (!sections || /<meta name="robots" content="noindex/.test(html))
        return cards;
    const canonical = /<link rel="canonical" href="([^"]+)"/.exec(html)?.[1];
    if (!canonical)
        return cards;
    const page = loaderData;
    const slug = page?.slug ?? address.slice(1);
    const parents = [];
    for (const [, depth, attrs, body] of html.matchAll(/<h([234])\b([^>]*)>([\s\S]*?)<\/h\1>/g)) {
        const id = text(/\sid="([^"]+)"/.exec(attrs)?.[1] ?? '');
        const label = /<span class="dk-heading-text">([\s\S]*?)<\/span>(?:<button |$)/.exec(body)?.[1];
        if (!id || !label)
            continue;
        // Even an unshared heading belongs in its children's trail. A new sibling ends the
        // previous branch, and a skipped level contributes no label.
        parents.length = Number(depth) - 2;
        const clean = label.replace(/<span class="[^"]*-badge">[^<]*<\/span>/g, '').trim();
        const heading = text(clean).trim();
        const ancestors = parents.filter(Boolean);
        parents.push(heading);
        const key = `${address}#${id}`;
        const card = sections === true ? {} : sections[key];
        if (!card)
            continue;
        const parts = titleParts(clean, card.title);
        const title = parts.map((part) => part.text).join('').trim();
        if (!title)
            continue;
        if (cards[id])
            throw new Error(`darjeeling: duplicate heading for section card ${key}`);
        const name = card.name ?? site.name;
        const breadcrumbs = page?.title && page.title !== name ? [page.title, ...ancestors] : ancestors;
        const url = new URL(text(canonical));
        url.searchParams.set('section', id);
        const response = await ogCard({ name, slug, title, titleParts: parts, breadcrumbs, url: url.href }, site.og);
        const png = new Uint8Array(await response.arrayBuffer());
        const hash = createHash('sha256').update(png).digest('hex').slice(0, 16);
        const file = `og/sections/${hash}.png`;
        write(file, png);
        const image = `${site.url}/${file}`;
        const tags = { 'og:url': url.href, 'twitter:card': 'summary_large_image' };
        for (const kind of ['og', 'twitter']) {
            tags[`${kind}:title`] = `${title} — ${name}`;
            tags[`${kind}:image`] = image;
            tags[`${kind}:image:alt`] = `${name}: ${[...breadcrumbs, title].join(' › ')}`;
            if (card.description)
                tags[`${kind}:description`] = card.description;
        }
        cards[id] = tags;
    }
    return cards;
}
