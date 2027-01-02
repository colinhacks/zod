// One MDX or Markdown file of a collection, compiled to a module: its frontmatter, checked against
// the collection's schema and exported as `frontmatter`, and its content through the collection's
// MDX options (`docsMdxOptions` by default) (adapted; see THIRD_PARTY_LICENSES). Run by ../vite.ts at build time
// and under the dev server, never in the app.
import { createProcessor } from '@mdx-js/mdx';
import { VFile } from 'vfile';
import { visit } from 'unist-util-visit';
import { CORE_SCHEMA, load } from 'js-yaml';
import { remarkSource } from "../comments/remark-source.js";
import { flattenNode, mdxValueExport } from "./remark-heading.js";
const FRONTMATTER = /^---\r?\n(.+?)\r?\n---\r?\n?/s;
/** A file's YAML frontmatter and the content after it. */
export function frontmatter(input) {
    const match = FRONTMATTER.exec(input);
    if (!match)
        return { matter: '', data: {}, content: input };
    return { matter: match[0], data: load(match[1], { schema: CORE_SCHEMA }) ?? {}, content: input.slice(match[0].length) };
}
async function validate(schema, data, file) {
    const result = await schema['~standard'].validate(data);
    if (result.issues) {
        throw new Error(`invalid frontmatter in ${file}:\n${result.issues.map((issue) => `  ${issue.path?.map((p) => (typeof p === 'object' && p && 'key' in p ? p.key : p)).join('.') ?? '*'}: ${issue.message}`).join('\n')}`);
    }
    return result.value;
}
/** The page's first h1 as its title when the frontmatter has none, and the frontmatter as an export. */
function remarkFrontmatterExport() {
    return (tree, file) => {
        const data = (file.data.frontmatter ??= {});
        if (!data.title) {
            visit(tree, 'heading', (node) => {
                if (node.depth !== 1)
                    return;
                data.title = flattenNode(node);
                return false;
            });
        }
        tree.children.unshift(mdxValueExport('frontmatter', data));
    };
}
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
export function createCompiler({ root, development, comments = true }) {
    const processors = new Map();
    const options = new Map();
    function processor(collection, format) {
        const key = `${collection.name}:${format}`;
        let made = processors.get(key);
        if (!made) {
            let mdxOptions = options.get(collection.name);
            if (!mdxOptions)
                options.set(collection.name, (mdxOptions = Promise.resolve(collection.mdx('bundler'))));
            made = mdxOptions.then((mdx) => createProcessor({
                outputFormat: 'program',
                development: false,
                ...mdx,
                remarkPlugins: [
                    ...(mdx.remarkPlugins ?? []),
                    ...(development && comments ? [[remarkSource, root]] : []),
                    remarkFrontmatterExport,
                ],
                format,
            }));
            processors.set(key, made);
        }
        return made;
    }
    /** `addDependency` is a remark plugin's way to have the page compile again when another file changes (`file.data._compiler`). */
    return async function compile(source, filePath, collection, addDependency) {
        const matter = frontmatter(source);
        const data = collection.schema ? await validate(collection.schema, matter.data, filePath) : matter.data;
        const file = new VFile({
            // The frontmatter's lines kept as blank ones, so a position in the content is its line in the file.
            value: '\n'.repeat(matter.matter.split('\n').length - 1) + matter.content,
            path: filePath,
            cwd: root,
            data: { frontmatter: data, _compiler: { addDependency } },
        });
        const out = await (await processor(collection, filePath.endsWith('.mdx') ? 'mdx' : 'md')).process(file);
        return { code: String(out.value), map: out.map };
    };
}
