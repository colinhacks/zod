// The build-time half of darjeeling: everything here runs while the page compiles, never in the app.
// A site's vite.config.ts imports it in Node itself (`darjeeling({ mdx })`), and Node's ES module loader
// resolves no relative import without its extension, so these modules name theirs (`./options.ts`); a site's
// tsconfig sets `allowImportingTsExtensions` for its type check to accept them.
export { docsMdxOptions } from "./options.js";
export { docsTwoslash, mountPackage, twoslashOptions } from "./twoslash.js";
export { blockId, pageMarkdown, rehypeSections, remarkQueryBlocks, remarkSections, toAgentMarkdown } from "./remark-sections.js";
export { recmaSharedPopups } from "./recma-shared-popups.js";
export { hangingIndent } from "./hanging-indent.js";
export { diagnosticDirective, diagnosticsTransformer, errorCard, readDiagnostics } from "./diagnostics.js";
export { docsFolder, drawsCard, hiddenFiles, isUnpublishedFile, ogSlugs, pageFileFor, pageFiles, pageSlugs, showUnpublished, sitePages } from "./page-files.js";
export { parseCodeBlockAttributes, remarkCodeTab } from "./remark-code-tab.js";
export { shikiTheme } from "./rehype-code.js";
