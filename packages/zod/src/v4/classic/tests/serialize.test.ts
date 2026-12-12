import { expect, expectTypeOf, test } from "vitest";
import * as z from "zod/v4";
import * as zm from "zod/v4/mini";

const roundTrip = <T extends z.ZodType>(
  schema: T,
  params?: z.core.SerializeParams & z.core.DeserializeParams
): z.ZodType => {
  const json = JSON.parse(JSON.stringify(z.serialize(schema, params)));
  const back = z.deserialize(json, params);
  expect(z.serialize(back, params)).toEqual(json);
  return back;
};

const v = z.serialize(z.never()).$zod;

// the output less its version stamp, so snapshots outlive a release
const body = (schema: z.ZodType, params?: z.core.SerializeParams) => {
  const { $zod, ...rest } = z.serialize(schema, params);
  return rest;
};

const parses = (schema: z.ZodType, input: unknown) => {
  const r = schema.safeParse(input);
  return r.success ? { data: r.data } : { issues: r.error.issues };
};

// the same document as a store that sorts or reorders keys returns it
const reversed = (x: any): any => {
  if (typeof x !== "object" || x === null) return x;
  if (Array.isArray(x)) return x.map(reversed);
  return Object.fromEntries(
    Object.entries(x)
      .map(([k, y]) => [k, reversed(y)] as const)
      .reverse()
  );
};

const Key = z.enum(["a", "b"]);
const Tag = z.literal("a");
const Email = z.email();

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
  // a shared schema whose other uses read its values, or run it as a check
  [
    z.object({
      key: Key,
      all: z.record(Key, z.number()),
      tag: Tag,
      union: z.discriminatedUnion("k", [z.object({ k: Tag }), z.object({ k: z.literal("b") })]),
      email: Email,
      checked: z.string().check(Email, Email),
    }),
    [
      { key: "a", all: { a: 1, b: 2 }, tag: "a", union: { k: "a" }, email: "a@b.co", checked: "a@b.co" },
      { key: "a", all: { a: 1 }, tag: "a", union: { k: "b" }, email: "a@b.co", checked: "a@b.co" },
      { key: "a", all: { a: 1, b: 2 }, tag: "a", union: { k: "b" }, email: "a@b.co", checked: "nope" },
    ],
  ],
];

test("round-trips every schema type", () => {
  for (const [schema, inputs] of samples) {
    const back = roundTrip(schema);
    const reordered = z.deserialize(reversed(z.serialize(schema)));
    for (const input of inputs) {
      expect(parses(back, input)).toEqual(parses(schema, input));
      expect(reordered.safeParse(input).success).toBe(schema.safeParse(input).success);
    }
  }
});

test("rebuilds every sample as zod/mini", () => {
  for (const [schema, inputs] of samples) {
    const back = zm.deserialize(JSON.parse(JSON.stringify(z.serialize(schema))));
    expect(z.serialize(back)).toEqual(z.serialize(schema));
    for (const input of inputs) expect(parses(back as never, input)).toEqual(parses(schema, input));
  }
});

// every class a flavor exports must appear in `samples`, so a new schema type can't skip serialization
test.each([
  ["classic", z, (s: z.ZodType) => s],
  ["mini", zm, (s: z.ZodType) => zm.deserialize(z.serialize(s))],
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
  // a cycle through a schema that isn't an object comes back without a lazy in the middle
  const Expr = z.discriminatedUnion("type", [
    z.object({ type: z.literal("num"), value: z.number() }),
    z.object({
      type: z.literal("neg"),
      get arg(): z.ZodType {
        return Expr;
      },
    }),
  ]);
  const expr = roundTrip(Expr) as typeof Expr;
  expect(expr.options[1].shape.arg).toBe(expr);
  expect(expr.safeParse({ type: "neg", arg: { type: "num", value: 1 } }).success).toBe(true);
  expect(expr.safeParse({ type: "neg", arg: { type: "num" } }).success).toBe(false);
  const loose = z.deserialize(z.serialize(Expr), { strict: false });
  expect(loose.safeParse({ type: "x" }).error!.issues[0]).toMatchObject({ note: "No matching discriminator" });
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
  const json = z.serialize(schema);
  expect(json).toEqual({ $zod: v, type: "string", meta: { title: "Name", description: "full name" } });
  expect(z.globalRegistry.get(z.deserialize(json))).toEqual({ title: "Name", description: "full name" });
  expect(registry.get(z.deserialize(json, { registry }))).toEqual({ title: "Name", description: "full name" });
  expect(body(schema, { metadata: registry })).toEqual({ type: "string" });
  // a lone key that looks like a tag, and metadata with no keys
  for (const meta of [{ $schema: "x" }, { $date: "x" }, {}, undefined]) {
    const own = z.registry<Record<string, unknown> | undefined>();
    const back = z.deserialize(z.serialize(z.string().register(own, meta), { metadata: own }), { registry: own });
    expect(own.has(back)).toBe(true);
    expect(own.get(back)).toEqual(meta ?? {});
  }
});

test("a failed read registers nothing", () => {
  const original = z.string().meta({ id: "Alpha" });
  const f = () => true;
  const doc = z.serialize(z.object({ a: original, b: z.number().refine(f) }), { functions: { f } });
  expect(() => z.deserialize(doc)).toThrow('no function named "f"');
  expect(z.globalRegistry._idmap.get("Alpha")).toBe(original);
});

test("a lazy keeps the schema it parses with", () => {
  let calls = 0;
  const schema = z.lazy(() => z.literal(++calls));
  expect(roundTrip(schema).parse(1)).toBe(schema.parse(1));
  // a getter that clones the schema it belongs to would never settle if it ran again for each clone
  const Tree: z.ZodType = z.lazy(() => z.object({ next: Tree.describe("child").optional() }));
  expect(roundTrip(Tree).safeParse({ next: { next: 1 } }).success).toBe(false);
  const Rules: z.ZodType = z.looseObject({}).check(
    z.properties({
      get next() {
        return Rules.describe("child");
      },
    })
  );
  expect(roundTrip(Rules).safeParse({ next: 1 }).success).toBe(false);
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
  expect((z.serialize(schema, { functions }) as z.core.SerializedSchema).shape).toMatchObject({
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
  // a function Zod made for one field is an ordinary function in another
  const constant = z.string().catch("x").def.catchValue as () => string;
  const isHex = z.hex()._zod.def.fn;
  const borrowed = roundTrip(z.string().refine(isHex).transform(constant), { functions: { constant, isHex } });
  expect([borrowed.parse("ff"), borrowed.safeParse("zz").success]).toEqual(["x", false]);
});

test("unserializable schemas throw with a path", () => {
  expect(() => z.serialize(z.object({ a: z.string().refine((s) => !!s) }))).toThrow(
    "serialize: cannot serialize the function at .shape.a.checks[0].fn; name it in the `functions` param"
  );
  expect(() => z.serialize(z.string().superRefine(() => {}))).toThrow("check() or superRefine()");
  expect(() => z.serialize(z.string().check(() => {}))).toThrow("check() or superRefine()");
  expect(() => z.serialize(zm.string().check(zm.describe("x")), { metadata: z.registry() })).toThrow(
    "writes to z.globalRegistry"
  );
  expect(() => z.serialize(z.object({ [Symbol.for("k")]: z.string() }))).toThrow(
    "cannot serialize a symbol or non-enumerable key at .shape"
  );
  const hidden = Object.defineProperty({}, "a", { value: z.string() });
  expect(() => z.serialize(z.object({}).check(z.properties(hidden)))).toThrow("non-enumerable key at .checks[0].shape");
  expect(() => z.serialize(z.string().meta({ title: "t", [Symbol("k")]: 1 }))).toThrow("symbol key at .meta");
  expect(() => z.serialize(z.any().default({ [Symbol("k")]: 1 }))).toThrow("non-enumerable key at .defaultValue");
  expect(() => z.serialize(z.any().default({ xs: new Array(3) }))).toThrow(
    "cannot serialize the array at .defaultValue.xs, which has holes or extra properties"
  );
  const mixed = Object.assign(new Array(1), { id: "hi" });
  expect(() => z.serialize(z.any().default({ xs: mixed }))).toThrow("holes or extra properties");
  class Lower extends RegExp {}
  expect(() => z.serialize(z.string().regex(new Lower("a")))).toThrow("cannot serialize the Lower at");
  const loop: Record<string, unknown> = {};
  loop.self = [loop];
  expect(() => z.serialize(z.any().default(loop))).toThrow("circular value at .defaultValue.self[0]");
  expect(() => z.serialize(z.stringFormat("x", /^a$/g))).toThrow("cannot serialize /^a$/g at .fn");
  expect(() => z.serialize(z.any().default(Symbol("x")))).toThrow("unique symbol at .defaultValue");
  expect(() => z.serialize(z.any().default(new URL("https://x.com")))).toThrow(
    "cannot serialize the URL at .defaultValue"
  );
  expect(() => z.serialize(z.string(), { functions: { trim: () => {} } })).toThrow(
    '"trim" is a built-in function name'
  );
  expect(() =>
    z.deserialize({ $zod: v, type: "string", checks: [{ check: "custom", fn: { $fn: "nope" } } as never] })
  ).toThrow('no function named "nope"');
  expect(() => z.deserialize({ $zod: v, type: "nope" as never })).toThrow('unknown schema type "nope"');
  expect(() => z.deserialize({ $zod: v, type: "toString" as never })).toThrow('unknown schema type "toString"');
  expect(() =>
    z.deserialize({ $zod: v, type: "string", checks: [{ check: "overwrite", tx: { $fn: "toString" } }] })
  ).toThrow('no function named "toString"');
  expect(() => z.deserialize({ $zod: v, type: "array", element: { $ref: "nope" } })).toThrow(
    'no node has the $id "nope"'
  );
  const twice = { $id: "x", type: "string" } as const;
  expect(() => z.deserialize({ $zod: v, type: "tuple", items: [twice, { ...twice }] })).toThrow(
    'more than one node has the $id "x"'
  );
  expect(() => z.deserialize({ $zod: v, type: "tuple", items: {} })).toThrow("expected an array at .items");
  expect(() => z.deserialize({ $zod: v, type: "string", checks: [{ type: "number" }] })).toThrow(
    "expected a check at .checks[0]"
  );
});

test("shared schemas are written once", () => {
  const Shared = z.string().meta({ id: "Shared" });
  const back = roundTrip(z.object({ a: Shared, b: Shared })) as z.ZodObject<{ a: z.ZodType; b: z.ZodType }>;
  expect(back.shape.a).toBe(back.shape.b);
  expect(z.toJSONSchema(back).$defs).toHaveProperty("Shared");
  let deep: z.ZodType = z.string();
  for (let i = 0; i < 30; i++) deep = z.object({ a: deep, b: deep });
  expect(JSON.stringify(z.serialize(deep)).length).toBeLessThan(5000);
});

test("serializing has no side effects", () => {
  const M = zm.email().check(zm.meta({ id: "MiniEmail" }));
  z.serialize(M);
  expect(z.globalRegistry._idmap.get("MiniEmail")).toBe(M);
});

test("string messages", () => {
  const issue = (s: z.ZodType) => s.safeParse("a").error!.issues[0]!.message;
  expect(issue(z.string().min(3, ""))).toBe(issue(z.string().min(3)));
  const params = { error: "shared" };
  expect([issue(z.string().min(3, params)), issue(z.number(params))]).toEqual(["shared", "shared"]);
  expect(body(z.number({ message: "num" }))).toEqual({ type: "number", error: "num" });
  // an empty message is a message, unlike an empty string on its own
  const empty = z.string().min(3, { error: "" });
  expect([issue(empty), issue(roundTrip(empty))]).toEqual(["", ""]);
  // a function that returns a string is still a function
  const dynamic = (
    (params: string) => () =>
      params
  )("a");
  expect(body(z.number({ error: dynamic }), { functions: { dynamic } })).toMatchObject({ error: { $fn: "dynamic" } });
  expect(() => z.serialize(z.number({ error: dynamic }))).toThrow("cannot serialize the function at .error");
  const formatter = (_issue: unknown, field?: string, locale?: string) => `${locale}: ${field}`;
  expect(() => z.serialize(z.number({ error: formatter }))).toThrow("cannot serialize the function at .error");
  // a getter is read on each failure, and written as it reads now
  let lang = "en";
  const live = z.number({
    get error() {
      return lang;
    },
  });
  lang = "fr";
  expect(issue(live)).toBe("fr");
  expect(body(live)).toEqual({ type: "number", error: "fr" });
});

test("types", () => {
  const doc = z.serialize(z.string(), { metadata: z.registry() });
  expectTypeOf(doc).toExtend<z.core.SerializedValue>();
  expectTypeOf<NonNullable<typeof doc.checks>[number]>().toEqualTypeOf<
    z.core.SerializedCheck | z.core.SerializedSchema | z.core.SerializedRef
  >();
  expect(z.deserialize({ type: "string" }, { strict: false }).parse("a")).toBe("a");
  expect(zm.deserialize({ type: "string" }, { strict: false }).parse("a")).toBe("a");
});

test("rebuilt schemas are classic instances", () => {
  const back = z.deserialize(z.serialize(z.object({ a: z.string() }))) as z.ZodObject<{ a: z.ZodString }>;
  expect(back).toBeInstanceOf(z.ZodObject);
  expect(back.extend({ b: z.number() }).parse({ a: "x", b: 1 })).toEqual({ a: "x", b: 1 });
  expect(back.shape.a.min(2).safeParse("x").success).toBe(false);
  expect(() => z.compile(back, { strict: true })).not.toThrow();
});

test("refuses a schema its def can't rebuild", () => {
  class MyString extends z.ZodString {}
  expect(() => z.serialize(new MyString({ type: "string" }))).toThrow(
    "serialize: cannot serialize a subclass of ZodString at the root, which would rebuild as a String"
  );
  const ZodUpper = z.core.$constructor<z.core.$ZodString>("ZodUpper", (inst, def) => z.core.$ZodString.init(inst, def));
  expect(() => z.serialize(z.object({ a: new ZodUpper({ type: "string" }) }))).toThrow(
    "serialize: cannot serialize a ZodUpper at .shape.a, which would rebuild as a String"
  );
  expect(() => z.serialize(z.instanceof(Date))).toThrow("a ZodInstanceOf at the root, which would rebuild as a Custom");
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
  const back = z.deserialize(z.serialize(schema, { strict: false }));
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

test("strict: false gives a shared schema one stand-in", () => {
  const loose = { strict: false };
  const t = z.number().describe("t");
  const make = () => 2;
  const wrapped = t.default(make).describe("wrapped");
  const f = z.stringFormat("two", (s) => s.length === 2);
  const ok = (s: string) => !!s;
  const check = z.refine<string>(ok);
  for (const shape of [
    { t, wrapped, again: wrapped, f, checked: z.string().check(f, f, check, check) },
    { checked: z.string().check(f, f, check, check), f, again: wrapped, wrapped, t },
  ]) {
    const schema = z.object(shape);
    // left out on write, then on read
    const functions = { make, two: f._zod.def.fn, ok };
    for (const back of [
      z.deserialize(z.serialize(schema, loose)),
      z.deserialize(z.serialize(schema, { functions }), loose),
    ] as (typeof schema)[]) {
      expect(back.parse({ t: 1, wrapped: 1, again: 1, f: "abc", checked: "" })).toBeTruthy();
      for (const bad of [{ t: "x" }, { wrapped: "x" }, { again: "x" }, { f: 1 }, { checked: 1 }]) {
        expect(back.safeParse({ t: 1, wrapped: 1, again: 1, f: "abc", checked: "", ...bad }).success).toBe(false);
      }
      expect(back.shape.again).toBe(back.shape.wrapped);
      expect([back.shape.t, back.shape.wrapped].map((x) => x.description)).toEqual(["t", "wrapped"]);
    }
  }
});

test("strict: false keeps the checks that still apply", () => {
  const loose = { strict: false };
  const str = (x: unknown) => String(x);
  const fill = () => "xxx";
  const functions = { str, fill };
  for (const read of [
    (s: z.ZodType) => z.deserialize(z.serialize(s, loose)),
    (s: z.ZodType) => z.deserialize(z.serialize(s, { functions }), loose),
  ]) {
    // a check on what a lost transform returned would run on its input
    for (const lost of [
      z.transform(str).check(z.toUpperCase()),
      z.number().transform(str).check(z.toUpperCase()),
      z
        .number()
        .transform(str)
        .optional()
        .check(z.toUpperCase() as never),
      z.codec(z.number(), z.string(), { decode: str, encode: str as never }).check(z.toUpperCase()),
    ]) {
      expect(read(lost).parse(2)).toBe(2);
    }
    // a wrapper takes its own checks with it, which may not fit what's inside, and hands over its metadata
    const Id = z.string().max(4).meta({ id: "Id", title: "Id" });
    const wrapped = read(Id.default(fill).check(z.minLength(3)).describe("filled"));
    expect(["ab", "abcde"].map((x) => wrapped.safeParse(x).success)).toEqual([true, false]);
    expect(wrapped.meta()).toEqual({ title: "Id", description: "filled" });
    const late = z.lazy(() => z.number().transform(str)).default(fill);
    expect(read(late.check(z.toUpperCase())).parse(2)).toBe(2);
    // with none, it is the inner schema itself, so an id stays unique
    const both = read(z.object({ a: Id, b: Id.default(fill).check(z.minLength(3)) })) as z.ZodObject;
    expect(both.shape.b).toBe(both.shape.a);
    expect(z.toJSONSchema(both).$defs).toHaveProperty("Id");
  }
});

test("strict: false registers only what it keeps", () => {
  const registry = z.registry<{ id: string }>();
  const f = (s: string) => !!s;
  const functions = { f, decode: Number, encode: String };
  const codec = z.codec(z.string(), z.number().register(registry, { id: "out" }), functions);
  const check = z.stringFormat("f", f).register(registry, { id: "check" });
  const doc = z.serialize(z.object({ a: codec, b: z.string().check(check) }), { functions, metadata: registry });
  const own = z.registry<{ id: string }>();
  z.deserialize(doc, { strict: false, registry: own });
  expect([...own._idmap.keys()]).toEqual([]);
});

test("strict: false leaves the enclosing schema working", () => {
  const loose = { strict: false };
  const decode = () => "A" as const;
  const encode = () => "a" as const;
  const word = (s: string) => s !== "";
  const functions = { decode, encode, word };
  const k = z.codec(z.literal("a"), z.literal("A"), { decode, encode });
  const union = z.discriminatedUnion("k", [z.object({ k }), z.object({ k: z.literal("b") })]);
  const template = z.templateLiteral(["<", z.stringFormat("word", word), ">"]);
  for (const read of [
    (s: z.ZodType) => z.deserialize(z.serialize(s, loose)),
    (s: z.ZodType) => z.deserialize(z.serialize(s, { functions }), loose),
  ]) {
    expect(read(union).parse({ k: "a" })).toEqual({ k: "a" });
    expect(read(union).parse({ k: "b" })).toEqual({ k: "b" });
    expect(read(union).safeParse({ k: "c" }).success).toBe(false);
    expect(read(template).parse("<a>")).toBe("<a>");
    expect(read(template).safeParse("a").success).toBe(false);
  }
  // a discriminator of a type this version doesn't know
  const back = z.deserialize(
    {
      type: "union",
      discriminator: "k",
      inclusive: false,
      options: [
        { type: "object", shape: { k: { type: "hologram" as never }, n: { type: "number" } } },
        { type: "object", shape: { k: { type: "literal", values: ["b"] } } },
      ],
    },
    loose
  );
  expect([{ k: "b" }, { k: "z", n: 1 }, { k: "z" }].map((x) => back.safeParse(x).success)).toEqual([true, true, false]);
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
  } as z.core.Serialized;
  expect(() => z.deserialize(doc)).toThrow('no function named "gone"');
  const back = z.deserialize(doc, { strict: false });
  expect(back.parse({ a: "ab", b: 1, c: 1 })).toEqual({ a: "ab", b: 1, c: 1 });
  expect(back.safeParse({ a: "a", b: 1, c: 1 }).success).toBe(false);
  expect(back.safeParse({ a: "ab", b: 1 }).success).toBe(false);
});

test("versions", () => {
  expect(z.serialize(z.string())).toEqual({ $zod: v, type: "string" });
  const [major, minor] = v.split(".").map(Number) as [number, number];
  expect(z.deserialize({ $zod: `${major}.0.0`, type: "string" }).parse("a")).toBe("a");
  expect(() => z.deserialize({ $zod: `${major}.${minor + 1}.0`, type: "string" })).toThrow(
    `deserialize: the document was written by Zod ${major}.${minor + 1}.0, which this version (${v}) can't read; pass \`strict: false\` to read it anyway`
  );
  expect(() => z.deserialize({ $zod: `${major + 1}.0.0`, type: "string" })).toThrow("can't read");
  expect(() => z.deserialize({ type: "string" })).toThrow("no `$zod` version");
  expect(() => z.deserialize({ $zod: [v] as never, type: "string" })).toThrow("can't read");
  for (const bad of [`${major}.`, `${major}..99`, `${major}.-1.0`, `${major}.0.hello`, `${major}.0`]) {
    expect(() => z.deserialize({ $zod: bad, type: "string" })).toThrow("can't read");
  }
  expect(z.deserialize({ $zod: `${major + 1}.0.0`, type: "string" }, { strict: false }).parse("a")).toBe("a");
});
