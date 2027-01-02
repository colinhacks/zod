import type { Route } from "darjeeling/route";

export const BLOG_DESCRIPTION = "Release announcements and engineering deep dives from Zod.";

/** Feed autodiscovery, for the blog's index and every post. */
export const feedLink: Route.LinksFunction = () => [
  { rel: "alternate", type: "application/rss+xml", title: "Zod Blog", href: "https://zod.dev/blog/rss.xml" },
];
