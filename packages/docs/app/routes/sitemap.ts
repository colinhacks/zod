import { docsPages, posts } from "@/lib/source.server";

const entry = (path: string, lastModified?: string) =>
  [
    "<url>",
    `<loc>https://zod.dev${path === "/" ? "" : path}</loc>`,
    ...(lastModified ? [`<lastmod>${new Date(lastModified).toISOString()}</lastmod>`] : []),
    "</url>",
  ].join("\n");

export function loader() {
  const urls = [
    ...docsPages.map((page) => entry(page.url)),
    entry("/blog"),
    ...[...posts].sort((a, b) => a.path.localeCompare(b.path)).map((post) => entry(post.url, post.date)),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`;
  return new Response(xml, { headers: { "Content-Type": "application/xml" } });
}
