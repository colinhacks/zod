/** A site's config, checked: `export default defineSite({ … })` in `docs.config.ts`. */
export function defineSite(site) {
    return site;
}
/** A page's `<title>`: the site's own for the first page. */
export function titleOf(site, slug, title) {
    if (!slug)
        return site.title;
    return site.pageTitle ? site.pageTitle(title) : `${title} — ${site.name}`;
}
/** A page's address: the site's `pageUrl`, or else `<url>/<slug>` and the site's own for the first page. */
export function urlOf(site, slug) {
    if (site.pageUrl)
        return site.pageUrl(slug);
    return slug ? `${site.url}/${slug}` : site.url;
}
/**
 * A page's meta tags: its title and description, the page's own address as its canonical link and
 * the address of its Markdown, the link preview for Open Graph and X, and whether a search engine
 * may index it. A page `index: false` keeps out of search results (Motherload's showcase). With no
 * image, X shows the page as a small card. The image's alternative text is the site's `ogAlt` unless
 * the page gives its own (`ogAltOf`, for a card Darjeeling drew).
 */
export function siteMeta(site, { title, description, url, markdown, image, imageAlt = site.ogAlt, type = 'website', index = true }) {
    const size = image && imageAlt
        ? [
            { property: 'og:image:type', content: 'image/png' },
            { property: 'og:image:width', content: '1200' },
            { property: 'og:image:height', content: '630' },
            { property: 'og:image:alt', content: imageAlt },
        ]
        : [];
    return [
        { title },
        { name: 'description', content: description },
        { name: 'application-name', content: site.name },
        ...(site.author ? [{ name: 'author', content: site.author.name }, { name: 'creator', content: site.author.name }] : []),
        ...(index ? [{ name: 'robots', content: 'index, follow' }, { name: 'googlebot', content: 'index, follow, max-image-preview:large, max-snippet:-1' }] : [{ name: 'robots', content: 'noindex, nofollow' }]),
        { tagName: 'link', rel: 'canonical', href: url },
        { tagName: 'link', rel: 'alternate', type: 'text/markdown', href: markdown },
        { property: 'og:title', content: title },
        { property: 'og:description', content: description },
        { property: 'og:url', content: url },
        { property: 'og:site_name', content: site.name },
        { property: 'og:locale', content: 'en_US' },
        ...(image ? [{ property: 'og:image', content: image }, ...size] : []),
        { property: 'og:type', content: type },
        { name: 'twitter:card', content: image ? 'summary_large_image' : 'summary' },
        ...(site.x?.site ? [{ name: 'twitter:site', content: site.x.site }] : []),
        ...(site.x?.creator ? [{ name: 'twitter:creator', content: site.x.creator }] : []),
        { name: 'twitter:title', content: title },
        { name: 'twitter:description', content: description },
        ...(image ? [{ name: 'twitter:image', content: image }] : []),
        ...(image && imageAlt
            ? [
                { name: 'twitter:image:alt', content: imageAlt },
                { name: 'twitter:image:type', content: 'image/png' },
                { name: 'twitter:image:width', content: '1200' },
                { name: 'twitter:image:height', content: '630' },
            ]
            : []),
    ];
}
/**
 * The site and the project as schema.org data, for the first page: the WebSite gives search results
 * the site's name, and the SoftwareSourceCode says what the page is about and where its code lives.
 * `<` is escaped so that no string in the data can close the script element.
 */
export function structuredData(site, description) {
    if (!site.software)
        return undefined;
    const { url, name } = site;
    const data = {
        '@context': 'https://schema.org',
        '@graph': [
            { '@type': 'WebSite', '@id': `${url}/#website`, url: `${url}/`, name, description, inLanguage: 'en' },
            {
                '@type': 'SoftwareSourceCode',
                '@id': `${url}/#software`,
                name,
                description,
                url: `${url}/`,
                codeRepository: site.repo,
                programmingLanguage: site.software.language,
                runtimePlatform: site.software.platform,
                license: site.software.license,
                ...(site.author ? { author: { '@type': 'Person', name: site.author.name, url: site.author.url } } : {}),
                isPartOf: { '@id': `${url}/#website` },
            },
        ],
    };
    return JSON.stringify(data).replace(/</g, '\\u003c');
}
