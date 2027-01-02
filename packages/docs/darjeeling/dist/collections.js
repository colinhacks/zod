// A site's content collections: `docs`, the site's pages (`content/docs`, or the folder its
// package.json names, `docsFolder` in ./mdx/page-files.ts), and any others the site names in its
// vite.config.ts (`darjeeling({ collections })`), each a folder of MDX files whose frontmatter a
// schema may check. The site reads them as `collections/server` (every entry, compiled, at build
// time) and `collections/browser` (each file's module, loaded when a page asks for it), which
// ./vite.ts provides; ../collections.d.ts types them from the site's own `collections`.
import { z } from 'zod';
/** A page's frontmatter, as `docs` checks it: a title, and optionally a description. */
export const frontmatterSchema = z.object({
    title: z.string(),
    description: z.string().optional(),
    icon: z.string().optional(),
    full: z.boolean().optional(),
    unpublished: z.boolean().optional(),
    _openapi: z.record(z.string(), z.custom()).optional(),
});
