import type { ReactNode } from 'react';
/** A font the card draws with: a TTF, OTF or WOFF file (Satori reads no WOFF2), by its path from the site's root. */
export type OgFont = {
    name: string;
    file: string;
    weight?: 400 | 500 | 600 | 700;
};
/** How a site's cards look: `og` in its `docs.config.ts`. Every field is optional. */
export type OgOptions = {
    /** Draw cards for all docs headings, or just these page paths (relative to Vite's base) and ids. A title defaults to the heading; backticks mark inline code in an override. */
    sections?: true | Record<string, {
        title?: string;
        name?: string;
        description?: string;
    }>;
    /** The logo at the top left, drawn 44px tall, which may differ by page. The site's name in the title's font when none. */
    logo?: (page: OgPage) => ReactNode;
    /** The mark drawn large on the right, as one SVG path in its view box; none when the site gives none. */
    mark?: {
        viewBox: string;
        d: string;
    };
    /** The fonts. With none, the card draws in @vercel/og's own Geist. */
    fonts?: OgFont[];
    /** The title's font, by name. */
    titleFont?: string;
    /** The title's weight: 600 when none. */
    titleWeight?: 400 | 500 | 600 | 700;
    colors?: {
        background?: string;
        title?: string;
        mark?: string;
        accent?: string;
    };
};
export type OgTitlePart = {
    text: string;
    code: boolean;
};
/** What a card shows. */
export type OgPage = {
    /** The page's slug, for `logo`: `''` for the first page. */
    slug: string;
    title: string;
    /** The rendered heading's inline code, kept separate from the plain title in social metadata. */
    titleParts?: readonly OgTitlePart[];
    /** The page and parent headings above a section, in reading order. */
    breadcrumbs?: readonly string[];
    /** The page's address. */
    url: string;
    /** The site's name, the logo when the site draws none. */
    name: string;
};
export declare const ogSize: {
    width: number;
    height: number;
};
/** A page's card as a PNG response, for a route's loader. */
export declare function ogCard(page: OgPage, options?: OgOptions): Promise<Response>;
