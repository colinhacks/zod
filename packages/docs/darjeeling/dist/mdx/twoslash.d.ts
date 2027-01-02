import ts from 'typescript';
/**
 * A package to mount into every Twoslash block as `node_modules/<name>`, read from its own source:
 * a content mapper's site types its examples with the package's real types and docs. `root` is the
 * package's directory (holding its package.json); `entries` are its source files, from which every
 * module reached through a relative `import … from "./x.ts"` is mounted too.
 */
export type MountedPackage = {
    name: string;
    root: string;
    entries: string[];
};
export declare function mountPackage({ name, root, entries }: MountedPackage): Record<string, string>;
export type DocsTwoslashOptions = {
    /** Packages mounted into every block from their source (`mountPackage`). */
    packages?: MountedPackage[];
    /** Files of the site whose ambient declarations (`declare global`, `declare module`) every block sees without importing them, from its root: `['lib/fixtures.ts']`. */
    globals?: string[];
    /** Compiler options for every block, over `noEmit` and `allowImportingTsExtensions`. */
    compilerOptions?: Record<string, unknown>;
    /** A last rewrite of each hover's text, after Shiki's default processing. */
    processHoverInfo?: (info: string) => string;
    /** Documentation longer than this many characters is left out of a popup (default 400). */
    docsLimit?: number;
    /** What else a block's result depends on besides its code, the mounted files, the compiler options and the lockfile: a hash of a workspace package's source, say. The cache starts again when it changes. */
    cacheKey?: string;
};
/**
 * The options every block is checked with; scripts and tests reach Twoslash through these too.
 *
 * The mounted packages are files of the file system TypeScript reads, under `root`, so TypeScript
 * parses each once and every block's program reuses it. As Twoslash's `extraFiles`, which Twoslash
 * writes into each block's program and empties after it, they were parsed and bound again for every
 * block: about 1 s a block on Reylo's site, whose mounted package is 44 files and 1.1 MB, so that a
 * page of 85 blocks took over a minute to compile with no cache on disk, past the 60 s Vite's dev
 * server gives a module (2026-12-12). Twoslash's own `fsMap` would hold them too, but it takes the
 * disk away from every block, and with it the site's `node_modules`.
 */
export declare function twoslashOptions(options?: DocsTwoslashOptions, root?: string): {
    vfsRoot: string;
    tsModule: typeof ts;
    compilerOptions: {
        types?: string[] | undefined;
        allowImportingTsExtensions: boolean;
        noEmit: boolean;
    };
};
/**
 * Shiki's Twoslash transformer (./twoslash-transformer.ts) with the site's options, a cache on disk, the `@hover` directive,
 * shorter popups, and each error's message in a pinned card under its line.
 *
 * Each block's result is kept on disk under a hash of its code, which holds its hidden setup, so
 * the dev server checks again only the blocks an edit changed: without it every compile checked every
 * block, and the dev server's memory grew by gigabytes per edit until it stopped (Reylo's site,
 * 2026-10-11). The directory is named for everything else a result depends on (the mounted
 * packages' source, the compiler options, the site's dependencies, its `cacheKey`), so none of it can go stale.
 */
export declare function docsTwoslash(options?: DocsTwoslashOptions): import("shiki").ShikiTransformer;
