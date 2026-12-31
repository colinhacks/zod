import { pageMarkdown } from "@/lib/markdown.server";
import { docsPages } from "@/lib/source.server";

export async function loader() {
  const pages = await Promise.all(docsPages.map(pageMarkdown));
  const txt = `# Zod

Zod is a TypeScript-first schema validation library with static type inference. This documentation provides comprehensive coverage of Zod 4's features, API, and usage patterns.

${pages.map((page) => `${page}\n\n`).join("")}`;
  return new Response(txt, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
