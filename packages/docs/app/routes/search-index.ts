import { plainText } from "@/lib/markdown.server";
import type { IndexedPage } from "@/api/search";
import { docsPages } from "@/lib/source.server";

/** What /api/search looks through; the build keeps it out of the public files (scripts/finish-build.ts). */
export function loader(): IndexedPage[] {
  return docsPages.map(({ url, title = "", description, structuredData }) => ({
    url,
    title,
    description,
    headings: structuredData.headings.map(({ id, content }) => ({ id, content: plainText(content) })),
    contents: structuredData.contents.map(({ heading, content }) => ({ heading, content: plainText(content) })),
  }));
}
