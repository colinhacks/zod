import { readFile } from "node:fs/promises";
import { create, getByID, insertMultiple, search } from "@orama/orama";

export type IndexedPage = {
  url: string;
  title: string;
  description?: string;
  headings: { id: string; content: string }[];
  contents: { heading?: string; content: string }[];
};

type Result = { id: string; type: "page" | "heading" | "text"; content: string; url: string };

// a page's own entry, then its description, headings and text, each a result of its own
function resultsOf({ url, title, description, headings, contents }: IndexedPage): (Result & { page_id: string })[] {
  const parts: Omit<Result, "id">[] = [
    ...(description ? [{ type: "text" as const, url, content: description }] : []),
    ...headings.map(({ id, content }) => ({ type: "heading" as const, url: `${url}#${id}`, content })),
    ...contents.map(({ heading, content }) => ({
      type: "text" as const,
      url: heading ? `${url}#${heading}` : url,
      content,
    })),
  ];
  return [
    { id: url, page_id: url, type: "page", content: title, url },
    ...parts.map((part, i) => ({ id: `${url}-${i}`, page_id: url, ...part })),
  ];
}

async function load() {
  // written by the build (scripts/finish-build.ts), and packed with this function by vercel.json
  const pages: IndexedPage[] = JSON.parse(
    await readFile(new URL("../build/search-index.json", import.meta.url), "utf8")
  );
  const db = create({ schema: { content: "string", page_id: "string", type: "string", url: "string" } as const });
  await insertMultiple(db, pages.flatMap(resultsOf));
  return db;
}

let index: ReturnType<typeof load> | undefined;

/** `/api/search?query=…`: the docs pages and sections that match, grouped by page. */
export async function GET(request: Request): Promise<Response> {
  const query = new URL(request.url).searchParams.get("query");
  if (!query) return Response.json([]);
  index ??= load();
  const db = await index;
  const found = await search(db, {
    term: query,
    properties: ["content"],
    groupBy: { properties: ["page_id"], maxResult: 8 },
  });
  const results: Result[] = [];
  for (const group of found.groups ?? []) {
    const page = getByID(db, String(group.values[0])) as Result | undefined;
    if (!page) continue;
    results.push({ id: page.id, type: "page", content: page.content, url: page.url });
    for (const { document } of group.result) {
      const { id, content, type, url } = document as unknown as Result;
      if (type !== "page") results.push({ id, content, type, url });
    }
  }
  return Response.json(results);
}
