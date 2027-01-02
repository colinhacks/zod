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
export async function docsMdxOptions(environment, options = {}) {
    const { default: remarkGfm } = await import('remark-gfm');
    const { rehypeToc, remarkHeading } = await import("./remark-heading.js");
    const { remarkImage } = await import("./remark-image.js");
    const { remarkCodeTab, remarkNpm } = await import("./remark-code-tab.js");
    const { remarkStructure } = await import("./remark-structure.js");
    const { notationTransformers, rehypeCode } = await import("./rehype-code.js");
    const { rehypeSections, remarkQueryBlocks, remarkSections } = await import("./remark-sections.js");
    const { recmaSharedPopups } = await import("./recma-shared-popups.js");
    const { hangingIndent } = await import("./hanging-indent.js");
    const { diagnosticsTransformer } = await import("./diagnostics.js");
    const sections = options.sections !== false;
    const langs = ['js', 'jsx', 'ts', 'tsx'];
    for (const lang of options.langs ?? [])
        if (!langs.includes(lang))
            langs.push(lang);
    const twoslash = options.twoslash === false ? [] : [(await import("./twoslash.js")).docsTwoslash(options.twoslash)];
    return {
        recmaPlugins: [recmaSharedPopups],
        outputFormat: environment === 'runtime' ? 'function-body' : undefined,
        remarkPlugins: [
            remarkGfm,
            remarkHeading,
            remarkImage,
            remarkCodeTab,
            remarkNpm,
            ...(sections ? [remarkSections] : []),
            ...(twoslash.length ? [remarkQueryBlocks] : []),
            ...(options.remarkPlugins ?? []),
            remarkStructure,
        ],
        rehypePlugins: [
            [
                rehypeCode,
                {
                    // Shiki stops tokenizing a line after 500 ms and paints the rest of it in one colour, so a busy
                    // build machine published a page's first block miscoloured. A block's colours never depend on the clock.
                    tokenizeTimeLimit: 0,
                    transformers: [...notationTransformers(), diagnosticsTransformer, ...twoslash, ...(options.transformers ?? []), hangingIndent],
                    langs,
                    terminal: options.terminal,
                    ...(options.themes && { themes: options.themes }),
                    ...(options.colorReplacements && { colorReplacements: options.colorReplacements }),
                },
            ],
            ...(sections ? [rehypeSections] : []),
            rehypeToc,
        ],
    };
}
