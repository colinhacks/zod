import { type ProcessorOptions } from '@mdx-js/mdx';
/** A schema of the Standard Schema interface (zod's, valibot's, arktype's), as far as a compile uses one. */
export type StandardSchema<Output = unknown> = {
    readonly '~standard': {
        readonly version: 1;
        readonly vendor: string;
        readonly validate: (value: unknown) => StandardResult<Output> | Promise<StandardResult<Output>>;
        readonly types?: {
            readonly input: unknown;
            readonly output: Output;
        };
    };
};
type StandardResult<Output> = {
    readonly value: Output;
    readonly issues?: undefined;
} | {
    readonly issues: readonly {
        readonly message: string;
        readonly path?: readonly unknown[];
    }[];
};
/** Which compile the options are for: the bundler's module, or a function body run at run time. */
export type Environment = 'bundler' | 'runtime';
/** A collection's MDX options for an environment (`docsMdxOptions`). */
export type MdxOptionsFn = (environment: Environment) => ProcessorOptions | Promise<ProcessorOptions>;
/** A collection as the compile sees it. */
export type CompileCollection = {
    name: string;
    schema?: StandardSchema;
    mdx: MdxOptionsFn;
};
/** A file's YAML frontmatter and the content after it. */
export declare function frontmatter(input: string): {
    matter: string;
    data: Record<string, unknown>;
    content: string;
};
/**
 * Compiles a collection's files, with one processor per collection and format, made on first use.
 *
 * The JSX is the build's under `vite dev` too: `jsx` and `jsxs` from `react/jsx-runtime`, never
 * MDX's development output, which passes `jsxDEV` the file's absolute path, a line and a column for
 * every element. React 19 reads none of them (its owner stacks come from where an element is made, and
 * `jsx` and `jsxDEV` run the same checks in its development build), and they made the dev server's
 * copy of a page 3.6 times the build's: 98.7 MB of code for Reylo's pages against 27.4 MB, held in
 * three or four copies, a dev server 1.7 GB where the same pages now take 0.9 GB (2026-12-09). A
 * missing component's error loses only where in the file it was used.
 */
export declare function createCompiler({ root, development, comments }: {
    root: string;
    development: boolean;
    comments?: boolean;
}): (source: string, filePath: string, collection: CompileCollection, addDependency: (file: string) => void) => Promise<{
    code: string;
    map: import("vfile").Map | null | undefined;
}>;
export {};
