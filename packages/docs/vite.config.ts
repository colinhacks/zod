import { fileURLToPath } from "node:url";
import { route } from "darjeeling/routes";
import { darjeeling } from "darjeeling/vite";
import { defineConfig } from "vite";
import { serveFunctions } from "./lib/functions-plugin.ts";
import { siteSlugs } from "./lib/pages.ts";

// every page and post; no schema, so the site's build never needs a version of zod
export const collections = { pages: "content" };

const { docs, posts } = siteSlugs(import.meta.dirname);

export default defineConfig({
  // by its file, so the server's build bundles it: node can't load the stylesheets it imports
  resolve: { alias: [{ find: /^react-tweet$/, replacement: fileURLToPath(import.meta.resolve("react-tweet")) }] },
  define: { "process.env.NEXT_PUBLIC_INKEEP_KEY": JSON.stringify(process.env.NEXT_PUBLIC_INKEEP_KEY ?? "") },
  server: { host: "127.0.0.1", port: 3000 },
  preview: { host: "127.0.0.1", port: 3000 },
  plugins: [
    serveFunctions(),
    ...darjeeling({
      collections,
      mdx: async (environment) => (await import("./lib/mdx-options.ts")).mdxOptions(environment),
      root: "app/root.tsx",
      // the 404 page has the menu, the search and the theme switch
      notFoundScripts: true,
      routes: [
        route("blog", "routes/blog.tsx"),
        route("blog/:slug", "routes/blog-post.tsx", { prerender: posts.map((slug) => `/${slug}`) }),
        route("blog/rss.xml", "routes/rss.ts"),
        route("llms.txt", "routes/llms.ts"),
        route("llms-full.txt", "routes/llms-full.ts"),
        route("sitemap.xml", "routes/sitemap.ts"),
        route("search-index.json", "routes/search-index.ts"),
        route("404", "routes/not-found.tsx"),
        route("*", "routes/page.tsx", { prerender: docs.map((slug) => `/${slug}`) }),
      ],
    }),
  ],
});
