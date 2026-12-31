import type { CollectionEntry, MdxModule } from './collections';
/** A collection's entries, at build time: each file's frontmatter, compiled content and where it is. */
export declare function serverCollection(dir: string, files: Record<string, MdxModule>): Promise<CollectionEntry[]>;
/** `docs`: its pages as `docs.docs`. */
export declare const serverDocs: (dir: string, files: Record<string, MdxModule>) => Promise<{
    docs: CollectionEntry[];
}>;
/** A collection in the browser: each file's module, loaded when it is first asked for. */
export declare const browserCollection: (dir: string, files: Record<string, () => Promise<MdxModule>>) => {
    raw: Record<string, () => Promise<MdxModule>>;
};
