import type { ProcessorOptions } from '@mdx-js/mdx';
import type { Environment } from './compile.ts';
import type { RehypeCodeOptions, Theme } from './rehype-code.ts';
import type { DocsTwoslashOptions } from './twoslash.ts';
type Langs = NonNullable<RehypeCodeOptions['langs']>;
/** A list of remark plugins. */
type RemarkPlugins = NonNullable<ProcessorOptions['remarkPlugins']>;
export type DocsMdxOptions = {
    /** The site's remark plugins, run after `remarkSections` and `remarkQueryBlocks`. */
    remarkPlugins?: RemarkPlugins;
    /** Twoslash on `ts twoslash` blocks (./twoslash.ts); `false` turns it off. */
    twoslash?: DocsTwoslashOptions | false;
    /**
     * The languages to load up front, besides `js`, `jsx`, `ts` and `tsx`: Shiki cannot load a
     * language lazily inside a Twoslash popup.
     */
    langs?: Langs;
    /**
     * Shiki's light and dark themes, in place of `github-light` and `github-dark`, by name
     * or as theme objects: a site's own code colours. Twoslash's popups take them too.
     */
    themes?: {
        light: Theme;
        dark: Theme;
    };
    /** Shiki's colour replacements, per theme: a site's own palette for the GitHub themes. */
    colorReplacements?: RehypeCodeOptions['colorReplacements'];
    /** A site's own Shiki transformers, run after the diagnostics and Twoslash and before the hanging indent. */
    transformers?: NonNullable<RehypeCodeOptions['transformers']>;
    /** `false` leaves a shell block with `$ ` prompts as highlighted code, not a terminal's transcript (./terminal.ts). */
    terminal?: boolean;
    /**
     * `false` leaves each section's Markdown off its heading, and the heading without its copy button: a
     * page is then smaller by the length of its source (./remark-sections.ts).
     */
    sections?: boolean;
};
/**
 * The MDX options of a docs page: GitHub Flavored Markdown, each heading's id (`## Title [#id]` for
 * one of its own) and the `toc` export (./remark-heading.ts), images (./remark-image.ts), code tabs
 * and `npm` blocks (./remark-code-tab.ts) and the `structuredData` export (./remark-structure.ts),
 * with each section's Markdown on its heading,
 * written again after Twoslash with what each query shows (./remark-sections.ts), the site's remark
 * plugins, Shiki on every code block (./rehype-code.ts), Twoslash with its cache and the `@hover`
 * directive (./twoslash.ts), a block's errors under their lines (./diagnostics.ts), the hanging
 * indent of wrapped code lines (./hanging-indent.ts), and each distinct Twoslash popup built once
 * (./recma-shared-popups.ts).
 *
 * A site's `darjeeling({ mdx })` (darjeeling/vite) calls it through a dynamic import, so the app never
 * bundles it or TypeScript:
 *
 *   mdx: async (environment) => (await import('./lib/mdx-options.ts')).mdxOptions(environment)
 */
export declare function docsMdxOptions(environment: Environment, options?: DocsMdxOptions): Promise<ProcessorOptions>;
export {};
