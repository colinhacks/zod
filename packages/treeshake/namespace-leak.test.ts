import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { describe, expect, test } from "vitest";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// reading a member through a namespace value (`core.util.x`, `import { util }` from an index, `regexes[key]`) makes esbuild keep the whole module as an object; bundles source, so no build is needed
const ENTRIES = ["zod/v4", "zod/mini", "zod/v4/core"];

async function bundle(contents: string): Promise<string> {
  const result = await build({
    stdin: { contents, resolveDir: __dirname, loader: "ts" },
    bundle: true,
    format: "esm",
    write: false,
    conditions: ["@zod/source"],
    logLevel: "silent",
  });
  return result.outputFiles[0]!.text;
}

// esbuild materializes a namespace as `var x_exports = {}; __export(x_exports, { key: () => local, … })`
function namespaces(code: string): Map<string, string[]> {
  const found = new Map<string, string[]>();
  for (const match of code.matchAll(/__export\((\w+), \{([^}]*)\}/g)) {
    found.set(
      match[1]!,
      [...match[2]!.matchAll(/\(\) => (\w+)/g)].map((m) => m[1]!)
    );
  }
  return found;
}

// an entry's plain exports, and how many namespace objects each public namespace carries by design
async function surface(entry: string) {
  const code = await bundle(`export * from "${entry}";`);
  const graph = namespaces(code);
  const clause = code.match(/export \{([^}]*)\};\s*$/)![1]!;
  const members: string[] = [];
  const spaces = new Map<string, number>();
  for (const item of clause.split(",").map((s) => s.trim()).filter(Boolean)) {
    const [local, name = local] = item.split(/\s+as\s+/) as [string, string?];
    if (!graph.has(local)) {
      members.push(name);
      continue;
    }
    // a public namespace carries itself and every namespace it re-exports
    const reach = new Set([local]);
    for (const ns of reach) for (const ref of graph.get(ns)!) if (graph.has(ref)) reach.add(ref);
    spaces.set(name, reach.size);
  }
  return { members, spaces };
}

const reference = (entry: string, names: string[]) =>
  `import { ${names.map((n, i) => `${n} as _${i}`).join(", ")} } from "${entry}"; console.log(${names.map((_, i) => `_${i}`).join(", ")});`;

describe.each(ENTRIES)("%s", (entry) => {
  test("no export materializes a namespace object", async () => {
    const { members, spaces } = await surface(entry);
    // a detector that finds nothing proves nothing; each entry has public namespaces to find
    expect(spaces.size).toBeGreaterThan(0);
    expect(members.length).toBeGreaterThan(50);
    const combined = [...namespaces(await bundle(reference(entry, members))).keys()];
    if (combined.length === 0) return;
    const leaks: string[] = [];
    await Promise.all(
      members.map(async (name) => {
        const carried = [...namespaces(await bundle(reference(entry, [name]))).keys()];
        if (carried.length) leaks.push(`${name} → ${carried.join(", ")}`);
      })
    );
    expect(leaks.length ? leaks.sort() : combined, "these exports carry a whole module as a namespace object; import the member directly").toEqual([]);
  }, 60_000);

  test("each public namespace carries only itself and what it re-exports", async () => {
    const { spaces } = await surface(entry);
    for (const [name, expected] of spaces) {
      const carried = [...namespaces(await bundle(reference(entry, [name]))).keys()];
      expect(carried, `${name} should carry ${expected} namespace object(s)`).toHaveLength(expected);
    }
  }, 60_000);
});
