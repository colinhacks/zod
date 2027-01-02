import { type DocsMdxOptions, docsMdxOptions, rehypeSections, remarkSections } from "darjeeling/mdx";
import type { Environment } from "darjeeling/vite";
import { remarkInclude, remarkUnwrapJsx } from "./remark-include.ts";

const codeLines: NonNullable<DocsMdxOptions["transformers"]>[number] = {
  name: "zod:code-lines",
  // a block that ends with an empty line is drawn without it
  preprocess: (code) => code.replace(/\n$/, ""),
  // a space on an empty line, so that code selected and copied by hand keeps its blank lines
  line(line) {
    if (line.children.length === 0) line.children.push({ type: "text", value: " " });
  },
};

// shell under a name of its own: darjeeling restyles a `sh` block that has `$ ` prompts as a terminal's transcript
const plainShell = {
  name: "plain-shell",
  scopeName: "source.plain-shell",
  patterns: [{ include: "source.shell" }],
  repository: {},
};

type Node = { type: string; lang?: string | null; tagName?: string; value?: string; children?: Node[] };

function remarkPlainShell() {
  return function rename(node: unknown) {
    const { type, lang, children } = node as Node;
    if (type === "code" && lang === "sh") (node as Node).lang = plainShell.name;
    for (const child of children ?? []) rename(child);
  };
}

// `a`/`b`/`c` is one word to a browser, so a phone gets a place to wrap after each slash
function rehypeSlashBreaks() {
  return function visit(node: unknown) {
    const { children = [] } = node as Node;
    children.forEach(visit);
    for (let i = children.length - 2; i > 0; i--) {
      if (children[i].value !== "/" || children[i + 1].tagName !== "code") continue;
      children.splice(i + 1, 0, { type: "element", tagName: "wbr", children: [] });
    }
  };
}

export async function mdxOptions(environment: Environment) {
  const options = await docsMdxOptions(environment, {
    twoslash: false,
    langs: ["shellscript", plainShell],
    remarkPlugins: [remarkPlainShell],
    transformers: [codeLines],
  });
  // each heading would otherwise carry its section's source, for a copy button these pages don't have
  const plugins = (options.remarkPlugins ?? []).filter((plugin) => plugin !== remarkSections);
  return {
    ...options,
    remarkPlugins: [remarkInclude, ...plugins, remarkUnwrapJsx],
    rehypePlugins: [...(options.rehypePlugins ?? []).filter((plugin) => plugin !== rehypeSections), rehypeSlashBreaks],
  };
}
