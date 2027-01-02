import { stripBackticks } from "@/components/inline-code-title";
import { BLOG_DESCRIPTION } from "@/lib/feed";
import { posts } from "@/lib/source.server";

const escapeXml = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

export function loader() {
  const items = posts.map((post) => {
    const url = `https://zod.dev${post.url}`;
    return `    <item>
      <title>${escapeXml(stripBackticks(post.title))}</title>
      <link>${url}</link>
      <guid>${url}</guid>
      <pubDate>${new Date(post.date).toUTCString()}</pubDate>
      <description>${escapeXml(post.description ?? "")}</description>
    </item>`;
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Zod Blog</title>
    <link>https://zod.dev/blog</link>
    <description>${BLOG_DESCRIPTION}</description>
    <language>en-us</language>
    <atom:link href="https://zod.dev/blog/rss.xml" rel="self" type="application/rss+xml"/>
${items.join("\n")}
  </channel>
</rss>
`;

  // vercel.json gives the built file the same type
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
