import { expect, expectTypeOf, test } from "vitest";

import * as z from "zod/v4";

test("function parsing", () => {
  const schema = z.union([z.string().refine(() => false), z.number().refine(() => false)]);
  const result = schema.safeParse("asdf");
  expect(result.success).toEqual(false);
});

test("union 2", () => {
  const result = z.union([z.number(), z.string().refine(() => false)]).safeParse("a");
  expect(result.success).toEqual(false);
});

test("return valid over invalid", () => {
  const schema = z.union([
    z.object({
      email: z.string().email(),
    }),
    z.string(),
  ]);
  expect(schema.parse("asdf")).toEqual("asdf");
  expect(schema.parse({ email: "asdlkjf@lkajsdf.com" })).toEqual({
    email: "asdlkjf@lkajsdf.com",
  });
});

test("return errors from both union arms", () => {
  const result = z.union([z.number(), z.boolean()]).safeParse("a");
  expect(result.success).toEqual(false);
  if (!result.success) {
    expect(result.error.issues).toMatchInlineSnapshot(`
      [
        {
          "code": "invalid_union",
          "errors": [
            [
              {
                "code": "invalid_type",
                "expected": "number",
                "message": "Invalid input: expected number, received string",
                "path": [],
              },
            ],
            [
              {
                "code": "invalid_type",
                "expected": "boolean",
                "message": "Invalid input: expected boolean, received string",
                "path": [],
              },
            ],
          ],
          "message": "Invalid input",
          "path": [],
        },
      ]
    `);
  }
});

test("options getter", async () => {
  const union = z.union([z.string(), z.number()]);
  union.options[0].parse("asdf");
  union.options[1].parse(1234);
  await union.options[0].parseAsync("asdf");
  await union.options[1].parseAsync(1234);
});

test("readonly union", async () => {
  const options = [z.string(), z.number()] as const;
  const union = z.union(options);
  union.parse("asdf");
  union.parse(12);
});

test("union inferred types", () => {
  const test = z.object({}).or(z.array(z.object({})));

  type Test = z.output<typeof test>; // <— any
  expectTypeOf<Test>().toEqualTypeOf<Record<string, never> | Array<Record<string, never>>>();
});

test("union values", () => {
  const schema = z.union([z.literal("a"), z.literal("b"), z.literal("c")]);

  expect(schema._zod.values).toMatchInlineSnapshot(`
    Set {
      "a",
      "b",
      "c",
    }
  `);
});

test("non-aborted errors", () => {
  const zItemTest = z.union([
    z.object({
      date: z.number(),
      startDate: z.optional(z.null()),
      endDate: z.optional(z.null()),
    }),
    z
      .object({
        date: z.optional(z.null()),
        startDate: z.number(),
        endDate: z.number(),
      })
      .refine((data) => data.startDate !== data.endDate, {
        error: "startDate and endDate must be different",
        path: ["endDate"],
      }),
  ]);

  const res = zItemTest.safeParse({
    date: null,
    startDate: 1,
    endDate: 1,
  });

  expect(res).toMatchInlineSnapshot(`
    {
      "error": [ZodError: [
      {
        "code": "custom",
        "path": [
          "endDate"
        ],
        "message": "startDate and endDate must be different"
      }
    ]],
      "success": false,
    }
  `);
});

test("surface continuable errors only if they exist", () => {
  const schema = z.union([z.boolean(), z.uuid(), z.jwt()]);

  expect(schema.safeParse("asdf")).toMatchInlineSnapshot(`
    {
      "error": [ZodError: [
      {
        "code": "invalid_union",
        "errors": [
          [
            {
              "expected": "boolean",
              "code": "invalid_type",
              "path": [],
              "message": "Invalid input: expected boolean, received string"
            }
          ],
          [
            {
              "origin": "string",
              "code": "invalid_format",
              "format": "uuid",
              "pattern": "/^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/",
              "path": [],
              "message": "Invalid UUID"
            }
          ],
          [
            {
              "code": "invalid_format",
              "format": "jwt",
              "path": [],
              "message": "Invalid JWT"
            }
          ]
        ],
        "path": [],
        "message": "Invalid input"
      }
    ]],
      "success": false,
    }
  `);
});

test("surface an option a check stopped when none can continue", () => {
  // the size cap aborts before parsing elements
  const schema = z.union([z.array(z.string()).max(2), z.string()]);
  expect(schema.safeParse(["a", "b", "c"]).error!.issues).toMatchObject([
    { code: "too_big", origin: "array", path: [] },
  ]);
  expect(z.union([z.int(), z.number().max(5)]).safeParse(7.5).error!.issues).toMatchObject([{ code: "too_big" }]);
  const both = z.union([z.array(z.string()).max(2), z.array(z.number()).max(1)]);
  expect(both.safeParse(["a", "b", "c"]).error!.issues).toMatchObject([{ code: "invalid_union" }]);
});

test("surface an option a size cap stopped on encode", () => {
  const over = ["a", "b", "c"];
  const tooBig = [{ code: "too_big", path: [] }];
  const encode = (option: z.ZodType, input: unknown) =>
    z.safeEncode(z.union([option, z.string()]), input as any).error!.issues;

  expect(encode(z.array(z.string()).max(2), over)).toMatchObject(tooBig);
  expect(
    encode(
      z
        .array(z.string())
        .refine(() => true)
        .max(2),
      over
    )
  ).toMatchObject(tooBig);
  expect(encode(z.set(z.string()).max(2), new Set(over))).toMatchObject(tooBig);
  expect(encode(z.map(z.string(), z.string()).max(0), new Map([["a", "b"]]))).toMatchObject(tooBig);
  // a container check runs its own first pass around the cap below it
  expect(
    encode(
      z.object({ l: z.array(z.string()).max(2) }).refine(() => true),
      { l: over }
    )
  ).toMatchObject([{ code: "too_big", path: ["l"] }]);

  // a type failure beside the cap, or a second capped option, still gives invalid_union
  expect(
    encode(
      z.object({ a: z.string(), l: z.array(z.string()).max(2) }).refine(() => true),
      { a: 1, l: over }
    )
  ).toMatchObject([{ code: "invalid_union" }]);
  const both = z.union([z.array(z.string()).max(2), z.array(z.number()).max(1)]);
  expect(z.safeEncode(both, over).error!.issues).toMatchObject([{ code: "invalid_union" }]);
});

// z.xor() tests
test("z.xor() - exactly one match succeeds", () => {
  const schema = z.xor([z.string(), z.number()]);
  expect(schema.parse("hello")).toBe("hello");
  expect(schema.parse(42)).toBe(42);
});

test("z.xor() - zero matches fails", () => {
  const schema = z.xor([z.string(), z.number()]);
  const result = schema.safeParse(true);
  expect(result.success).toBe(false);
});

test("z.xor() - multiple matches fails", () => {
  const schema = z.xor([z.string(), z.any()]);
  const result = schema.safeParse("hello");
  expect(result.success).toBe(false);
  if (!result.success) {
    expect(result.error.issues).toMatchInlineSnapshot(`
      [
        {
          "code": "invalid_union",
          "errors": [],
          "inclusive": false,
          "matches": [
            0,
            1,
          ],
          "message": "Invalid input: more than one option matched",
          "path": [],
        },
      ]
    `);
  }
});

test("z.xor() - multiple matches reports every matching option", () => {
  // non-strict objects strip unknown keys, so both branches accept the extra key
  const name = z.object({ name: z.string() });
  const version = name.extend({ version: z.string() });
  const result = z.xor([name, version, z.unknown()]).safeParse({ name: "windows", version: "10" });
  expect(result.success).toBe(false);
  if (!result.success) {
    const issue = result.error.issues[0] as z.core.$ZodIssueInvalidUnion;
    expect(issue.inclusive).toBe(false);
    expect((issue as Extract<typeof issue, { inclusive: false }>).matches).toEqual([0, 1, 2]);
    expect(issue.message).toBe("Invalid input: more than one option matched");
  }
});

test("z.xor() - zero matches keeps the per-option errors", () => {
  const result = z.xor([z.string(), z.number()]).safeParse(true);
  expect(result.success).toBe(false);
  if (!result.success) {
    const issue = result.error.issues[0] as z.core.$ZodIssueInvalidUnion;
    expect(issue.errors).toHaveLength(2);
    expect(issue.message).toBe("Invalid input");
  }
});

test("z.xor() with custom error message", () => {
  const schema = z.xor([z.string(), z.number()], "Expected exactly one of string or number");
  const result = schema.safeParse(true);
  expect(result.success).toBe(false);
  if (!result.success) {
    expect(result.error.issues[0].message).toBe("Expected exactly one of string or number");
  }
});

test("z.xor() type inference", () => {
  const schema = z.xor([z.string(), z.number(), z.boolean()]);
  type Result = z.infer<typeof schema>;
  expectTypeOf<Result>().toEqualTypeOf<string | number | boolean>();
});

test("z.union([]) constructs and rejects all input", () => {
  const schema = z.union([]);
  expectTypeOf<z.infer<typeof schema>>().toEqualTypeOf<never>();
  const result = schema.safeParse("anything");
  expect(result.success).toEqual(false);
  if (!result.success) {
    expect(result.error.issues).toMatchInlineSnapshot(`
      [
        {
          "code": "invalid_union",
          "errors": [],
          "message": "Invalid input",
          "path": [],
        },
      ]
    `);
  }
});

test("z.xor([]) constructs and rejects all input", () => {
  const schema = z.xor([]);
  expectTypeOf<z.infer<typeof schema>>().toEqualTypeOf<never>();
  const result = schema.safeParse("anything");
  expect(result.success).toEqual(false);
  if (!result.success) {
    expect(result.error.issues).toMatchInlineSnapshot(`
      [
        {
          "code": "invalid_union",
          "errors": [],
          "message": "Invalid input",
          "path": [],
        },
      ]
    `);
  }
});

test("z.discriminatedUnion with empty options constructs and rejects", () => {
  const schema = z.discriminatedUnion("type", [] as any);
  const nonObject = schema.safeParse("nope");
  expect(nonObject.success).toEqual(false);
  if (!nonObject.success) {
    expect(nonObject.error.issues[0].code).toBe("invalid_type");
  }
  const obj = schema.safeParse({ type: "x" });
  expect(obj.success).toEqual(false);
  if (!obj.success) {
    expect(obj.error.issues[0].code).toBe("invalid_union");
    expect((obj.error.issues[0] as any).errors).toEqual([]);
    expect((obj.error.issues[0] as any).options).toEqual([]);
  }
});

test("an issue every option reports is reported once, beside the union", () => {
  const schema = z.union([
    z.object({ a: z.string(), t: z.literal("x") }),
    z.object({ a: z.string(), t: z.literal("y") }),
    z.object({ a: z.string({ error: "own message" }), t: z.literal("z") }),
  ]);
  const paths = (r: any) =>
    r.error.issues.map((iss: any) => [iss.path, iss.errors?.map((o: any) => o.map((i: any) => i.path))]);

  // the third option words its `a` issue differently, so only `t` is left per option
  expect(paths(schema.safeParse({ a: 1, t: "w" }))).toEqual([
    [
      [],
      [
        [["a"], ["t"]],
        [["a"], ["t"]],
        [["a"], ["t"]],
      ],
    ],
  ]);
  expect(paths(z.union(schema.options.slice(0, 2)).safeParse({ a: 1, t: "w" }))).toEqual([
    [[], [[["t"]], [["t"]]]],
    [["a"], undefined],
  ]);

  // an option with nothing else left still fails inside the union
  expect(paths(z.union(schema.options.slice(0, 2)).safeParse({ a: 1, t: "x" }))).toEqual([
    [[], [[], [["t"]]]],
    [["a"], undefined],
  ]);
});

test("a union whose options share every issue still fails as a union", () => {
  const twice = z.union([z.coerce.number().min(5), z.coerce.number().min(5).int()]);

  // a parent check never sees the raw input
  const refined = z.object({ u: twice }).refine((o) => o.u.toFixed(0) !== "");
  expect(refined.safeParse({ u: "3" }).error!.issues.map((iss) => [iss.code, iss.path])).toEqual([
    ["invalid_union", ["u"]],
  ]);

  expect(
    z
      .union([z.object({ t: z.literal("a") }), z.object({ t: z.literal("b") })], { error: "Pick a shape" })
      .safeParse(null).error!.issues[0]
  ).toMatchObject({ code: "invalid_union", message: "Pick a shape" });

  const many = z.union([z.array(z.string()), z.array(z.string()).min(0)]).safeParse(Array(125_000).fill(0));
  expect(many.error!.issues.length).toBe(125_001);
  expect((many.error!.issues[0] as any).errors).toEqual([[], []]);
});

test("an issue hoisted beside a union is a diagnostic, finalized once", () => {
  // an option's explicit abort doesn't ride on the hoisted copy, whatever the option order
  const hard = z.object({ x: z.string().refine(() => false, { abort: true }) });
  const soft = z.object({ x: z.string().refine(() => false) });
  const runs = [
    [soft, soft, hard],
    [hard, soft, soft],
  ].map((options) => {
    let n = 0;
    z.union(options)
      .refine(() => ++n > 0, { when: () => true })
      .safeParse({ x: "a" });
    return n;
  });
  expect(runs).toEqual([1, 1]);

  // an error map's empty message is kept, and the map sees the issue's schema
  const seen: unknown[] = [];
  const empty = z.object({ x: z.string({ error: () => "" }) });
  const r = z.union([empty, empty]).safeParse({ x: 1 }, { error: (iss) => void seen.push(iss.inst) });
  expect(z.treeifyError(r.error!).properties!.x!.errors).toEqual([""]);
  expect(seen.every(Boolean)).toBe(true);

  // the union's own map sees every option's issues, before any are hoisted
  const b = z.object({ x: z.string() });
  const first = z.union([b, b], { error: (iss) => (iss as any).errors[0][0].message });
  expect(first.safeParse({ x: 1 }).error!.issues[0]!.message).toBe("Invalid input: expected string, received number");

  // each issue pairs with one in every other option
  const twice = z.object({ x: z.string().min(3).min(3) });
  const once = z.object({ x: z.string().min(3) });
  for (const [options, own] of [
    [
      [twice, once],
      [1, 0],
    ],
    [
      [once, twice],
      [0, 1],
    ],
  ] as const) {
    const issues = z.union(options).safeParse({ x: "a" }).error!.issues as any[];
    expect([issues.length, issues[0].errors.map((o: any) => o.length)]).toEqual([2, own]);
  }
});

test("a union's issue stays raw until the parse finalizes it", () => {
  // its map sees the path the parent gave it
  const pathed = z.union([z.string(), z.number()], { error: (iss) => iss.path?.join(".") });
  expect(z.object({ a: pathed }).safeParse({ a: null }).error!.issues[0]!.message).toBe("a");

  // a catch sees the raw input, and a discarded failure never reaches the map
  expect(
    z
      .union([z.string(), z.number()])
      .catch((c) => (c.issues[0]!.input === null ? "null" : "other"))
      .parse(null)
  ).toBe("null");
  let calls = 0;
  const counted = z.union([z.string(), z.number()], { error: () => void calls++ });
  expect(z.union([counted, z.null()]).safeParse(null).success).toBe(true);
  expect(calls).toBe(0);

  // a public issue pushed back in is copied afresh
  const issue = z.union([z.string(), z.number()]).safeParse(null, { reportInput: true }).error!.issues[0]!;
  const again = z
    .string()
    .check((ctx) => void ctx.issues.push(issue as any))
    .safeParse("other").error!.issues;
  expect(again[0]).not.toBe(issue);
  expect(() => structuredClone(again)).not.toThrow();

  // a repeat visit replays the raw issues, so an empty message survives it, on the union and on a hoisted child
  const repeated = (u: z.ZodType, value: unknown) => {
    const node: any = z.object({
      u,
      get next() {
        return node.optional();
      },
    });
    const x = { u: value };
    return z
      .array(node)
      .safeParse([x, x])
      .error!.issues.map((iss) => [iss.path.join("."), iss.message]);
  };
  expect(repeated(z.union([z.string(), z.number()], { error: () => "" }), null)).toEqual([
    ["0.u", ""],
    ["1.u", ""],
  ]);
  const b = z.object({ x: z.string({ error: () => "" }) });
  expect(repeated(z.union([b, b]), { x: 1 }).filter(([path]) => path.endsWith("x"))).toEqual([
    ["0.u.x", ""],
    ["1.u.x", ""],
  ]);
});

test("a union of strict objects inside an intersection rejects input neither option accepts", () => {
  const options = [
    z.strictObject({ a: z.coerce.number(), x: z.string().optional() }),
    z.strictObject({ a: z.coerce.number(), y: z.string().optional() }),
  ] as const;
  const u = z.union(options);
  const b = z.object({ b: z.string() });
  const input = { a: "1", b: "2" };
  for (const schema of [
    z.intersection(u, b),
    z.intersection(b, u),
    z.intersection(z.intersection(u, b), z.object({})),
    z.intersection(z.xor(options), b),
    z.intersection(z.union([u, z.strictObject({ a: z.string(), z: z.number() })]), b),
  ]) {
    expect(schema.safeParse(input).success).toBe(false);
    expect(z.object({ k: schema }).safeParse({ k: input }).success).toBe(false);
  }

  // a check gated with `when` on the intersection never sees an unmerged value
  const twice = z.union([z.object({ x: z.string() }), z.object({ x: z.string() })]);
  const named = z
    .intersection(twice, z.object({ name: z.string().default("ok") }))
    .refine((a) => a.name.length > 0, { when: () => true });
  expect(named.safeParse({ x: 1 }).error!.issues[0]!.code).toBe("invalid_union");

  // a key rejection both options share stays with them, so the intersection doesn't reconcile it away
  const record = z.record(z.string().startsWith("x"), z.number());
  const keyed = z.intersection(z.union([record, record]), z.object({ y: z.number() })).safeParse({ y: 1 });
  expect((keyed.error!.issues[0] as any).errors.map((o: any) => o.map((iss: any) => [iss.code, iss.path]))).toEqual([
    [["invalid_key", ["y"]]],
    [["invalid_key", ["y"]]],
  ]);
});

test("a recursive union reports a failing chain in linear size", () => {
  const U: any = z.union([
    z.object({
      kind: z.literal("a"),
      get child() {
        return U.optional();
      },
    }),
    z.object({
      kind: z.literal("b"),
      get child() {
        return U.optional();
      },
    }),
  ]);
  let input: any = { kind: "c" };
  for (let i = 0; i < 40; i++) input = { kind: "c", child: input };
  const { error } = U.safeParse(input);
  expect(error.issues.length).toBe(41);
  expect(error.issues[40].path.length).toBe(40);
  expect(error.message.length).toBeLessThan(100_000);

  // 348 bytes of JSON
  let small: any = { kind: "c" };
  for (let i = 0; i < 16; i++) small = { kind: "c", child: small };
  expect(JSON.stringify(small).length).toBe(348);
  expect(JSON.stringify(U.safeParse(small).error.issues).length).toBeLessThan(30_000);
});
