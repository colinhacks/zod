import { docsPages } from "@/lib/source.server";
import { type ReactNode, isValidElement } from "react";

// a heading's title, which the contents list holds as elements, as text
function textOf(title: ReactNode): string {
  if (Array.isArray(title)) return title.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(title)) return textOf(title.props.children);
  return typeof title === "string" || typeof title === "number" ? String(title) : "";
}

export function loader() {
  let txt = `# Zod

> Zod is a TypeScript-first schema validation library with static type inference. This documentation provides comprehensive coverage of Zod 4's features, API, and usage patterns.

`;

  for (const page of docsPages) {
    const url = `https://zod.dev${page.url}`;
    txt += `## ${page.title}\n\n- [${page.title}](${url}): ${page.description || "Documentation page"}\n`;

    const sections = page.toc.filter((item) => item.depth >= 2 && item.depth <= 4);
    if (sections.length > 0) txt += "\n";
    for (const section of sections) {
      const title = textOf(section.title);
      if (title) txt += `- [${title}](${url}?id=${section.url.replace("#", "")})\n`;
    }
    txt += "\n";
  }

  txt += `---

This documentation covers Zod v4, a TypeScript-first schema validation library. Use the URLs above to access specific pages and sections for detailed information about schema definition, validation, error handling, and advanced patterns.
`;

  return new Response(txt, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
