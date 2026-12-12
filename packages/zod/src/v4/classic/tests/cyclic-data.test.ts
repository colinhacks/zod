import v8 from "node:v8";
import vm from "node:vm";
import { expect, test } from "vitest";
import * as z from "zod/v4";

test("parses a self-referential object and preserves identity", () => {
  const Node: any = z.object({
    id: z.number(),
    get self() {
      return Node;
    },
  });

  const input: any = { id: 1 };
  input.self = input;

  const result = Node.parse(input);
  expect(result.id).toBe(1);
  expect(result.self).toBe(result);
  expect(result).not.toBe(input);
});

test("validates a node against every schema that reaches it", () => {
  const A: any = z.object({
    x: z.string(),
    get b() {
      return B;
    },
  });
  const B: any = z.object({
    y: z.number(),
    get a() {
      return A;
    },
  });

  const input: any = { x: "s", y: 1 };
  input.b = input;
  input.a = input;

  const result = A.parse(input);
  expect(Object.keys(result).sort()).toEqual(["b", "x"]);
  expect(Object.keys(result.b).sort()).toEqual(["a", "y"]);
  expect(result.b.y).toBe(1);
  expect(result.b.a).toBe(result);

  const bad: any = { x: "s", y: "not a number" };
  bad.b = bad;
  bad.a = bad;
  expect(A.safeParse(bad).success).toBe(false);
});

test("breaks cycles through every container", () => {
  const cases: [string, () => { schema: any; input: any }][] = [
    [
      "array",
      () => {
        const S: any = z.object({
          id: z.number(),
          get kids() {
            return z.array(S);
          },
        });
        const a: any = { id: 1, kids: [] };
        a.kids.push(a);
        return { schema: S, input: a };
      },
    ],
    [
      "record",
      () => {
        const S: any = z.object({
          id: z.number(),
          get kids() {
            return z.record(z.string(), S);
          },
        });
        const a: any = { id: 1, kids: {} };
        a.kids.self = a;
        return { schema: S, input: a };
      },
    ],
    [
      "tuple",
      () => {
        const S: any = z.object({
          id: z.number(),
          get pair() {
            return z.tuple([z.number(), S]);
          },
        });
        const a: any = { id: 1 };
        a.pair = [1, a];
        return { schema: S, input: a };
      },
    ],
    [
      "set",
      () => {
        const S: any = z.object({
          id: z.number(),
          get peers() {
            return z.set(S);
          },
        });
        const a: any = { id: 1, peers: new Set() };
        a.peers.add(a);
        return { schema: S, input: a };
      },
    ],
    [
      "map",
      () => {
        const S: any = z.object({
          id: z.number(),
          get links() {
            return z.map(z.string(), S);
          },
        });
        const a: any = { id: 1, links: new Map() };
        a.links.set("s", a);
        return { schema: S, input: a };
      },
    ],
    [
      "union",
      () => {
        const S: any = z.object({
          id: z.number(),
          get self() {
            return z.union([z.string(), S]);
          },
        });
        const a: any = { id: 1 };
        a.self = a;
        return { schema: S, input: a };
      },
    ],
    [
      "discriminated union",
      () => {
        const S: any = z.discriminatedUnion("kind", [
          z.object({ kind: z.literal("leaf"), v: z.number() }),
          z.object({
            kind: z.literal("branch"),
            get next() {
              return S;
            },
          }),
        ]);
        const a: any = { kind: "branch" };
        a.next = a;
        return { schema: S, input: a };
      },
    ],
    [
      "lazy",
      () => {
        const S: any = z.object({ id: z.number(), self: z.lazy(() => S) });
        const a: any = { id: 1 };
        a.self = a;
        return { schema: S, input: a };
      },
    ],
    [
      "mutual recursion five hops apart",
      () => {
        const A: any = z.object({
          get b() {
            return B;
          },
        });
        const B: any = z.object({
          get c() {
            return C;
          },
        });
        const C: any = z.object({
          get d() {
            return D;
          },
        });
        const D: any = z.object({
          get e() {
            return E;
          },
        });
        const E: any = z.object({
          get a() {
            return A;
          },
        });
        const a: any = {};
        a.b = { c: { d: { e: { a } } } };
        return { schema: A, input: a };
      },
    ],
  ];

  for (const [name, build] of cases) {
    for (const jitless of [false, true]) {
      const { schema, input } = build();
      expect(() => schema.parse(input, { jitless }), `${name} (jitless: ${jitless})`).not.toThrow();
    }
  }
});

test("checks run once per node and never against a half-built object", () => {
  const seen: number[] = [];
  const Node: any = z
    .object({
      id: z.number(),
      get self() {
        return Node;
      },
    })
    .refine((value: any) => {
      seen.push(Object.keys(value).length);
      return true;
    });

  const input: any = { id: 1 };
  input.self = input;
  Node.parse(input);

  expect(seen).toEqual([2]);
});

test("reports a failing check inside a cycle", () => {
  const Node: any = z
    .object({
      id: z.number(),
      get self() {
        return Node;
      },
    })
    .refine((value: any) => value.id > 100, "too small");

  const input: any = { id: 1 };
  input.self = input;
  expect(Node.safeParse(input).success).toBe(false);
});

test("reports an invalid value inside a cycle once, at its own path", () => {
  const Node: any = z.object({
    id: z.number(),
    get self() {
      return Node;
    },
  });

  const input: any = { id: "nope" };
  input.self = input;

  const result = Node.safeParse(input);
  expect(result.success).toBe(false);
  expect(result.error!.issues).toHaveLength(1);
  expect(result.error!.issues[0].path).toEqual(["id"]);
});

test("rejects a cycle that closes through a transform", () => {
  const Inner: any = z.object({
    name: z.string(),
    get self() {
      return Wrapped;
    },
  });
  const Wrapped: any = Inner.transform((value: any) => ({ wrapped: value }));

  const input: any = { name: "x" };
  input.self = input;

  expect(() => Wrapped.parse(input)).toThrow(/reference cycle/);
});

test("leaves a transform that is not on the cycle alone", () => {
  const Node: any = z.object({
    n: z.number().transform((value: number) => value * 2),
    get self() {
      return Node;
    },
  });

  const input: any = { n: 21 };
  input.self = input;

  const result = Node.parse(input);
  expect(result.n).toBe(42);
  expect(result.self).toBe(result);
});

test("encodes through a cycle", () => {
  const Stringified = z.codec(z.string(), z.number(), {
    decode: (value) => Number(value),
    encode: (value) => String(value),
  });
  const Node: any = z.object({
    n: Stringified,
    get self() {
      return Node;
    },
  });

  const input: any = { n: 5 };
  input.self = input;

  const result: any = z.encode(Node, input);
  expect(result.n).toBe("5");
  expect(result.self).toBe(result);
});

test("an encode checks every node below a checked recursive container, as a decode does", async () => {
  const Node: any = z
    .object({
      n: z.number().max(5),
      get kids() {
        return z.array(Node);
      },
    })
    .refine((v: any) => v.n !== 3, "three");
  const paths = (r: any) => r.error?.issues.map((iss: z.core.$ZodIssue) => iss.path);

  const nested = { n: 1, kids: [{ n: 10, kids: [] }] };
  expect(paths(z.safeEncode(Node, nested))).toEqual([["kids", 0, "n"]]);
  expect(paths(z.safeDecode(Node, nested))).toEqual([["kids", 0, "n"]]);

  const cyclic: any = { n: 1, kids: [] };
  cyclic.kids.push({ n: 10, kids: [cyclic] });
  expect(paths(z.safeEncode(Node, cyclic))).toEqual([["kids", 0, "n"]]);

  // an encode runs a node's own check before parsing it, so the second visit must not repeat the first one's
  const shared = { n: 3, kids: [{ n: 10, kids: [] }] };
  const twice = { n: 1, kids: [shared, shared] };
  const expected = [
    ["kids", 0],
    ["kids", 0, "kids", 0, "n"],
    ["kids", 1],
    ["kids", 1, "kids", 0, "n"],
  ];
  expect(paths(z.safeEncode(Node, twice))).toEqual(expected);
  expect(paths(await z.safeEncodeAsync(Node, twice))).toEqual(expected);
});

test("keeps separate parses independent", () => {
  const Node: any = z.object({
    id: z.number(),
    get self() {
      return Node;
    },
  });

  const input: any = { id: 1 };
  input.self = input;

  const first = Node.parse(input);
  const second = Node.parse(input);
  expect(first).not.toBe(second);
  expect(first.self).toBe(first);
  expect(second.self).toBe(second);

  const bad: any = { id: "x" };
  bad.self = bad;
  expect(Node.safeParse(bad).success).toBe(false);
  expect(Node.safeParse(input).success).toBe(true);
});

test("parses a cycle asynchronously", async () => {
  const Node: any = z.object({
    id: z.number().refine(async (value: number) => value > 0),
    get self() {
      return Node;
    },
  });

  const input: any = { id: 1 };
  input.self = input;

  const result = await Node.parseAsync(input);
  expect(result.self).toBe(result);

  const bad: any = { id: -1 };
  bad.self = bad;
  expect((await Node.safeParseAsync(bad)).success).toBe(false);
});

const Slow: any = z.object({
  id: z.number(),
  slow: z.string().refine(async (s) => s === "ok"),
  kids: z.array(z.lazy(() => Slow)),
});
const Either = (shape: any) => z.union([z.object(shape), z.object({ ...shape, extra: z.number().optional() })]);

test("a union option does not swallow the issues of a node its sibling is still parsing", async () => {
  const U = Either({ child: Slow });

  expect((await U.safeParseAsync({ child: { id: "nope", slow: "ok", kids: [] } })).success).toBe(false);
  expect((await U.safeParseAsync({ child: { id: 1, slow: "x", kids: [] } })).success).toBe(false);
  expect((await U.safeParseAsync({ child: { id: 1, slow: "ok", kids: [] } })).success).toBe(true);

  const cyclic: any = { id: 1, slow: "ok", kids: [] };
  cyclic.kids.push(cyclic);
  const out: any = await U.parseAsync({ child: cyclic });
  expect(out.child.kids[0]).toBe(out.child);
});

test("a .catch() that takes a shared node's issues leaves them for the other reference", async () => {
  const Pair = z.object({ a: Slow.catch({ id: 0, slow: "ok", kids: [] }), b: Slow });
  const x = { id: "nope", slow: "ok", kids: [] };
  const r = await Pair.safeParseAsync({ a: x, b: x });
  expect(r.error?.issues.map((iss) => iss.path)).toEqual([["b", "id"]]);
});

// y's parse reaches x while x is still being parsed, so y finishes clean though x is invalid
const pair = () => {
  const x: any = { id: "nope" };
  const y: any = { id: 2, next: x };
  x.next = y;
  return { a: x, b: y };
};

test("a node whose cycle closed through an unfinished node is parsed again once that node fails", async () => {
  const Getter: any = z.object({
    id: z.number(),
    get next() {
      return Getter;
    },
  });
  const Pre: any = z.object({
    id: z.number(),
    next: z.preprocess(
      (v) => v,
      z.lazy(() => Pre)
    ),
  });
  // the same node failing its own check instead of a field: the check runs after the node's entry is recorded
  const Checked: any = z
    .object({
      id: z.any(),
      get next() {
        return Checked;
      },
    })
    .refine((v) => typeof v.id === "number");
  for (const N of [Getter, Pre, Checked]) {
    const caught = z.object({ a: N.catch({ id: 0 }), b: N });
    const subset = z.union([z.object({ a: N, b: N }), z.object({ b: N })]);
    // nothing here suspends, so an async parse tracks it the same way
    const results = [
      caught.safeParse(pair()),
      subset.safeParse(pair()),
      await caught.safeParseAsync(pair()),
      await subset.safeParseAsync(pair()),
    ];
    for (const r of results) expect(r.success).toBe(false);
    expect(results[0]!.error!.issues.map((iss) => iss.path)).toEqual([
      N === Checked ? ["b", "next"] : ["b", "next", "id"],
    ]);
  }
});

test("a union inside the cycle can't keep a node clean after a node it skipped fails", () => {
  const Node: any = z.object({
    id: z.number(),
    get next() {
      return Node.optional();
    },
    get up() {
      return Node.optional();
    },
    get u() {
      return z.union([z.object({ p: Node, q: Node }), z.object({ q: Node })]).optional();
    },
  });
  // x and y close their cycle through the root, which is still being parsed when the union picks an option
  const { a: x, b: y } = pair();
  const root = { id: 1, u: { p: x, q: y } };
  x.up = root;
  expect(Node.safeParse(root).success).toBe(false);
});

test("parsing nodes again stays linear when shared nodes each skip a failing parent", () => {
  let checks = 0;
  const Node: any = z
    .object({
      id: z.number(),
      get up() {
        return Node.optional();
      },
      get parent() {
        return Node.optional();
      },
      get kids() {
        return z.array(Node);
      },
      get caught() {
        return z.array(Node).catch([]);
      },
    })
    .refine(() => ++checks > 0);
  // each level shares one node between a failing parent and a valid one, and every node points back up
  const root: any = { id: 0, kids: [], caught: [] };
  let cur = root;
  for (let i = 1; i <= 40; i++) {
    const shared: any = { id: i, kids: [], caught: [] };
    const a = { id: "nope", parent: cur, kids: [shared], caught: [] };
    shared.up = a;
    cur.caught.push(a, { id: i, parent: cur, kids: [shared], caught: [] });
    cur = shared;
  }
  expect(Node.safeParse(root).success).toBe(true);
  expect(checks).toBeLessThan(40 * 10);

  // a failure only drops what skipped the failed node: these siblings fail, but the chain they share skipped the root alone
  const chain: any[] = Array.from({ length: 40 }, (_, id) => ({ id, parent: root, kids: [], caught: [] }));
  for (let i = 0; i + 1 < chain.length; i++) chain[i].kids.push(chain[i + 1]);
  const top: any = { id: 0, kids: [], caught: chain.map(() => ({ id: "nope", kids: [chain[0]], caught: [] })) };
  for (const node of chain) node.parent = top;
  checks = 0;
  expect(Node.safeParse(top).success).toBe(true);
  expect(checks).toBeLessThan(40 * 3);
});

test("an async parse that suspends inside the cycle still parses the node again", async () => {
  const Pre: any = z.object({
    id: z.number(),
    next: z.preprocess(
      async (v) => v,
      z.lazy(() => Pre)
    ),
  });
  const Leaf: any = z.object({
    id: z.number().refine(async () => true),
    get next() {
      return Leaf;
    },
  });
  const Checked: any = z
    .object({
      id: z.any(),
      get next() {
        return Checked;
      },
    })
    .refine(async (v) => typeof v.id === "number");
  for (const N of [Pre, Leaf, Checked]) {
    expect((await z.object({ a: N.catch({ id: 0 }), b: N }).safeParseAsync(pair())).success).toBe(false);
    expect((await z.union([z.object({ a: N, b: N }), z.object({ b: N })]).safeParseAsync(pair())).success).toBe(false);
  }

  // x is itself an option's root, so its own check settles only after that option returns
  const { a: x, b: y } = pair();
  x.b = y;
  expect((await z.union([Checked, z.object({ b: Checked })]).safeParseAsync(x)).success).toBe(false);
});

test("a node failing in a union option the union stopped waiting for still counts", async () => {
  const Node: any = z.object({
    id: z.number(),
    get u() {
      return z.union([z.object({ p: Node, q: Node }), z.object({ q: Node })]).optional();
    },
    get c() {
      return Node.catch({ id: 0 }).optional();
    },
    back: z.preprocess(async (v) => v, z.lazy(() => Node).optional()),
  });
  // the second option of n's union passes at once, so the first, where bad fails, runs on with nothing awaiting it
  const bad: any = { id: "nope" };
  const ok: any = { id: 2, back: bad };
  bad.c = ok;
  const n: any = { id: 1 };
  n.u = { p: bad, q: n };
  const r = await z.union([z.object({ a: Node, b: Node }), z.object({ b: Node })]).safeParseAsync({ a: n, b: ok });
  expect(r.success).toBe(false);
});

test("a node a union's first option took for valid gets the option it matches", () => {
  const Kind: any = z.union([
    z.object({
      kind: z.literal("leaf"),
      get parent() {
        return Kind.optional();
      },
    }),
    z.object({
      kind: z.literal("branch"),
      get parent() {
        return Kind.optional();
      },
      get kids() {
        return z.array(Kind);
      },
    }),
  ]);
  const root: any = { kind: "branch", kids: [] };
  const mid: any = { kind: "branch", parent: root, kids: [] };
  root.kids.push(mid);
  mid.kids.push({ kind: "leaf", parent: mid });
  // parsed from the middle, root's kids reach mid while the leaf option is still parsing it
  const out = Kind.parse(mid);
  expect(out.parent.kids[0]).toBe(out);
  expect(out.kids[0].parent).toBe(out);
});

test("parsing again visits each node at most once per pass", () => {
  let parses = 0;
  const Caught = (): any => z.array(Node.catch({ id: 0 }));
  const Node: any = z.object({
    id: z.union([
      z.literal("m").transform(() => {
        parses++;
        return 1;
      }),
      z.number(),
    ]),
    get c() {
      return Caught().optional();
    },
    get kids() {
      return z.array(Node).optional();
    },
    get back() {
      return Caught().optional();
    },
  });
  // m sits under k nested failing ancestors and reaches every one of them
  const k = 200;
  const ancestors: any[] = Array.from({ length: k }, () => ({ id: "nope" }));
  const m = { id: "m", back: ancestors };
  ancestors.forEach((a, i) => {
    a.c = i + 1 < k ? [ancestors[i + 1]] : [];
    a.kids = [m];
  });
  expect(Node.safeParse(ancestors[0]).success).toBe(false);
  expect(parses).toBeLessThanOrEqual(4);
});

test("a chain of failures each hidden behind the last fails closed after three passes", () => {
  const Node: any = z.object({
    id: z.number(),
    get x() {
      return Node.optional();
    },
    get y() {
      return Node.catch({ id: 0 }).optional();
    },
  });
  // each level points back at the one before and catches the next, and is caught once more from the root, so each pass finds one more failure
  const chain = (k: number) => {
    const levels: any[] = Array.from({ length: k + 1 }, (_, i) => ({ id: i ? i : "nope" }));
    const shape: Record<string, any> = {};
    const input: Record<string, any> = {};
    for (let i = 0; i < k; i++) {
      levels[i].y = levels[i + 1];
      levels[i + 1].x = levels[i];
      shape[`a${i}`] = Node.catch({ id: 0 });
      input[`a${i}`] = levels[i];
    }
    shape.b = Node;
    input.b = levels[k];
    return z
      .object(shape)
      .safeParse(input)
      .error!.issues.map((iss) => [iss.message, iss.path.join(".")]);
  };
  expect(chain(3)).toEqual([["Invalid input: expected number, received string", "b.x.x.x.id"]]);
  expect(chain(4)).toEqual([["Invalid input", ""]]);
});

test("a union option that reuses an entry another option's failed node was taken for valid in parses again", async () => {
  const A: any = z.object({
    id: z.number(),
    get child() {
      return B;
    },
  });
  const B: any = z.object({
    get parent() {
      return A;
    },
  });
  const x: any = { id: "bad" };
  x.parent = x;
  x.child = x;
  const U = z.union([A, B]);
  expect(U.safeParse(x).success).toBe(false);
  expect((await U.safeParseAsync(x)).success).toBe(false);
});

test("an async parse with nothing left running picks the union option a sync parse does", async () => {
  const U: any = z.union([
    z.object({
      id: z.number(),
      get child() {
        return U.optional();
      },
    }),
    z.unknown(),
  ]);
  expect(await U.parseAsync({ id: 1, extra: 2 })).toEqual({ id: 1 });
});

test("a concurrent reference reports issues and runs checks and transforms as a sync parse does", async () => {
  const build = (slow: any) => {
    const Node: any = z
      .object({
        id: z.number(),
        slow,
        kids: z.array(z.lazy(() => Node)),
      })
      .refine((n: any) => n.id !== 0, { path: ["refined"] });
    return z.object({ a: Node, b: Node, c: Node.transform((n: any) => n.id) });
  };
  const paths = (r: any) => r.error.issues.map((iss: any) => iss.path);
  const bad = { id: 0, slow: "ok", kids: [{ id: "nope", slow: "ok", kids: [] }] };
  const input = { a: bad, b: bad, c: bad };

  const sync = build(z.string()).safeParse(input);
  const asynced = await build(z.string().refine(async () => true)).safeParseAsync(input);
  expect(paths(asynced)).toEqual(paths(sync));
  expect(paths(asynced)).toContainEqual(["b", "kids", 0, "id"]);

  const good = { id: 1, slow: "ok", kids: [] };
  const out: any = await build(z.string().refine(async () => true)).parseAsync({ a: good, b: good, c: good });
  expect(out.a).toBe(out.b);
  expect(out.c).toBe(1);
});

// every edge is reached only after an await, so nothing about the call stack marks a cycle
const AfterAwait: any = z.object({
  id: z.number(),
  next: z.preprocess(async (v) => v, z.array(z.lazy(() => AfterAwait))),
});
const graph = (edges: number[][]) => {
  const nodes: any[] = edges.map((_, id) => ({ id }));
  for (const [i, to] of edges.entries()) nodes[i].next = to.map((j) => nodes[j]);
  return nodes;
};

test("a cycle that closes after an await is a back-edge, not a wait", async () => {
  const [x] = graph([[0]]);
  const out: any = await AfterAwait.parseAsync(x);
  expect(out.next[0]).toBe(out);

  // the sibling option has to wait while the ancestor must not
  x.id = "nope";
  expect((await Either({ child: AfterAwait }).safeParseAsync({ child: x })).success).toBe(false);
});

test.each([
  ["each waits on the other", [[1], [0]]],
  ["around a ring", [[1], [2], [0]]],
  ["a node waited on twice, the first closing the loop", [[2], [2], [0]]],
  ["a node waiting twice, the first closing the loop", [[1, 2], [0], []]],
])("visits that would wait on each other resolve: %s", async (_, edges) => {
  const out: any = await z.array(AfterAwait).parseAsync(graph(edges));
  for (const [i, to] of edges.entries()) for (const [k, j] of to.entries()) expect(out[i].next[k]).toBe(out[j]);

  const bad = graph(edges);
  bad[0].id = "nope";
  expect((await Either({ all: z.array(AfterAwait) }).safeParseAsync({ all: bad })).success).toBe(false);
});

test("repeat references to a node a visit already waits on don't re-walk what waits above it", async () => {
  const n = 500;
  const y = { id: 0, next: [] };
  const x = { id: 1, next: Array(n).fill(y) };
  const wrappers = Array.from({ length: n }, () => ({ id: 2, next: [x] }));

  // counts Set.add, which the wait-cycle walk calls per visit; re-walking per reference reaches ~n²
  let added = 0;
  const { add } = Set.prototype;
  Set.prototype.add = function (this: Set<unknown>, value: unknown) {
    added++;
    return add.call(this, value);
  };
  try {
    expect((await z.array(AfterAwait).safeParseAsync([y, ...wrappers, x])).success).toBe(true);
  } finally {
    Set.prototype.add = add;
  }
  expect(added).toBeLessThan(n * 40);
});

test("an async encode does not swallow the issues of a shared node", async () => {
  const Codec = z.codec(z.string(), z.string(), { decode: async (s) => s, encode: async (s) => s });
  const Node: any = z.object({ id: z.number(), slow: Codec, kids: z.array(z.lazy(() => Node)) });
  const U = Either({ child: Node });

  expect((await z.safeEncodeAsync(U, { child: { id: "nope", slow: "x", kids: [] } } as any)).success).toBe(false);
  expect((await z.safeEncodeAsync(U, { child: { id: 1, slow: "x", kids: [] } } as any)).success).toBe(true);

  const cyclic: any = { id: 1, slow: "x", kids: [] };
  cyclic.kids.push(cyclic);
  const out: any = await z.encodeAsync(U, { child: cyclic } as any);
  expect(out.child.kids[0]).toBe(out.child);
});

test("a non-recursive schema still copies a shared reference twice", () => {
  const Leaf = z.object({ v: z.number() });
  const Pair = z.object({ a: Leaf, b: Leaf });

  const shared = { v: 1 };
  const result = Pair.parse({ a: shared, b: shared });

  expect(result.a).not.toBe(result.b);
  expect(result.a.v).toBe(1);
  expect(result.b.v).toBe(1);
});

test("a recursive schema shares one output node per input node", () => {
  const Node: any = z.object({
    v: z.number(),
    get kids() {
      return z.array(Node);
    },
  });

  const shared: any = { v: 1, kids: [] };
  const result = Node.parse({ v: 0, kids: [shared, shared] });

  expect(result.kids[0]).toBe(result.kids[1]);
});

test("sync and async agree on a shared reference", async () => {
  const build = (asyncCheck: boolean) => {
    const Node: any = z.object({
      v: asyncCheck ? z.number().refine(async (n: number) => n >= 0) : z.number(),
      get kids() {
        return z.array(Node);
      },
    });
    return Node;
  };

  const shared: any = { v: 1, kids: [] };
  const input = { v: 0, kids: [shared, shared] };

  const syncResult = build(false).parse(input);
  const asyncResult = await build(true).parseAsync(input);

  expect(syncResult.kids[0]).toBe(syncResult.kids[1]);
  expect(asyncResult.kids[0]).toBe(asyncResult.kids[1]);
});

test("a cycle through .readonly() keeps the node intact", () => {
  const Node: any = z.object({
    id: z.number(),
    get self() {
      return Node.readonly();
    },
  });

  const input: any = { id: 1 };
  input.self = input;

  // Freezing a node that is still being built would make its remaining keys fail to assign, silently, because generated code is not strict mode.
  const result = Node.parse(input);
  expect(Object.keys(result).sort()).toEqual(["id", "self"]);
  expect(result.self).toBe(result);
});

test("a cycle through z.intersection validates but does not mirror the graph", () => {
  const Node: any = z.object({
    id: z.number(),
    get self() {
      return z.intersection(Node, z.object({ id: z.number() }));
    },
  });

  const input: any = { id: 7 };
  input.self = input;

  // The merged value is built after both sides are parsed, so it cannot be the object a back-edge already resolved to. Values are right, the graph is not.
  const result = Node.parse(input);
  expect(result.id).toBe(7);
  expect(result.self.id).toBe(7);
  expect(result.self).not.toBe(result);
  expect(result.self.self).toBeUndefined();

  const bad: any = { id: "nope" };
  bad.self = bad;
  expect(Node.safeParse(bad).success).toBe(false);
});

test("z.intersection merges two different cyclic outputs into a cycle", async () => {
  const make = (): any => {
    const S: any = z.object({
      id: z.number(),
      get next() {
        return S.optional();
      },
    });
    return S;
  };
  const I = z.intersection(make(), make());

  const loop: any = { id: 1 };
  loop.next = loop;
  const ring: any[] = [{ id: 0 }, { id: 1 }, { id: 2 }];
  for (let i = 0; i < 3; i++) ring[i].next = ring[(i + 1) % 3];

  for (const parse of [(x: unknown) => I.parse(x), (x: unknown) => I.parseAsync(x)]) {
    const l: any = await parse(loop);
    expect(l).toEqual({ id: 1, next: l });
    expect(l.next).toBe(l);
    let r: any = await parse(ring[0]);
    const first = r;
    for (let i = 0; i < 3; i++, r = r.next) expect(r.id).toBe(i);
    expect(r).toBe(first);
  }

  // one left node meets a different right node on each lap, so the merge must key on the pair
  const A: any = z.object({
    get next() {
      return A;
    },
  });
  const B1: any = z.object({
    get next() {
      return B2;
    },
  });
  const B2: any = z.object({
    get next() {
      return B1;
    },
  });
  const out: any = z.intersection(A, B1).parse(loop);
  expect(out.next).not.toBe(out);
  expect(out.next.next).toBe(out);

  const bad: any = { id: 1, next: { id: "x" } };
  bad.next.next = bad;
  expect(I.safeParse(bad).success).toBe(false);
});

test("keeps two cycles and a shared node distinct in one input", () => {
  const Node: any = z.object({
    id: z.number(),
    get kids() {
      return z.array(Node);
    },
  });

  const shared: any = { id: 9, kids: [] };
  const root: any = { id: 0, kids: [shared, shared] };
  root.kids.push(root);

  const result = Node.parse(root);
  expect(result.kids[0]).toBe(result.kids[1]);
  expect(result.kids[2]).toBe(result);
});

test("closes a cycle through a Map key and a Set member", () => {
  const Keyed: any = z.object({
    id: z.number(),
    get keyed() {
      return z.map(Keyed, z.string());
    },
  });
  const k: any = { id: 1, keyed: new Map() };
  k.keyed.set(k, "v");
  const keyedOut = Keyed.parse(k);
  expect([...keyedOut.keyed.keys()][0]).toBe(keyedOut);

  const Peered: any = z.object({
    id: z.number(),
    get peers() {
      return z.set(Peered);
    },
  });
  const p: any = { id: 1, peers: new Set() };
  p.peers.add(p);
  const peeredOut = Peered.parse(p);
  expect([...peeredOut.peers][0]).toBe(peeredOut);
});

test("does not mutate the input, and tolerates a frozen one", () => {
  const Node: any = z.object({
    id: z.number(),
    get self() {
      return Node;
    },
  });

  const input: any = { id: 1 };
  input.self = input;
  Object.freeze(input);

  const result = Node.parse(input);
  expect(result).not.toBe(input);
  expect(result.self).toBe(result);
  expect(Reflect.ownKeys(input)).toEqual(["id", "self"]);
});

test("keys identity on the schema, not just the input", () => {
  const Node: any = z.object({
    id: z.number(),
    get self() {
      return Node.optional();
    },
  });
  const Partial: any = Node.partial();

  const input: any = { id: 1 };
  input.self = input;

  // `Partial` and `Node` are different schemas, so the root and the node its cycle points back to are different output objects. Same rule that lets one input node be validated against two schemas in mutual recursion.
  const result = Partial.parse(input);
  expect(result.self).not.toBe(result);
  expect(result.self.self).toBe(result.self);
  expect(result.id).toBe(1);
  expect(result.self.id).toBe(1);
});

test("keeps concurrent async parses of one schema independent", async () => {
  const Node: any = z.object({
    id: z.number().refine(async (n: number) => {
      await new Promise((r) => setTimeout(r, 5 + (n % 3)));
      return true;
    }),
    get self() {
      return Node;
    },
  });

  const make = (id: number) => {
    const o: any = { id };
    o.self = o;
    return o;
  };

  const [a, b, c] = await Promise.all([Node.parseAsync(make(1)), Node.parseAsync(make(2)), Node.parseAsync(make(3))]);

  expect([a.id, b.id, c.id]).toEqual([1, 2, 3]);
  expect(a.self).toBe(a);
  expect(b.self).toBe(b);
  expect(c.self).toBe(c);
});

test("runs checks once per reference, as it does without a cycle", () => {
  let calls = 0;
  const Node: any = z
    .object({
      id: z.number(),
      get kids() {
        return z.array(Node);
      },
    })
    .refine(() => {
      calls++;
      return true;
    });

  const shared: any = { id: 1, kids: [] };
  Node.parse({ id: 0, kids: [shared, shared] });

  // Memoization skips the container's parse, not the checks layered on it.
  expect(calls).toBe(3);
});

test("a schema wrapped at the root adds one node and no more", () => {
  const Node: any = z.object({
    id: z.number(),
    get self() {
      return Node.optional();
    },
  });

  const input: any = { id: 1 };
  input.self = input;

  // The root is keyed on the wrapper, everything under it on `Node`, so the graph closes one level down rather than at the root. It does not compound: stacking wrappers still yields exactly two nodes.
  const count = (root: any) => {
    const seen: any[] = [];
    let n = root;
    while (n && !seen.includes(n)) {
      seen.push(n);
      n = n.self;
    }
    return seen.length;
  };

  expect(count(Node.parse(input))).toBe(1);
  expect(count(Node.partial().parse(input))).toBe(2);
  expect(count(Node.partial().partial().parse(input))).toBe(2);
  expect(count(Node.extend({ extra: z.string().optional() }).parse(input))).toBe(2);
});

test("resolves a recursive reference once, however it is written", () => {
  // This is what bounds the above: core caches a shape getter and a lazy getter, so a getter returning a fresh clone still yields a finite schema graph rather than a new schema per node.
  let getterCalls = 0;
  const ViaGetter: any = z.object({
    id: z.number(),
    get self() {
      getterCalls++;
      return ViaGetter.partial();
    },
  });

  let lazyCalls = 0;
  const ViaLazy: any = z.object({
    id: z.number(),
    self: z.lazy(() => {
      lazyCalls++;
      return ViaLazy.partial();
    }),
  });

  const input: any = { id: 1 };
  input.self = input;

  expect(() => ViaGetter.parse(input)).not.toThrow();
  expect(() => ViaLazy.parse(input)).not.toThrow();
  expect(getterCalls).toBe(1);
  expect(lazyCalls).toBe(1);
});

// The second visitor of a shared node must not prefix onto the first visitor's path.
test.each([false, true])("prefixes a shared node's issues once per reference (jitless: %s)", (jitless) => {
  z.config({ jitless });
  try {
    const Node: any = z.object({
      name: z.string(),
      get left() {
        return z.optional(Node);
      },
      get right() {
        return z.optional(Node);
      },
    });

    const shared: any = { name: 123 };
    const result = Node.safeParse({ name: "root", left: shared, right: shared });

    expect(result.success).toBe(false);
    expect(result.error.issues.map((iss: any) => iss.path)).toEqual([
      ["left", "name"],
      ["right", "name"],
    ]);
  } finally {
    z.config({ jitless: false });
  }
});

test("the default memoizer is installed before the first container reads it", () => {
  // the delete manufactures the fresh-process state; a container with only getter keys then constructs no leaf before the config read
  delete z.config().memoizer;
  const Node: any = z.object({
    get self() {
      return Node;
    },
  });
  const input: any = {};
  input.self = input;
  const out = Node.parse(input);
  expect(out.self).toBe(out);
});

test("guards a transform built before any container", () => {
  // the guard attaches at construction, so a transform predating the first container must still get the default
  delete z.config().memoizer;
  const wrap = z.transform((value: any) => ({ wrapped: value }));
  const Inner: any = z.object({
    name: z.string(),
    get self() {
      return Wrapped;
    },
  });
  const Wrapped: any = z.pipe(Inner, wrap);

  const input: any = { name: "x" };
  input.self = input;

  expect(() => Wrapped.parse(input)).toThrow(/reference cycle/);
});

test("detects a cycle reachable only through a merged catchall", () => {
  const Cyclic: any = z.object({
    id: z.string(),
    get next() {
      return z.optional(Root);
    },
  });
  const Root: any = z.object({ tag: z.string() }).merge(z.object({}).catchall(Cyclic));

  const input: any = { tag: "root" };
  input.child = { id: "1", next: input };

  const out: any = Root.parse(input);
  expect(out.child.next).toBe(out);
});

// the per-type switch can only enumerate kinds Zod ships, so an unknown `def.type` falls back to scanning the def; without it a cycle through a third-party container overflows the stack
test("detects a cycle through a user-defined container type", () => {
  const MyBox: any = z.core.$constructor("MyBox", (inst: any, def: any) => {
    z.core.$ZodType.init(inst, def);
    inst._zod.parse = (payload: any, ctx: any) => {
      if (payload.value === null || typeof payload.value !== "object") return payload;
      const inner = def.inner._zod.run({ value: payload.value.v, issues: [] }, ctx);
      payload.value = { v: inner.value };
      return payload;
    };
  });

  const Node: any = z.object({
    id: z.string(),
    get boxed() {
      return z.optional(new MyBox({ type: "mybox", inner: z.lazy(() => Node) }));
    },
  });

  const input: any = { id: "1" };
  input.boxed = { v: input };

  const out: any = Node.parse(input);
  expect(out.boxed.v).toBe(out);
});

// #6526: a factory returns fresh instances, so the identity walk never revisits a node; it descends until the stack overflows unless it stops at the deferred edge
test("parses a factory-built recursive schema", () => {
  const Node = (): any =>
    z.object({
      id: z.number(),
      get kids() {
        return z.array(Node());
      },
    });

  const S = z.object({ root: Node() });
  const out = S.parse({ root: { id: 1, kids: [{ id: 2, kids: [] }] } });
  expect(out.root.kids[0].id).toBe(2);
  expect(S.safeParse({ root: { id: 1, kids: [{ id: "x", kids: [] }] } }).success).toBe(false);
});

test("parses a factory-built recursive discriminated union at the root and nested", () => {
  const Geometry = (): any =>
    z.discriminatedUnion("type", [
      z.object({ type: z.literal("Point"), coordinates: z.array(z.number()) }),
      z.looseObject({
        type: z.literal("GeometryCollection"),
        get geometries() {
          return z.array(Geometry());
        },
      }),
    ]);

  const collection = { type: "GeometryCollection", geometries: [{ type: "Point", coordinates: [1, 2] }] };
  expect(Geometry().parse(collection).geometries[0].coordinates).toEqual([1, 2]);
  expect(z.object({ g: Geometry() }).parse({ g: collection }).g.type).toBe("GeometryCollection");
});

test("the walk reports a cycle for a deferred edge instead of resolving it", () => {
  const Node = (): any =>
    z.object({
      get self() {
        return Node();
      },
    });
  expect(z.core.isRecursiveSchema(Node())).toBe(true);

  // conservative by design: a getter that closes no cycle is reported too, and pays only the memoizer it keeps
  const Leaf = z.object({ id: z.string() });
  const forward: any = z.object({
    get leaf() {
      return Leaf;
    },
  });
  expect(z.core.isRecursiveSchema(forward)).toBe(true);

  // a lazy is followed one hop, which is what lets z.compile see past it; past that hop it is deferred like any other edge
  expect(z.core.isRecursiveSchema(z.lazy(() => Leaf) as any)).toBe(false);
  expect(z.core.isRecursiveSchema(z.lazy(() => z.lazy(() => Leaf)) as any)).toBe(true);
});

// the builders answer `shape` from an accessor that resolves the source's getters, so the walk has to reach the source schema itself
test("parses a factory-built recursive schema through every object builder", () => {
  const wraps: [string, (base: () => any) => any][] = [
    ["extend", (b) => b().extend({ x: z.string() })],
    ["safeExtend", (b) => b().safeExtend({ x: z.string() })],
    ["merge", (b) => z.object({ x: z.string() }).merge(b())],
    ["partial", (b) => b().partial()],
    ["required", (b) => b().required()],
    ["pick", (b) => b().pick({ self: true })],
    ["omit", (b) => b().omit({ y: true })],
    ["chained", (b) => b().extend({ x: z.string() }).partial()],
    // rebuilds the def without touching the shape, so the clone carries the source's accessor rather than a shape of its own
    ["strict", (b) => b().extend({ x: z.string() }).strict()],
    ["catchall", (b) => b().extend({ x: z.string() }).catchall(z.unknown())],
    ["meta", (b) => b().extend({ x: z.string() }).meta({ id: "node" })],
  ];

  for (const [name, wrap] of wraps) {
    const Node = (): any =>
      wrap(() =>
        z.object({
          y: z.string(),
          get self() {
            return z.optional(Node());
          },
        })
      );
    const S = z.object({ r: Node() });
    for (const attempt of ["first", "second"]) {
      expect(() => S.safeParse({ r: { y: "s", x: "s" } }), `${name} (${attempt} parse)`).not.toThrow();
    }
  }
});

test("an ordinary builder stays exact, so it still compiles", () => {
  const plain = z.object({ a: z.string(), b: z.number() });
  const derived: [string, any][] = [
    ["extend", plain.extend({ c: z.boolean() })],
    ["merge", plain.merge(z.object({ d: z.string() }))],
    ["partial", plain.partial()],
    ["required", plain.partial().required()],
    ["pick", plain.pick({ a: true })],
    ["omit", plain.omit({ a: true })],
    ["strict", plain.extend({ c: z.boolean() }).strict()],
    ["catchall", plain.extend({ c: z.boolean() }).catchall(z.unknown())],
    ["meta", plain.extend({ c: z.boolean() }).meta({ id: "plain" })],
  ];
  for (const [name, schema] of derived) {
    expect(z.core.isRecursiveSchema(schema), name).toBe(false);
    expect(() => z.compile(schema, { strict: true }), name).not.toThrow();
  }
});

// a derived shape mirrors its source's descriptors, so dropping or overwriting the key that carries the cycle leaves nothing deferred and the walk is exact before anything parses
test("a builder that drops the recursive key ends up exact", () => {
  const Node: any = z.object({
    id: z.number(),
    get self() {
      return z.optional(Node);
    },
  });

  const derived: [string, any, any][] = [
    ["omit", Node.omit({ self: true }), { id: 1 }],
    ["pick", Node.pick({ id: true }), { id: 1 }],
    ["extend overwrites it", Node.extend({ self: z.string() }), { id: 1, self: "x" }],
  ];
  for (const [name, schema, input] of derived) {
    expect(z.core.isRecursiveSchema(schema), name).toBe(false);
    expect(() => z.compile(schema, { strict: true }), name).not.toThrow();
    expect(schema.parse(input), name).toEqual(input);
  }

  // the branch that stays is still found
  const kept = Node.extend({ x: z.string() });
  expect(z.core.isRecursiveSchema(kept)).toBe(true);
});

// resolving a lazy runs user code, which can re-enter the walk; a walk that kept its certainty outside its own frames would have the inner one clobber the outer
test("a nested walk can't corrupt the one that resolved into it", () => {
  const Node: any = z.object({
    id: z.number(),
    self: z.lazy(() => {
      z.compile(z.string(), { strict: true });
      return z.optional(Node);
    }),
  });

  const omitted = Node.omit({ self: true });
  // exact before anything parses: the mirrored shape kept only `id`, so nothing here is deferred
  expect(z.core.isRecursiveSchema(omitted)).toBe(false);
  omitted.parse({ id: 1 });
  expect(z.core.isRecursiveSchema(omitted)).toBe(false);
  expect(() => z.compile(omitted, { strict: true })).not.toThrow();

  const shared = { id: 1 };
  const out: any = z.object({ a: omitted, b: omitted }).parse({ a: shared, b: shared });
  expect(out.a).not.toBe(out.b);
  expect(z.core.isRecursiveSchema(Node)).toBe(true);
});

test("detects a cycle that closes through a builder", () => {
  const Node: any = z
    .object({
      id: z.number(),
      get self() {
        return z.optional(Node);
      },
    })
    .extend({ x: z.string() });

  const input: any = { id: 1, x: "s" };
  input.self = input;
  const out = Node.parse(input);
  expect(out.self).toBe(out);
});

test("a deferred edge stops being assumed a cycle once the graph resolves", () => {
  const Leaf = z.object({ n: z.number() });
  const Forward: any = z.object({
    get a() {
      return Leaf;
    },
  });
  expect(z.core.isRecursiveSchema(Forward)).toBe(true);
  Forward.parse({ a: { n: 1 } });
  // the parse resolved the getter, so the walk can follow it and drop the assumption
  expect(z.core.isRecursiveSchema(Forward)).toBe(false);

  // a factory hands back a fresh subtree every time, so no parse ever resolves it into a finite graph
  const Node = (): any =>
    z.object({
      get kids() {
        return z.array(Node());
      },
    });
  const Generated = Node();
  expect(z.core.isRecursiveSchema(Generated)).toBe(true);
  Generated.parse({ kids: [] });
  expect(z.core.isRecursiveSchema(Generated)).toBe(true);

  // a lazy that closes a real cycle stays recursive however often it resolves
  const Cyclic: any = z.object({ id: z.number(), self: z.lazy(() => z.optional(Cyclic)) });
  Cyclic.parse({ id: 1 });
  expect(z.core.isRecursiveSchema(Cyclic)).toBe(true);
});

// `z.object` resolves its shape by spread, so a non-enumerable key is no part of it
test("a non-enumerable key does not count for z.object", () => {
  const object = (enumerable: boolean) => {
    const shape: Record<string, any> = { id: z.number() };
    const O: any = z.object(shape);
    Object.defineProperty(shape, "next", { value: z.lazy(() => z.optional(O)), enumerable, configurable: true });
    return O;
  };
  expect(z.core.isRecursiveSchema(object(true))).toBe(true);
  // the spread drops it, so nothing can ever parse it
  expect(z.core.isRecursiveSchema(object(false))).toBe(false);
});

test("the walk stays exact where nothing is deferred", () => {
  let deep: any = z.string();
  for (let i = 0; i < 300; i++) deep = z.object({ v: deep });
  expect(z.core.isRecursiveSchema(deep)).toBe(false);
});

test("parses a factory-built recursive schema through z.lazy", () => {
  const Node = (): any =>
    z.object({
      id: z.number(),
      child: z.lazy(() => z.optional(Node())),
    });

  const out = z.object({ root: Node() }).parse({ root: { id: 1, child: { id: 2, child: undefined } } });
  expect(out.root.child.id).toBe(2);
});

test.each([
  ["parse", z.number()],
  ["parseAsync", z.number().refine(async () => true)],
])("a finished %s pins nothing on the schema", async (method, id) => {
  // es2020 is the target, and its lib predates WeakRef
  type Weak<T extends object> = { deref(): T | undefined };
  const { WeakRef: Weak } = globalThis as unknown as { WeakRef: new <T extends object>(target: T) => Weak<T> };
  // vitest carries no --expose-gc, so reach the collector the way node's own tests do
  v8.setFlagsFromString("--expose-gc");
  const gc = vm.runInNewContext("gc") as () => void;

  const Node: any = z.object({
    id,
    get next() {
      return z.optional(Node);
    },
  });

  const refs = await (async (): Promise<Weak<object>[]> => {
    const input = { id: 1, next: { id: 2, next: undefined } };
    return [new Weak(input), new Weak(await Node[method](input))];
  })();

  for (let attempt = 0; attempt < 10 && refs.some((ref) => ref.deref()); attempt++) {
    // the input stays on the stack until a macrotask boundary
    await new Promise((resolve) => setTimeout(resolve, 0));
    gc();
  }

  expect(refs.map((ref) => ref.deref())).toEqual([undefined, undefined]);
});

test("a repeat visit reports the first visit's issues at its own path", async () => {
  const Node: any = z.object({
    v: z.number(),
    get kids() {
      return z.array(Node);
    },
  });
  const leaf = { v: "y", kids: [] };
  const shared = { v: "x", kids: [leaf, leaf] };
  const cyclic: any = { v: "z", kids: [] };
  cyclic.kids.push(cyclic);
  const input = { v: 0, kids: [shared, shared, cyclic, cyclic] };

  const paths = [
    ["kids", 0, "v"],
    ["kids", 0, "kids", 0, "v"],
    ["kids", 0, "kids", 1, "v"],
    ["kids", 1, "v"],
    ["kids", 1, "kids", 0, "v"],
    ["kids", 1, "kids", 1, "v"],
    ["kids", 2, "v"],
    ["kids", 3, "v"],
  ];
  for (const r of [Node.safeParse(input), Node.safeParse(input, { jitless: true }), await Node.safeParseAsync(input)]) {
    expect(r.error!.issues.map((iss: z.core.$ZodIssue) => iss.path)).toEqual(paths);
  }
});

test("a union option that re-visits a child reports all of its issues", () => {
  const Base: any = z.object({
    name: z.string().min(1),
    get children() {
      return z.array(Item);
    },
  });
  const Item: any = z.union([Base.extend({ kind: z.literal("folder") }), Base.extend({ kind: z.literal("file") })]);
  const input = {
    kind: "file",
    name: "f",
    children: Array.from({ length: 120 }, () => ({ kind: "file", name: "", children: [] })),
  };
  expect(Item.safeParse(input).error!.issues.length).toBe(120);
});

test("union options that re-run one child report its issues as the first run did", () => {
  const U: any = z.union([
    z.object({
      kind: z.literal("a"),
      x: z.string().refine((s) => s.length > 1, "short"),
      get child() {
        return U.optional();
      },
    }),
    z.object({
      kind: z.literal("b"),
      y: z.number(),
      get child() {
        return U.optional();
      },
    }),
  ]);
  // only the second option matches, so the child's issues it forwards are the repeat ones
  expect(U.safeParse({ kind: "b", y: 1, child: { kind: "a", x: "z" } }).error!.issues).toEqual([
    { code: "custom", path: ["child", "x"], message: "short" },
  ]);

  // both options report the re-run child the same way, so it is reported once beside the union
  const [own, child] = U.safeParse({ kind: "a", x: "q", child: { kind: "b", y: "no" } }).error!.issues as any;
  const paths = (iss: any) => iss.errors.map((o: any) => o.map((i: any) => i.path));
  expect(paths(own)).toEqual([[["x"]], [["kind"], ["y"]]]);
  expect(child.path).toEqual(["child"]);
  expect(paths(child)).toEqual([[["kind"], ["x"]], [["y"]]]);

  // an issue with no path yet stays without one, though the first visit's copy has gained one since
  const X: any = z.strictObject({
    get self() {
      return X.optional();
    },
  });
  const seen: unknown[] = [];
  const w = { extra: 1 };
  const r = z.object({ a: X, b: z.union([X, X.readonly()]) }).safeParse(
    { a: w, b: w },
    {
      error: (iss) => {
        if (iss.code === "unrecognized_keys") seen.push(iss.path);
        return undefined;
      },
    }
  );
  expect(r.error!.issues.map((iss) => iss.path)).toEqual([["a"], ["b"]]);
  expect(seen).toEqual([undefined, undefined, ["a"]]);
});

test("a deep failure holds memory in proportion to its issues, not its depth", () => {
  v8.setFlagsFromString("--expose-gc");
  const gc = vm.runInNewContext("gc") as () => void;
  const used = () => v8.getHeapStatistics().used_heap_size;

  const T: any = z.lazy(() => z.object({ next: T.optional(), vals: z.array(z.number()).optional() }));
  let base = 0;
  let held = 0;
  // runs while every node's cached result is still reachable
  const Probe = T.refine(
    () => {
      gc();
      held = used() - base;
      return true;
    },
    { when: () => true }
  );
  const measure = (depth: number) => {
    let input: any = { vals: Array(1000).fill("x") };
    for (let i = 0; i < depth; i++) input = { next: input };
    gc();
    base = used();
    expect(Probe.safeParse(input).success).toBe(false);
    return held;
  };

  // the error grows linearly with depth here, so a cache copying it per level grows quadratically
  const small = measure(25);
  expect(measure(200) / small).toBeLessThan(16);
});

test("a nested parse that throws inside a check leaves the outer parse's entries intact", () => {
  const Boom: any = z.object({
    s: z.string().transform((s) => JSON.parse(s)),
    get kids() {
      return z.array(Boom);
    },
  });
  const Node: any = z.object({
    id: z.number(),
    probe: z.any().refine(() => {
      try {
        Boom.parse({ s: "{", kids: [] });
      } catch {}
      return true;
    }),
    get kids() {
      return z.array(Node);
    },
  });
  // the catch drops a's issues, so only b's reuse of the shared node can report them
  const shared = { id: "nope", probe: 1, kids: [] };
  expect(
    z.object({ a: Node.catch({ id: 0, probe: 1, kids: [] }), b: Node }).safeParse({ a: shared, b: shared }).success
  ).toBe(false);
});

test("a parse that throws retains nothing it built", async () => {
  // es2020 is the target, and its lib predates WeakRef
  const { WeakRef: Weak } = globalThis as unknown as {
    WeakRef: new <T extends object>(target: T) => { deref(): T | undefined };
  };
  v8.setFlagsFromString("--expose-gc");
  const gc = vm.runInNewContext("gc") as () => void;
  let ref: { deref(): object | undefined } | undefined;
  const Node: any = z.object({
    token: z.any().transform(() => {
      const token = {};
      ref = new Weak(token);
      return token;
    }),
    bad: z.any().transform(() => {
      throw new Error("boom");
    }),
    get kids() {
      return z.array(Node);
    },
  });
  expect(() => Node.parse({ token: 1, bad: 1, kids: [] })).toThrow("boom");
  for (let attempt = 0; attempt < 10 && ref!.deref(); attempt++) {
    // a weak target survives until the job that created it ends
    await new Promise((resolve) => setTimeout(resolve, 0));
    gc();
  }
  expect(ref!.deref()).toBeUndefined();
});
