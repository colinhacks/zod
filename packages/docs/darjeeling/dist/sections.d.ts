export type SectionTags = Record<string, string>;
export type SectionIndex = Record<string, Record<string, SectionTags>>;
/** Keep the canonical link and the document title. The router hydrates with the same preview the host sent. */
export declare function sectionHtml(html: string, id: string, tags: SectionTags): string;
/** Serve a built page, with its section's card when the address names one. A rewrite can supply the original pathname. */
export declare function sectionPage(request: Request, { buildDirectory, pathname }?: {
    buildDirectory?: string;
    pathname?: string;
}): Promise<Response>;
