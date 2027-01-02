import { fileURLToPath } from "node:url";
import { route } from "darjeeling/routes";
import { darjeeling } from "darjeeling/vite";
import { type Plugin, defineConfig } from "vite";
import { serveFunctions } from "./lib/functions-plugin.ts";
import { frontmatterOf, isDraft, siteSlugs } from "./lib/pages.ts";

// every page and post; no schema, so the site's build never needs a version of zod
export const collections = { pages: "content" };

// a route's loader is taken out of the browser's copy, but darjeeling keeps an import whose name the rest of the file says anywhere, a property's name included; every page's content came with one
const serverOnly: Plugin = {
  name: "zod:server-only",
  load: {
    filter: { id: /\/lib\/[^/]+\.server\.ts$/ },
    handler(id) {
      if (this.environment.config.consumer === "client") {
        this.error(`${id} reached the browser: import it in the route as a namespace whose name is used nowhere else`);
      }
    },
  },
};

// a draft's file is still a module of the build, so its content must not reach a public chunk
const withoutDrafts: Plugin = {
  name: "zod:without-drafts",
  apply: "build",
  enforce: "pre",
  transform: {
    order: "pre",
    filter: { id: /\/content\/blog\/.*\.mdx\?/ },
    handler: (code) => (isDraft(code) ? { code: frontmatterOf(code), map: null } : null),
  },
};

export default defineConfig(({ command }) => {
  const { docs, posts } = siteSlugs(import.meta.dirname, { drafts: command === "serve" });
  return {
    // by its file, so the server's build bundles it: node can't load the stylesheets it imports
    resolve: { alias: [{ find: /^react-tweet$/, replacement: fileURLToPath(import.meta.resolve("react-tweet")) }] },
    define: { "process.env.NEXT_PUBLIC_INKEEP_KEY": JSON.stringify(process.env.NEXT_PUBLIC_INKEEP_KEY ?? "") },
    server: { host: "127.0.0.1", port: 3000 },
    preview: { host: "127.0.0.1", port: 3000 },
    plugins: [
      serverOnly,
      withoutDrafts,
      serveFunctions(),
      ...darjeeling({
        collections,
        mdx: async (environment) => (await import("./lib/mdx-options.ts")).mdxOptions(environment),
        root: "app/root.tsx",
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
  };
});
