import { remark } from "remark";
import remarkGfm from "remark-gfm";
import remarkMdx from "remark-mdx";
import { remarkInclude } from "./remark-include.ts";
import { type SourcePage, readContent } from "./source.server.ts";

const processor = remark().use(remarkMdx).use(remarkInclude).use(remarkGfm);

/** A page as Markdown, for llms-full.txt and the "Copy markdown" button. */
export async function pageMarkdown(page: SourcePage): Promise<string> {
  const text = await processor.process({ path: `content/${page.path}`, value: await readContent(page) });
  return `# ${page.title}\n\n${text}`;
}

type Node = { type: string; value?: string; children?: Node[] };

// a component's own tags are no part of its text
const flatten = (node: Node): string =>
  node.type === "html" ? "" : (node.children?.map(flatten).join("") ?? node.value ?? "");

const plain = remark().use(remarkGfm);

/** Markdown with its marks gone, as the search index holds it. */
export const plainText = (markdown: string) => flatten(plain.parse(markdown) as Node);
