import type { OgOptions } from './og';
/** A docs site. */
export type Site = {
    /** The product's name: the manifest's, `og:site_name`, `application-name` and the structured data's. */
    name: string;
    /** The docs' address, with the path they are served under and no trailing slash: `https://pullfrog.com/docs`. */
    url: string;
    /** The repository's URL. */
    repo: string;
    /** The first page's `<title>`: the name and what it does, under 60 characters so that a search result shows it whole. */
    title: string;
    /** Every other page's `<title>`, made from its own; `<title> — <name>` when the site gives none. */
    pageTitle?: (title: string) => string;
    /** A page's address, for a site that routes its pages itself (Reylo's `migrate-cli` at `/docs/migrate/cli`); `<url>/<slug>`, and `url` for the first page, when the site gives none. */
    pageUrl?: (slug: string) => string;
    /** The site's pages in reading order, by slug (`''` for the first): `/llms.txt`, the sitemap and the prerendered paths follow it. Every page the site has, the first page first, when it gives none. */
    pages?: readonly string[];
    /** One line on what the product does, for the web app manifest. */
    description?: string;
    /** The person behind the product: the `author` and `creator` meta tags and the structured data's author. */
    author?: {
        name: string;
        url: string;
    };
    /** X accounts as `@name`: the author's (`twitter:creator`) and the product's (`twitter:site`). */
    x?: {
        creator?: string;
        site?: string;
    };
    /** Top-bar links shown on the right of the desktop bar (`DocsShell` with `pages`). */
    nav?: readonly {
        label: string;
        href: string;
    }[];
    /** Base URL for per-page "Edit page ↗" links in the footer (e.g. `https://github.com/org/repo/blob/main/site/content/docs`). */
    editBase?: string;
    /** Whether the minimal footer includes the Variadic project mark and link. */
    variadic?: boolean;
    /** The line at the foot of the page's column: the licence and the copyright. */
    footer?: string;
    /** The web app manifest's background and theme colour. */
    color?: string;
    /** The site's own link preview's alternative text. With an alternative text, the meta tags give the image's type and size too (a PNG, 1200 by 630). */
    ogAlt?: string;
    /** The logo, fonts and colours of the card Darjeeling draws for each page (HANDBOOK, "Link previews"). */
    og?: OgOptions;
    /**
     * Whether a heading's copied link carries `?section=<id>` beside its `#<id>`, which a server never
     * sees: as `og.sections` needs for a section's own link preview, and so the default with it. A site
     * that answers `?section=` itself (Nub's) turns it on.
     */
    sectionLinks?: boolean;
    /** The project as source code, for the first page's structured data (schema.org's SoftwareSourceCode); none for a product that is not a library. */
    software?: {
        language: string | readonly string[];
        platform: string;
        license: string;
    };
};
/** A site's config, checked: `export default defineSite({ … })` in `docs.config.ts`. */
export declare function defineSite(site: Site): Site;
/** A page's `<title>`: the site's own for the first page. */
export declare function titleOf(site: Site, slug: string, title: string): string;
/** A page's address: the site's `pageUrl`, or else `<url>/<slug>` and the site's own for the first page. */
export declare function urlOf(site: Site, slug: string): string;
/**
 * A page's meta tags: its title and description, the page's own address as its canonical link and
 * the address of its Markdown, the link preview for Open Graph and X, and whether a search engine
 * may index it. A page `index: false` keeps out of search results (Motherload's showcase). With no
 * image, X shows the page as a small card. The image's alternative text is the site's `ogAlt` unless
 * the page gives its own (`ogAltOf`, for a card Darjeeling drew).
 */
export declare function siteMeta(site: Site, { title, description, url, markdown, image, imageAlt, type, index }: {
    title: string;
    description: string;
    url: string;
    markdown: string;
    image?: string;
    imageAlt?: string;
    type?: 'website' | 'article';
    index?: boolean;
}): ({
    property: string;
    content: string;
} | {
    title: string;
    name?: undefined;
    content?: undefined;
    tagName?: undefined;
    rel?: undefined;
    href?: undefined;
    type?: undefined;
} | {
    name: string;
    content: string;
    title?: undefined;
    tagName?: undefined;
    rel?: undefined;
    href?: undefined;
    type?: undefined;
} | {
    tagName: string;
    rel: string;
    href: string;
    title?: undefined;
    name?: undefined;
    content?: undefined;
    type?: undefined;
} | {
    tagName: string;
    rel: string;
    type: string;
    href: string;
    title?: undefined;
    name?: undefined;
    content?: undefined;
})[];
/**
 * The site and the project as schema.org data, for the first page: the WebSite gives search results
 * the site's name, and the SoftwareSourceCode says what the page is about and where its code lives.
 * `<` is escaped so that no string in the data can close the script element.
 */
export declare function structuredData(site: Site, description: string): string | undefined;
