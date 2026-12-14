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

test("a recursive union reports the child every option re-parses once, beside it", async () => {
  const U: any = z.union(
    ["a", "b"].map((kind) =>
      z.object({
        kind: z.literal(kind),
        get child() {
          return U.optional();
        },
      })
    ) as any
  );
  let input: any = { kind: "c" };
  for (let i = 0; i < 40; i++) input = { kind: "c", child: input };
  for (const { error } of [U.safeParse(input), await U.safeParseAsync(input)]) {
    expect(error.issues.map((iss: any) => iss.path.length)).toEqual(Array.from({ length: 41 }, (_, i) => i));
    expect(error.issues[40].errors).toMatchObject([[{ path: ["kind"] }], [{ path: ["kind"] }]]);
    expect(error.message.length).toBeLessThan(100_000);
  }

  // checks, catches and error maps still see every option's whole list
  const child = { kind: "c", child: { kind: "c" } };
  const full = (iss: any) => iss.errors.map((o: any) => o.map((i: any) => i.path.join("."))).join("|");
  expect(z.union(U.options, { error: full }).safeParse(child).error!.issues[0]!.message).toBe("kind,child|kind,child");
  expect(U.catch((c: any) => full(c.issues[0])).parse(child)).toBe("kind,child|kind,child");
  const gated = U.refine(() => false, { when: (c: any) => c.issues[0].errors[0][1].path[0] === "child" });
  expect(gated.safeParse(child).error!.issues.map((iss: any) => iss.code)).toEqual([
    "invalid_union",
    "invalid_union",
    "custom",
  ]);

  // the same node under different keys in each option stays in both lists
  const V: any = z.union([
    z.object({
      k: z.literal("a"),
      get l() {
        return V.optional();
      },
    }),
    z.object({
      k: z.literal("b"),
      get r() {
        return V.optional();
      },
    }),
  ]);
  const leaf = { k: "c" };
  expect(
    V.safeParse({ k: "c", l: leaf, r: leaf }).error!.issues.map((iss: any) => iss.errors.map((o: any) => o.length))
  ).toEqual([[2, 2]]);

  // an option without the child shares nothing, so the error keeps the same objects as before rather than copying each subtree
  const N: any = z.union([...U.options, z.null()]);
  const unions = new Set();
  const visit = (iss: any) => {
    if (unions.has(iss)) return;
    unions.add(iss);
    for (const list of iss.errors) for (const e of list) if (e.code === "invalid_union") visit(e);
  };
  visit(N.safeParse(input).error!.issues[0]);
  expect(unions.size).toBe(4 * 40 - 1);

  // a callback that reorders a union's lists, a message that differs per option, and a sealed issue a check pushes all leave the report as before
  const reorder = z.union(U.options, { error: (iss) => (iss.errors[0]!.reverse()[0] as any).message });
  expect(reorder.safeParse(child).error!.issues).toHaveLength(1);
  const Leaf: any = z.object({
    x: z.string(),
    get next() {
      return Leaf.optional();
    },
  });
  const branch = (msg: string) =>
    z.object({ data: Leaf }).refine(() => true, {
      when: (c) => {
        (c.issues[0] as any).message = msg;
        return true;
      },
    });
  expect(z.union([branch("left"), branch("right")]).safeParse({ data: { x: 0 } }).error!.issues[0]).toMatchObject({
    errors: [[{ message: "left" }], [{ message: "right" }]],
  });
  const sealed = Object.seal({ code: "custom" as const, input: "v", schema: undefined, path: [], message: "sealed" });
  const S: any = z.object({
    x: z.string().check((c) => void c.issues.push(sealed)),
    get next() {
      return S.optional();
    },
  });
  expect(S.safeParse({ x: "v" }).error!.issues).toMatchObject([{ message: "sealed" }]);
  expect(Object.getOwnPropertySymbols(sealed)).toEqual([]);

  // a union that can't be re-entered reports as before, even when its options fail alike
  const b = z.object({ x: z.string() });
  expect(z.union([b, b]).safeParse({ x: 1 }).error!.issues).toMatchObject([
    { code: "invalid_union", errors: [[{ path: ["x"] }], [{ path: ["x"] }]] },
  ]);
});
