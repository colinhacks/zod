import { type DocsMdxOptions, docsMdxOptions } from "darjeeling/mdx";
import type { Environment } from "darjeeling/vite";
import { remarkInclude, remarkUnwrapJsx } from "./remark-include.ts";

const codeLines: NonNullable<DocsMdxOptions["transformers"]>[number] = {
  name: "zod:code-lines",
  // a block that ends with an empty line is drawn without it
  preprocess: (code) => code.replace(/\n$/, ""),
};

type Node = { type: string; tagName?: string; value?: string; children?: Node[] };

// a browser won't wrap `a`/`b` after its slash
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
    terminal: false,
    // each heading would otherwise carry its section's source, for a copy button these pages don't have
    sections: false,
    transformers: [codeLines],
  });
  return {
    ...options,
    remarkPlugins: [remarkInclude, ...(options.remarkPlugins ?? []), remarkUnwrapJsx],
    rehypePlugins: [...(options.rehypePlugins ?? []), rehypeSlashBreaks],
  };
}
