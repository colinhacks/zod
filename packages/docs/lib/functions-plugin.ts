import path from "node:path";
import { pathToFileURL } from "node:url";
import type { Connect, Plugin } from "vite";

// vercel.json's rewrites, and the functions vercel finds by their address
const FUNCTIONS: Record<string, string> = {
  "/og.png": "og.tsx",
  "/api/_og": "og.tsx",
  "/api/og": "og.tsx",
  "/api/search": "search.ts",
};

/** Answers the addresses of the functions in `api/` under `vite dev` and `vite preview`, as Vercel does once deployed. */
export function serveFunctions(): Plugin {
  const handler: Connect.NextHandleFunction = async (req, res, next) => {
    const url = new URL(req.originalUrl ?? req.url ?? "/", `http://${req.headers.host}`);
    const file = FUNCTIONS[url.pathname];
    if (!file) return next();
    try {
      const { GET } = await load(file);
      const answer: Response = await GET(new Request(url));
      res.statusCode = answer.status;
      answer.headers.forEach((value, name) => res.setHeader(name, value));
      res.end(Buffer.from(await answer.arrayBuffer()));
    } catch (error) {
      next(error);
    }
  };
  let load: (file: string) => Promise<{ GET: (request: Request) => Promise<Response> }>;
  return {
    name: "zod:functions",
    configureServer(server) {
      load = (file) => server.ssrLoadModule(`/api/${file}`) as ReturnType<typeof load>;
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      load = async (file) => {
        const { build } = await import("vite");
        // one folder down, as `api/` is, so each finds its files by the same relative paths
        const out = path.resolve("build");
        const name = `function-${file.replace(/\.tsx?$/, "")}`;
        await build({
          configFile: false,
          logLevel: "error",
          build: {
            ssr: `api/${file}`,
            outDir: out,
            emptyOutDir: false,
            copyPublicDir: false,
            rollupOptions: { output: { entryFileNames: `${name}.mjs` } },
          },
        });
        return import(pathToFileURL(path.join(out, `${name}.mjs`)).href);
      };
      server.middlewares.use(handler);
    },
  };
}
