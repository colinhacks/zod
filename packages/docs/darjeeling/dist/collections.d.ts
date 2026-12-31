import type { MDXContent } from 'mdx/types';
import { z } from 'zod';
import type { TOCItemType } from './components/anchors';
import type { StandardSchema } from './mdx/compile.ts';
import type { StructuredData } from './mdx/remark-structure.ts';
export type { StandardSchema } from './mdx/compile.ts';
/** A page's frontmatter, as `docs` checks it: a title, and optionally a description. */
export declare const frontmatterSchema: z.ZodObject<{
    title: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
    icon: z.ZodOptional<z.ZodString>;
    full: z.ZodOptional<z.ZodBoolean>;
    unpublished: z.ZodOptional<z.ZodBoolean>;
    _openapi: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodCustom<unknown, unknown>>>;
}, z.core.$strip>;
export type Frontmatter = z.infer<typeof frontmatterSchema>;
/** A collection: its folder, from the site's root, or the folder and the schema its frontmatter must pass. */
export type CollectionConfig = string | {
    dir: string;
    schema?: StandardSchema;
};
/** The site's collections beside `docs`, by name. */
export type Collections = Record<string, CollectionConfig>;
type FrontmatterOf<C> = C extends {
    schema: StandardSchema<infer Output>;
} ? Output : Record<string, unknown>;
/** A compiled file's module. */
export type MdxModule<F = Record<string, unknown>> = {
    default: MDXContent;
    toc: TOCItemType[];
    frontmatter: F;
    structuredData: StructuredData;
};
/** A file of a collection, compiled: its frontmatter's fields, its content and where it is. */
export type CollectionEntry<F = Record<string, unknown>> = F & {
    body: MDXContent;
    toc: TOCItemType[];
    structuredData: StructuredData;
    /** Everything the file's module exports. */
    _exports: MdxModule<F> & Record<string, unknown>;
    /** `path`, from the collection's folder (`index.mdx`); `fullPath`, from the site's root (`content/docs/index.mdx`). */
    info: {
        path: string;
        fullPath: string;
    };
    /** The file's source. */
    getText(type: 'raw'): Promise<string>;
};
/** `collections/server`: `docs.docs`, and each of the site's collections as its entries. */
export type ServerCollections<C> = {
    docs: {
        docs: CollectionEntry<Frontmatter>[];
    };
} & {
    readonly [K in keyof C]: CollectionEntry<FrontmatterOf<C[K]>>[];
};
/** `collections/browser`: each collection's files by `./<path>`, each loading its module. */
export type BrowserCollections<C> = {
    readonly [K in 'docs' | keyof C]: {
        raw: Record<string, () => Promise<MdxModule<K extends keyof C ? FrontmatterOf<C[K]> : Frontmatter>>>;
    };
};
/** The `collections` a site's vite.config.ts exports, or none. */
export type SiteCollections<Config> = Config extends {
    collections: infer C;
} ? C : {};
