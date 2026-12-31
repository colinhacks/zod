import { type DocsMdxOptions, docsMdxOptions, rehypeSections, remarkSections } from "darjeeling/mdx";
import type { Environment } from "darjeeling/vite";
import { remarkInclude } from "./remark-include.ts";

// a space on an empty line, so that code selected and copied by hand keeps its blank lines
const blankLines: NonNullable<DocsMdxOptions["transformers"]>[number] = {
  name: "zod:blank-lines",
  line(line) {
    if (line.children.length === 0) line.children.push({ type: "text", value: " " });
  },
};

export async function mdxOptions(environment: Environment) {
  const options = await docsMdxOptions(environment, { twoslash: false, transformers: [blankLines] });
  // each heading would otherwise carry its section's source, for a copy button these pages don't have
  const plugins = (options.remarkPlugins ?? []).filter((plugin) => plugin !== remarkSections);
  return {
    ...options,
    remarkPlugins: [remarkInclude, ...plugins],
    rehypePlugins: (options.rehypePlugins ?? []).filter((plugin) => plugin !== rehypeSections),
  };
}
