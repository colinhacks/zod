import { expect, test } from "vitest";
import * as z from "zod/v4";
import * as zm from "zod/v4/mini";

const roundTrip = <T extends z.ZodType>(schema: T, params?: z.core.ToZSFParams & z.core.FromZSFParams): z.ZodType => {
  const json = JSON.parse(JSON.stringify(z.toZSF(schema, params)));
  const back = z.fromZSF(json, params);
  expect(z.toZSF(back, params)).toEqual(json);
  return back;
};

const v = z.toZSF(z.never()).$zod;

// the output less its version stamp, so snapshots outlive a release
const body = (schema: z.ZodType, params?: z.core.ToZSFParams) => {
  const { $zod, ...rest } = z.toZSF(schema, params);
  return rest;
};

const parses = (schema: z.ZodType, input: unknown) => {
  const r = schema.safeParse(input);
  return r.success ? { data: r.data } : { issues: r.error.issues };
};

const Category = z.object({
  name: z.string(),
  get subcategories() {
    return z.array(Category);
  },
});

// [schema, inputs]; every input is parsed by the original and the rebuilt schema
const samples: [z.ZodType, unknown[]][] = [
  [z.string().min(2, "too short").max(4).trim().toLowerCase(), [" AbC ", "a", "abcdef", 1]],
  [z.string().toUpperCase().slugify(), ["Hello World"]],
  [z.string().length(3).regex(/^a/i).startsWith("A").endsWith("c").includes("b").lowercase(), ["abc", "Abc", "xbc"]],
  [z.string().uppercase(), ["ABC", "abc"]],
  [z.string("not a string"), [1, "a"]],
  [z.string().email().optional(), ["a@b.co", "nope", undefined]],
  [z.email({ pattern: z.regexes.html5Email }), ["a@b", "nope"]],
  [z.url(), ["https://x.com", "nope"]],
  [z.httpUrl(), ["https://x.com", "ftp://x.com"]],
  [z.emoji(), ["😀", "a"]],
  [z.uuidv4(), ["f47ac10b-58cc-4372-a567-0e02b2c3d479", "x"]],
  [z.guid(), ["f47ac10b-58cc-4372-a567-0e02b2c3d479", "x"]],
  [z.nanoid(), ["V1StGXR8_Z5jdHi6B-myT", "x"]],
  [z.cuid(), ["cjld2cjxh0000qzrmn831i7rn", "x"]],
  [z.cuid2(), ["tz4a98xxat96iws9zmbrgj3a", "!"]],
  [z.ulid(), ["01ARZ3NDEKTSV4RRFFQ69G5FAV", "x"]],
  [z.xid(), ["9m4e2mr0ui3e8a215n4g", "x"]],
  [z.ksuid(), ["0ujtsYcgvSTl8PAuAdqWYSMnLOv", "x"]],
  [z.iso.datetime({ offset: true, precision: 3 }), ["2020-01-01T00:00:00.000+02:00", "2020-01-01T00:00:00Z"]],
  [z.iso.date(), ["2020-01-01", "2020-1-1"]],
  [z.iso.time({ precision: 0 }), ["12:00:00", "12:00"]],
  [z.iso.duration(), ["P1D", "1D"]],
  [z.ipv4(), ["1.2.3.4", "1.2.3"]],
  [z.ipv6(), ["::1", "x"]],
  [z.cidrv4(), ["1.2.3.4/8", "1.2.3.4"]],
  [z.cidrv6(), ["::1/128", "::1"]],
  [z.mac({ delimiter: "-" }), ["00-1A-2B-3C-4D-5E", "00:1A:2B:3C:4D:5E"]],
  [z.base64(), ["aGk=", "!"]],
  [z.base64url(), ["aGk", "+/"]],
  [z.e164(), ["+14155552671", "555"]],
  [z.creditCard(), ["4242424242424242", "4242424242424241"]],
  [z.iban(), ["GB82WEST12345698765432", "GB00"]],
  [z.jwt({ alg: "HS256" }), ["x"]],
  [z.hex(), ["ff", "zz"]],
  [z.hash("sha256"), ["a".repeat(64), "a"]],
  [z.stringFormat("zip", /^\d{5}$/), ["12345", "1234"]],
  [z.number().gt(0).lte(100).multipleOf(5).max(Number.POSITIVE_INFINITY), [5, 0, 7, 105, Number.NaN]],
  [z.int().nonnegative(), [1, -1, 1.5]],
  [z.float32(), [1.5, 1e300]],
  [z.coerce.number(), ["12", "x"]],
  [z.bigint().min(5n).multipleOf(5n), [10n, 3n, 7n]],
  [z.int64(), [1n, 2n ** 64n]],
  [z.boolean(), [true, "true"]],
  [z.symbol(), [Symbol.for("a"), "a"]],
  [z.null(), [null, undefined]],
  [z.undefined(), [undefined, null]],
  [z.void(), [undefined, 1]],
  [z.never(), [1]],
  [z.any(), [1]],
  [z.unknown(), [1]],
  [z.nan(), [Number.NaN, 1]],
  [z.date().min(new Date("2020-01-01")).max(new Date("2030-01-01")), [new Date("2025-01-01"), new Date("2010-01-01")]],
  [z.object({ a: z.string(), b: z.number().optional() }), [{ a: "x", c: 1 }, { b: 1 }]],
  [
    z.strictObject({ type: z.string(), $ref: z.number(), ["__proto__"]: z.boolean() }),
    [JSON.parse('{"type":"a","$ref":1,"__proto__":true}'), { type: "a", $ref: 1 }],
  ],
  [z.strictObject({ a: z.string() }), [{ a: "x", c: 1 }]],
  [z.looseObject({ a: z.string() }), [{ a: "x", c: 1 }]],
  [z.object({}).catchall(z.number()), [{ a: 1 }, { a: "x" }]],
  [z.array(z.string()).nonempty().max(2), [["a"], [], ["a", "b", "c"]]],
  [z.tuple([z.string(), z.number()], z.boolean()), [["a", 1, true], ["a"]]],
  [z.record(z.string(), z.number()), [{ a: 1 }, { a: "x" }]],
  [z.partialRecord(z.enum(["a", "b"]), z.number()), [{ a: 1 }, { c: 1 }]],
  [z.looseRecord(z.string().regex(/^x/), z.number()), [{ x1: 1, y: "s" }]],
  [z.map(z.string(), z.date()), [new Map([["a", new Date(0)]]), new Map([[1, 1]])]],
  [z.set(z.number()).min(1).max(2), [new Set([1]), new Set()]],
  [z.enum(["a", "b"]), ["a", "c"]],
  [z.enum({ A: 1, B: "b" }), [1, "b", "A"]],
  [z.literal(["a", 1, 2n, true, null, undefined]), ["a", 2n, undefined, "b"]],
  [z.union([z.string(), z.number()]), ["a", 1, true]],
  [z.xor([z.string(), z.string().min(1)]), ["", "a"]],
  [
    z.discriminatedUnion("kind", [
      z.object({ kind: z.literal("a"), a: z.string() }),
      z.object({ kind: z.literal("b"), b: z.number() }),
    ]),
    [{ kind: "a", a: "x" }, { kind: "c" }],
  ],
  [
    z.discriminatedUnion("type", [
      z.object({ type: z.literal("a") }),
      z.object({ type: z.literal("b"), n: z.number() }),
    ]),
    [{ type: "b", n: 1 }, { type: "c" }],
  ],
  [z.intersection(z.object({ a: z.string() }), z.object({ b: z.string() })), [{ a: "x", b: "y" }, { a: "x" }]],
  [z.templateLiteral(["id-", z.number(), "-", z.enum(["x", "y"])]), ["id-1-x", "id-a-x"]],
  [z.file().mime(["image/png"]).min(1).max(1000), [new File(["x"], "a.png", { type: "image/png" })]],
  [z.object({ a: z.string().exactOptional() }), [{}, { a: undefined }]],
  [z.string().nullish(), [null, undefined, 1]],
  [z.object({ x: z.number() }).default({ x: 1 }), [undefined, { x: 2 }]],
  [z.date().default(new Date(0)), [undefined]],
  [z.string().prefault("p"), [undefined]],
  [z.number().catch(42), ["x"]],
  [z.string().optional().nonoptional(), [undefined, "a"]],
  [z.success(z.string()), ["a", 1]],
  [z.object({ a: z.string() }).readonly(), [{ a: "x" }]],
  [z.string().pipe(z.email()), ["a@b.co", "x"]],
  [z.promise(z.string()), []],
  [z.function({ input: [z.string()], output: z.number() }), []],
  [z.lazy(() => z.union([z.string(), z.array(z.string())])), ["a", ["a"], [1]]],
  [
    Category,
    [
      { name: "a", subcategories: [{ name: "b", subcategories: [] }] },
      { name: "a", subcategories: [{}] },
    ],
  ],
  [z.json(), [{ a: [1, "x", null] }, { a: undefined }]],
  [
    z.map(z.string(), z.number()).check(z.property("size", z.number().max(1))),
    [
      new Map([["a", 1]]),
      new Map([
        ["a", 1],
        ["b", 2],
      ]),
    ],
  ],
  [z.object({ a: z.string() }).check(z.properties({ a: z.string().min(2) })), [{ a: "ab" }, { a: "a" }]],
];

test("round-trips every schema type", () => {
  for (const [schema, inputs] of samples) {
    const back = roundTrip(schema);
    for (const input of inputs) expect(parses(back, input)).toEqual(parses(schema, input));
  }
});

test("rebuilds every sample as zod/mini", () => {
  for (const [schema, inputs] of samples) {
    const back = zm.fromZSF(JSON.parse(JSON.stringify(z.toZSF(schema))));
    expect(z.toZSF(back)).toEqual(z.toZSF(schema));
    for (const input of inputs) expect(parses(back as never, input)).toEqual(parses(schema, input));
  }
});

// every class a flavor exports must appear in `samples`, so a new schema type can't skip serialization
test.each([
  ["classic", z, (s: z.ZodType) => s],
  ["mini", zm, (s: z.ZodType) => zm.fromZSF(z.toZSF(s))],
] as const)("samples cover every %s schema class", (_, flavor, build) => {
  const covered = new Set<string>();
  const seen = new Set<unknown>();
  const walk = (v: unknown): void => {
    if (typeof v !== "object" || v === null || seen.has(v)) return;
    seen.add(v);
    if (!("_zod" in v)) {
      for (const x of Object.values(v)) walk(x);
      return;
    }
    const s = v as z.core.$ZodType;
    if (s._zod.def.type) covered.add(s._zod.constr.name.replace("ZodMini", "Zod"));
    for (const [k, x] of Object.entries(s._zod.def)) walk(k === "getter" ? (x as () => unknown)() : x);
  };
  for (const [schema] of samples) walk(build(schema));
  // their logic lives in functions, covered by the `functions` tests below
  const functional = ["ZodTransform", "ZodCustom", "ZodInstanceOf", "ZodCodec", "ZodPreprocess"];
  const abstract = ["ZodType", "ZodStringFormat", "ZodError", "ZodRealError"];
  const classes = Object.entries(flavor)
    .filter(([k, v]) => /^Zod[A-Z]/.test(k) && typeof v === "function" && "init" in v)
    .map(([k]) => k.replace("ZodMini", "Zod"));
  expect(classes.filter((k) => !covered.has(k) && !functional.includes(k) && !abstract.includes(k))).toEqual([]);
});

test("output mirrors the def", () => {
  const schema = z.object({
    name: z.string().min(1, "Required").trim(),
    email: z.email().optional(),
    role: z.enum(["admin", "user"]).default("user"),
    joined: z.date().min(new Date("2020-01-01")).describe("signup date"),
  });
  expect(body(schema)).toMatchInlineSnapshot(`
    {
      "shape": {
        "email": {
          "innerType": {
            "abort": false,
            "check": "string_format",
            "format": "email",
            "type": "string",
          },
          "type": "optional",
        },
        "joined": {
          "checks": [
            {
              "check": "greater_than",
              "inclusive": true,
              "value": {
                "$date": "2020-01-01T00:00:00.000Z",
              },
            },
          ],
          "meta": {
            "description": "signup date",
          },
          "type": "date",
        },
        "name": {
          "checks": [
            {
              "check": "min_length",
              "error": "Required",
              "minimum": 1,
            },
            {
              "check": "overwrite",
              "tx": {
                "$fn": "trim",
              },
            },
          ],
          "type": "string",
        },
        "role": {
          "defaultValue": "user",
          "innerType": {
            "entries": {
              "admin": "admin",
              "user": "user",
            },
            "type": "enum",
          },
          "type": "default",
        },
      },
      "type": "object",
    }
  `);
});

test("recursive schemas", () => {
  expect(body(Category)).toMatchInlineSnapshot(`
    {
      "$id": "schema0",
      "shape": {
        "name": {
          "type": "string",
        },
        "subcategories": {
          "element": {
            "$ref": "schema0",
          },
          "type": "array",
        },
      },
      "type": "object",
    }
  `);
  const back = roundTrip(Category) as typeof Category;
  expect(back.shape.subcategories.element).toBe(back);
});

test("non-JSON values are tagged", () => {
  const schema = z.object({
    big: z.bigint().default(10n),
    neg: z.number().default(-0),
    inf: z.number().catch(Number.NEGATIVE_INFINITY),
    und: z.literal(undefined),
    sym: z.any().default(Symbol.for("s")),
    map: z.map(z.string(), z.number()).default(new Map([["a", 1]])),
    set: z.set(z.date()).default(new Set([new Date(0)])),
    escaped: z.record(z.string(), z.number()).default({ $bigint: 1 }),
    proto: z.record(z.string(), z.any()).default(JSON.parse('{"__proto__":{"x":1}}')),
  });
  expect(body(schema)).toMatchInlineSnapshot(`
    {
      "shape": {
        "big": {
          "defaultValue": {
            "$bigint": "10",
          },
          "innerType": {
            "type": "bigint",
          },
          "type": "default",
        },
        "escaped": {
          "defaultValue": {
            "$escape": {
              "$bigint": 1,
            },
          },
          "innerType": {
            "keyType": {
              "type": "string",
            },
            "type": "record",
            "valueType": {
              "type": "number",
            },
          },
          "type": "default",
        },
        "inf": {
          "catchValue": {
            "$number": "-Infinity",
          },
          "innerType": {
            "type": "number",
          },
          "type": "catch",
        },
        "map": {
          "defaultValue": {
            "$map": [
              [
                "a",
                1,
              ],
            ],
          },
          "innerType": {
            "keyType": {
              "type": "string",
            },
            "type": "map",
            "valueType": {
              "type": "number",
            },
          },
          "type": "default",
        },
        "neg": {
          "defaultValue": {
            "$number": "-0",
          },
          "innerType": {
            "type": "number",
          },
          "type": "default",
        },
        "proto": {
          "defaultValue": {
            "__proto__": {
              "x": 1,
            },
          },
          "innerType": {
            "keyType": {
              "type": "string",
            },
            "type": "record",
            "valueType": {
              "type": "any",
            },
          },
          "type": "default",
        },
        "set": {
          "defaultValue": {
            "$set": [
              {
                "$date": "1970-01-01T00:00:00.000Z",
              },
            ],
          },
          "innerType": {
            "type": "set",
            "valueType": {
              "type": "date",
            },
          },
          "type": "default",
        },
        "sym": {
          "defaultValue": {
            "$symbol": "s",
          },
          "innerType": {
            "type": "any",
          },
          "type": "default",
        },
        "und": {
          "type": "literal",
          "values": [
            {
              "$undefined": true,
            },
          ],
        },
      },
      "type": "object",
    }
  `);
  const back = roundTrip(schema);
  expect(back.parse({ und: undefined })).toEqual(schema.parse({ und: undefined }));
  expect(Object.keys((back.parse({ und: undefined }) as { proto: object }).proto)).toEqual(["__proto__"]);
});

test("metadata", () => {
  const registry = z.registry<{ description?: string; title?: string }>();
  const schema = z.string().meta({ title: "Name", description: "full name" });
  const json = z.toZSF(schema);
  expect(json).toEqual({ $zod: v, type: "string", meta: { title: "Name", description: "full name" } });
  expect(z.globalRegistry.get(z.fromZSF(json))).toEqual({ title: "Name", description: "full name" });
  expect(registry.get(z.fromZSF(json, { registry }))).toEqual({ title: "Name", description: "full name" });
  expect(body(schema, { metadata: registry })).toEqual({ type: "string" });
});

test("functions by name", () => {
  const isEven = (n: number) => n % 2 === 0;
  const double = (n: number) => n * 2;
  const now = () => new Date(0);
  const functions = {
    isEven,
    double,
    now,
    decode: Number,
    encode: String,
    message: () => "bad",
    pre: (x: unknown) => x,
    isX: (v: string) => v === "x",
    receiver(this: unknown) {
      return typeof this;
    },
  };
  const schema = z.object({
    refined: z.number().refine(isEven, "must be even").transform(double),
    codec: z.codec(z.string(), z.number(), { decode: Number, encode: String }),
    created: z.date().default(now),
    caught: z.number().catch(functions.message as never),
    custom: z.number({ error: functions.message }),
    pre: z.preprocess(functions.pre, z.string()),
    fmt: z.stringFormat("email", functions.isX),
    extracted: z.enum(["a", "b"], "old").extract(["a"], { error: functions.message }),
    receiver: z.string().default(functions.receiver),
  });
  expect((z.toZSF(schema, { functions }) as z.core.ZSFSchema).shape).toMatchObject({
    refined: { type: "pipe", in: { checks: [{ fn: { $fn: "isEven" }, error: "must be even" }] } },
    created: { defaultValue: { $fn: "now" } },
  });
  const back = roundTrip(schema, { functions }) as typeof schema;
  for (const input of [
    { refined: 2, codec: "1", caught: "x", custom: 1, pre: "a", fmt: "x", extracted: "a" },
    { refined: 3, codec: 1, custom: "x", fmt: "a@b.co", extracted: "b" },
  ]) {
    expect(parses(back, input)).toEqual(parses(schema, input));
  }
  expect(back.shape.codec.encode(5)).toBe("5");
  expect(back.shape.receiver.parse(undefined)).toBe("undefined");
});

test("unserializable schemas throw with a path", () => {
  expect(() => z.toZSF(z.object({ a: z.string().refine((s) => !!s) }))).toThrow(
    "toZSF: cannot serialize the function at .shape.a.checks[0].fn; name it in the `functions` param"
  );
  expect(() => z.toZSF(z.string().superRefine(() => {}))).toThrow("check() or superRefine()");
  expect(() => z.toZSF(z.string().check(() => {}))).toThrow("check() or superRefine()");
  expect(() => z.toZSF(zm.string().check(zm.describe("x")), { metadata: z.registry() })).toThrow(
    "writes to z.globalRegistry"
  );
  expect(() => z.toZSF(z.object({ [Symbol.for("k")]: z.string() }))).toThrow("symbol key at .shape");
  expect(() => z.toZSF(z.any().default(Symbol("x")))).toThrow("unique symbol at .defaultValue");
  expect(() => z.toZSF(z.any().default(new URL("https://x.com")))).toThrow("cannot serialize the URL at .defaultValue");
  expect(() => z.toZSF(z.string(), { functions: { trim: () => {} } })).toThrow('"trim" is a built-in function name');
  expect(() =>
    z.fromZSF({ $zod: v, type: "string", checks: [{ check: "custom", fn: { $fn: "nope" } } as never] })
  ).toThrow('no function named "nope"');
  expect(() => z.fromZSF({ $zod: v, type: "nope" as never })).toThrow('unknown schema type "nope"');
  expect(() => z.fromZSF({ $zod: v, type: "toString" as never })).toThrow('unknown schema type "toString"');
  expect(() =>
    z.fromZSF({ $zod: v, type: "string", checks: [{ check: "overwrite", tx: { $fn: "toString" } }] })
  ).toThrow('no function named "toString"');
  expect(() => z.fromZSF({ $zod: v, type: "array", element: { $ref: "nope" } })).toThrow('no node has the $id "nope"');
});

test("shared schemas are written once", () => {
  const Shared = z.string().meta({ id: "Shared" });
  const back = roundTrip(z.object({ a: Shared, b: Shared })) as z.ZodObject<{ a: z.ZodType; b: z.ZodType }>;
  expect(back.shape.a).toBe(back.shape.b);
  expect(z.toJSONSchema(back).$defs).toHaveProperty("Shared");
  let deep: z.ZodType = z.string();
  for (let i = 0; i < 30; i++) deep = z.object({ a: deep, b: deep });
  expect(JSON.stringify(z.toZSF(deep)).length).toBeLessThan(5000);
});

test("serializing has no side effects", () => {
  const M = zm.email().check(zm.meta({ id: "MiniEmail" }));
  z.toZSF(M);
  expect(z.globalRegistry._idmap.get("MiniEmail")).toBe(M);
});

test("string messages", () => {
  const issue = (s: z.ZodType) => s.safeParse("a").error!.issues[0]!.message;
  expect(issue(z.string().min(3, ""))).toBe(issue(z.string().min(3)));
  const params = { error: "shared" };
  expect([issue(z.string().min(3, params)), issue(z.number(params))]).toEqual(["shared", "shared"]);
  expect(body(z.number({ message: "num" }))).toEqual({ type: "number", error: "num" });
});

test("rebuilt schemas are classic instances", () => {
  const back = z.fromZSF(z.toZSF(z.object({ a: z.string() }))) as z.ZodObject<{ a: z.ZodString }>;
  expect(back).toBeInstanceOf(z.ZodObject);
  expect(back.extend({ b: z.number() }).parse({ a: "x", b: 1 })).toEqual({ a: "x", b: 1 });
  expect(back.shape.a.min(2).safeParse("x").success).toBe(false);
  expect(() => z.compile(back, { strict: true })).not.toThrow();
});

test("refuses a schema its def can't rebuild", () => {
  class MyString extends z.ZodString {}
  expect(() => z.toZSF(new MyString({ type: "string" }))).toThrow(
    "toZSF: cannot serialize a subclass of ZodString at the root, which would rebuild as a String"
  );
  const ZodUpper = z.core.$constructor<z.core.$ZodString>("ZodUpper", (inst, def) => z.core.$ZodString.init(inst, def));
  expect(() => z.toZSF(z.object({ a: new ZodUpper({ type: "string" }) }))).toThrow(
    "toZSF: cannot serialize a ZodUpper at .shape.a, which would rebuild as a String"
  );
  expect(() => z.toZSF(z.instanceof(Date))).toThrow("a ZodInstanceOf at the root, which would rebuild as a Custom");
});

test("strict: false leaves out what it can't serialize", () => {
  class MyString extends z.ZodString {}
  const schema = z.object({
    refined: z
      .string()
      .refine((s) => s.length > 1)
      .min(1),
    transformed: z.string().transform((s) => s.length),
    defaulted: z.number().default(() => 1),
    message: z.number({ error: () => "custom" }),
    meta: z.string().meta({ title: "T", examples: [() => {}] as never }),
    subclass: new MyString({ type: "string" }),
  });
  expect(body(schema, { strict: false })).toMatchInlineSnapshot(`
    {
      "shape": {
        "defaulted": {
          "type": "number",
        },
        "message": {
          "type": "number",
        },
        "meta": {
          "meta": {
            "title": "T",
          },
          "type": "string",
        },
        "refined": {
          "checks": [
            {
              "check": "min_length",
              "minimum": 1,
            },
          ],
          "type": "string",
        },
        "subclass": {
          "type": "string",
        },
        "transformed": {
          "in": {
            "type": "string",
          },
          "out": {
            "type": "any",
          },
          "type": "pipe",
        },
      },
      "type": "object",
    }
  `);
  const back = z.fromZSF(z.toZSF(schema, { strict: false }));
  expect(back.parse({ refined: "a", transformed: "ab", defaulted: 2, message: 1, meta: "m", subclass: "s" })).toEqual({
    refined: "a",
    transformed: "ab",
    defaulted: 2,
    message: 1,
    meta: "m",
    subclass: "s",
  });
  expect(
    back.safeParse({ refined: "", transformed: "", defaulted: 2, message: 1, meta: "", subclass: "" }).success
  ).toBe(false);
});

test("strict: false rebuilds what it can", () => {
  const doc = {
    $zod: v,
    type: "object",
    shape: {
      a: {
        type: "string",
        checks: [
          { type: "custom", check: "custom", fn: { $fn: "gone" } },
          { check: "min_length", minimum: 2 },
        ],
      },
      b: { type: "hologram" },
      c: { type: "default", innerType: { type: "number" }, defaultValue: { $fn: "gone" } },
    },
  } as z.core.ZSF;
  expect(() => z.fromZSF(doc)).toThrow('no function named "gone"');
  const back = z.fromZSF(doc, { strict: false });
  expect(back.parse({ a: "ab", b: 1, c: 1 })).toEqual({ a: "ab", b: 1, c: 1 });
  expect(back.safeParse({ a: "a", b: 1, c: 1 }).success).toBe(false);
  expect(back.safeParse({ a: "ab", b: 1 }).success).toBe(false);
});

test("versions", () => {
  expect(z.toZSF(z.string())).toEqual({ $zod: v, type: "string" });
  const [major, minor] = v.split(".").map(Number) as [number, number];
  expect(z.fromZSF({ $zod: `${major}.0.0`, type: "string" }).parse("a")).toBe("a");
  expect(() => z.fromZSF({ $zod: `${major}.${minor + 1}.0`, type: "string" })).toThrow(
    `fromZSF: the document was written by Zod ${major}.${minor + 1}.0, which this version (${v}) can't read; pass \`strict: false\` to read it anyway`
  );
  expect(() => z.fromZSF({ $zod: `${major + 1}.0.0`, type: "string" })).toThrow("can't read");
  expect(() => z.fromZSF({ type: "string" } as never)).toThrow("no `$zod` version");
  expect(z.fromZSF({ $zod: `${major + 1}.0.0`, type: "string" }, { strict: false }).parse("a")).toBe("a");
});
