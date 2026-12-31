import { readFile } from "node:fs/promises";
import path from "node:path";

type Node = { type: string; name?: string; value?: string; children?: Node[] };
type Processor = { parse(source: string): unknown };
type File = { path: string; data: { _compiler?: { addDependency(file: string): void } } };

// the path in `<include>path</include>`, on a line of its own
function includedPath(node: Node): string | undefined {
  const tag = node.type === "paragraph" && node.children?.length === 1 ? node.children[0] : node;
  if (tag.name !== "include") return undefined;
  return tag.children?.[0]?.value?.trim();
}

/** Puts the file named by `<include>path</include>` in the tag's place. */
export function remarkInclude(this: Processor) {
  const expand = async (parent: Node, file: string, compiler: File["data"]["_compiler"]): Promise<void> => {
    if (!parent.children) return;
    const children = await Promise.all(
      parent.children.map(async (node) => {
        const target = includedPath(node);
        if (!target) {
          await expand(node, file, compiler);
          return [node];
        }
        const from = path.resolve(path.dirname(file), target);
        compiler?.addDependency(from);
        const tree = this.parse(await readFile(from, "utf8")) as Node;
        await expand(tree, from, compiler);
        return tree.children ?? [];
      })
    );
    parent.children = children.flat();
  };
  return (tree: unknown, file: unknown) =>
    expand(tree as Node, (file as File).path, (file as File).data._compiler);
}

const isJsx = (node: Node) => node.type === "mdxJsxTextElement";

// a paragraph of components alone, as the components
function unwrap(node: Node): Node[] {
  const { type, children = [] } = node;
  const alone = type === "paragraph" && children.some(isJsx) && children.every((c) => isJsx(c) || !c.value?.trim());
  if (alone) return children.filter(isJsx).map((c) => ({ ...c, type: "mdxJsxFlowElement" }));
  if (node.children && type !== "paragraph") node.children = children.flatMap(unwrap);
  return [node];
}

/** Takes away the paragraph around a component written on one line, which MDX does for a page's own source but not for an included file's. */
export const remarkUnwrapJsx = () => (tree: unknown) => {
  unwrap(tree as Node);
};
