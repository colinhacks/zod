import type { CollectionEntry, Frontmatter } from './collections';
import type { PageData } from './page';
import { type Source } from './source.ts';
export { createSource, type Page, type Source } from './source.ts';
/** The site's pages (`content/docs`): each page by its slugs, and the page tree. A page's `data` is its entry of the `docs` collection: its frontmatter, `toc`, `structuredData` and `getText`. */
export declare const source: Source<CollectionEntry<Frontmatter>>;
/** The site's pages in reading order, by slug (`''` for the first): the config's `pages`, or every page of `content/docs`. */
export declare function sitePageSlugs(): string[];
/**
 * A page as Markdown, for an agent (`pageMarkdown`): its files' sources, each first rewritten by
 * `transform` where the site writes into the Markdown what its own components show (Reylo's inferred
 * types and errors).
 */
export declare function markdownOf(slug: string, transform?: (source: string) => string): Promise<string>;
/** The address of a page's Markdown: its own `.md` on a site of several pages, `/llms.txt` on a site of one. */
export declare function markdownHref(slug: string): string;
/**
 * The hash a drawn card's address carries (`?<hash>`): of what the card is drawn from, the page's
 * title (`parts`), the drawing (`./og.tsx`) and the site's config, so that a preview cached under
 * the old card is fetched again once the card changes. For a site's own route that draws a card too.
 */
export declare function ogCardHash(...parts: string[]): Promise<string>;
/**
 * A page's link preview: its own image, `public/og/<slug>.png`; else the card Darjeeling draws for it
 * (`drawsCard`), at `/og/<slug>.png?<ogCardHash>`; else the image the site's
 * `app/routes/opengraph-image.tsx` draws, whose address carries a hash of that route. None when the
 * site has no image for the page.
 */
export declare function ogImage(slug?: string): Promise<string | undefined>;
/** The alternative text of a page's link preview: for a card Darjeeling draws, the site's name and the page's title; else the site's `ogAlt`. */
export declare function ogAltOf(slug?: string): string | undefined;
/**
 * Fetch the repository's GitHub star count at build/prerender time (cached for 15 minutes in the
 * process, with a Shields.io fallback if unauthenticated GitHub API rate-limits). Never runs in the
 * browser, preserving Darjeeling's zero-offsite-request guarantee.
 */
export declare function fetchGitHubStars(repoUrl?: string): Promise<string | null>;
/**
 * A page's loader, for the site's `app/routes/page.tsx`: run at build time only, when the page is
 * rendered to a file, it gives the page as its meta tags and its shell need it, without its content,
 * which `<DocsPage>` loads itself (`loadPage`).
 */
export declare function pageLoader({ params }: {
    params: {
        slug?: string;
        '*'?: string;
    };
}): Promise<PageData>;
