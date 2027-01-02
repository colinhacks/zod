import type { Site } from '../site.ts';
import type { SectionTags } from '../sections.ts';
/** Draw each requested card once. Its URL changes when the rendered bytes change. */
export declare function sectionCards(site: Site, address: string, html: string, loaderData: unknown, write: (file: string, png: Uint8Array) => void): Promise<Record<string, SectionTags>>;
