import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { type ViteUserConfig, defineConfig } from "vitest/config";

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    conditions: ["@zod/source", "default"],
    externalConditions: ["@zod/source", "default"],
  },
  ssr: {
    resolve: {
      conditions: ["@zod/source", "default"],
      externalConditions: ["@zod/source", "default"],
    },
  },
  test: {
    projects: [
      "packages/*",
      "./vitest.compile.config.ts",
      // object schemas interpret their first parses, which is all most tests do, so the classic tests run again with every object compiling on its first
      {
        extends: true,
        test: {
          name: { label: "eager-jit", color: "cyan" },
          include: ["packages/zod/src/v4/classic/tests/**/*.test.ts"],
          setupFiles: [resolve(__dirname, "scripts/eager-jit.ts")],
          typecheck: { enabled: false },
        },
      },
    ],
    watch: false,
    isolate: true,
    setupFiles: ["temporal-polyfill/global", resolve(__dirname, "scripts/fail-on-console.ts")],
    typecheck: {
      include: ["**/*.test.ts"],
      enabled: true,
      ignoreSourceErrors: false,
      checker: "tsc",
      tsconfig: "./tsconfig.json",
    },
    silent: true,
  },
}) as ViteUserConfig;
