import * as api from "./api.js";
import * as checks from "./checks.js";
import { type $ZodRegistry, globalRegistry } from "./registries.js";
import type * as schemas from "./schemas.js";
import * as util from "./util.js";
import { version } from "./versions.js";

///////////////////////////////////////////////////
////////////////      FORMAT     //////////////////
///////////////////////////////////////////////////

/** A JSON value. Non-JSON values are tagged: `{ "$bigint": "1" }`, `{ "$date": "…" }`, `{ "$regexp": "/a/i" }`, `{ "$fn": "name" }`. */
export type SerializedValue =
  | null
  | boolean
  | number
  | string
  | SerializedValue[]
  | { [k: string]: SerializedValue | undefined };

/** A schema's def, with its child schemas and checks serialized in place. */
export interface SerializedSchema {
  type: schemas.$ZodTypeDef["type"];
  checks?: (SerializedCheck | SerializedSchema | SerializedRef)[];
  /** Registry metadata, e.g. `description`. */
  meta?: { [k: string]: SerializedValue };
  /** Marks a node that a `$ref` elsewhere points to. */
  $id?: string;
  /** An exact optional, whose def matches a plain optional's. */
  exact?: true;
  /** A custom string format, which may share a built-in format's name. */
  custom?: true;
  /** The version of Zod that wrote the document, on its root. */
  $zod?: string;
  [k: string]: SerializedValue | undefined;
}

export type SerializedRef = { $ref: string };

/** A serialized check def. A string format used as a check (`z.string().email()`) is a full {@link SerializedSchema}. */
export interface SerializedCheck {
  check: string;
  [k: string]: SerializedValue | undefined;
}

/** What `serialize()` returns: the root schema, stamped with the version of Zod that wrote it. */
export type Serialized = SerializedSchema & { $zod: string };

export interface SerializeParams {
  /** Functions to serialize by name as `{ "$fn": name }`. Pass the same map to `deserialize()`. */
  functions?: Record<string, (...args: any[]) => any>;
  /** Where to read metadata from. Default `z.globalRegistry`. */
  metadata?: $ZodRegistry<any>;
  /** With `false`, leaves out what can't be serialized instead of throwing: a check or message is dropped, and any other schema becomes its inner type or `z.any()`. Default `true`. */
  strict?: boolean;
}

export interface DeserializeParams {
  /** Functions referenced by `{ "$fn": name }`. */
  functions?: Record<string, (...args: any[]) => any>;
  /** Where to register `meta`. Default `z.globalRegistry`. */
  registry?: $ZodRegistry<any>;
  /** With `false`, reads a document from another version of Zod and leaves out what this one can't rebuild, as `serialize()` does. Default `true`. */
  strict?: boolean;
}

type Ctor = new (def: any) => schemas.$ZodType;

/** Looks up the class a flavor builds, by its name less the `Zod` or `ZodMini` prefix. */
export type DeserializeClasses = (name: SerializableClass) => Ctor;

const TYPE_CLASSES = {
  string: "String",
  number: "Number",
  boolean: "Boolean",
  bigint: "BigInt",
  symbol: "Symbol",
  null: "Null",
  undefined: "Undefined",
  void: "Void",
  never: "Never",
  any: "Any",
  unknown: "Unknown",
  date: "Date",
  object: "Object",
  record: "Record",
  file: "File",
  array: "Array",
  tuple: "Tuple",
  union: "Union",
  intersection: "Intersection",
  map: "Map",
  set: "Set",
  enum: "Enum",
  literal: "Literal",
  nullable: "Nullable",
  optional: "Optional",
  nonoptional: "NonOptional",
  success: "Success",
  transform: "Transform",
  default: "Default",
  prefault: "Prefault",
  catch: "Catch",
  nan: "NaN",
  pipe: "Pipe",
  readonly: "Readonly",
  template_literal: "TemplateLiteral",
  promise: "Promise",
  lazy: "Lazy",
  function: "Function",
  custom: "Custom",
} as const satisfies Record<Exclude<schemas.$ZodTypeDef["type"], "int">, string>;

// string formats that have a class of their own
const FORMAT_CLASSES = {
  email: "Email",
  url: "URL",
  emoji: "Emoji",
  uuid: "UUID",
  guid: "GUID",
  nanoid: "NanoID",
  cuid: "CUID",
  cuid2: "CUID2",
  ulid: "ULID",
  xid: "XID",
  ksuid: "KSUID",
  datetime: "ISODateTime",
  date: "ISODate",
  time: "ISOTime",
  duration: "ISODuration",
  ipv4: "IPv4",
  ipv6: "IPv6",
  cidrv4: "CIDRv4",
  cidrv6: "CIDRv6",
  mac: "MAC",
  base64: "Base64",
  base64url: "Base64URL",
  e164: "E164",
  credit_card: "CreditCard",
  iban: "IBAN",
  jwt: "JWT",
} as const;

/** Every class `deserialize()` builds, by its name less the `Zod` or `ZodMini` prefix. */
export type SerializableClass =
  | (typeof TYPE_CLASSES)[keyof typeof TYPE_CLASSES]
  | (typeof FORMAT_CLASSES)[keyof typeof FORMAT_CLASSES]
  | "CustomStringFormat"
  | "NumberFormat"
  | "BigIntFormat"
  | "ExactOptional"
  | "DiscriminatedUnion"
  | "Xor"
  | "Codec";

// classes that rebuild as another whose runtime they share
const ALIASES: Record<string, SerializableClass> = { Preprocess: "Pipe" };

// the class a def rebuilds as
function className(def: Record<string, any>, exact: unknown, custom: unknown): SerializableClass | undefined {
  switch (def.type) {
    case "string":
      if (def.check !== "string_format") return "String";
      return !custom && typeof def.format === "string" && has(FORMAT_CLASSES, def.format)
        ? FORMAT_CLASSES[def.format as keyof typeof FORMAT_CLASSES]
        : "CustomStringFormat";
    case "number":
      return def.check === "number_format" ? "NumberFormat" : "Number";
    case "bigint":
      return def.check === "bigint_format" ? "BigIntFormat" : "BigInt";
    case "union":
      return def.discriminator !== undefined ? "DiscriminatedUnion" : def.inclusive === false ? "Xor" : "Union";
    case "optional":
      return exact ? "ExactOptional" : "Optional";
    case "pipe":
      return def.transform ? "Codec" : "Pipe";
  }
  return typeof def.type === "string" && has(TYPE_CLASSES, def.type)
    ? TYPE_CLASSES[def.type as keyof typeof TYPE_CLASSES]
    : undefined;
}

type FieldKind = "one" | "list" | "record";

// def fields that hold schemas, and in what shape
const SCHEMA_FIELDS: Record<string, FieldKind> = {
  element: "one",
  shape: "record",
  catchall: "one",
  items: "list",
  rest: "one",
  keyType: "one",
  valueType: "one",
  options: "list",
  left: "one",
  right: "one",
  innerType: "one",
  in: "one",
  out: "one",
  input: "one",
  output: "one",
  parts: "list",
  getter: "one",
  schema: "one",
};

const has = (o: object, key: PropertyKey): boolean => Object.prototype.hasOwnProperty.call(o, key);

// the functions behind `.trim()` and friends, which every call shares
let builtins: Record<string, (...args: any[]) => any> | undefined;
function builtinFns(): Record<string, (...args: any[]) => any> {
  builtins ??= {
    trim: api._trim()._zod.def.tx,
    toLowerCase: api._toLowerCase()._zod.def.tx,
    toUpperCase: api._toUpperCase()._zod.def.tx,
    slugify: api._slugify()._zod.def.tx,
  };
  return builtins;
}

const CHECK_CLASSES: Record<string, Ctor> = {
  less_than: checks.$ZodCheckLessThan,
  greater_than: checks.$ZodCheckGreaterThan,
  multiple_of: checks.$ZodCheckMultipleOf,
  number_format: checks.$ZodCheckNumberFormat,
  bigint_format: checks.$ZodCheckBigIntFormat,
  max_size: checks.$ZodCheckMaxSize,
  min_size: checks.$ZodCheckMinSize,
  size_equals: checks.$ZodCheckSizeEquals,
  max_length: checks.$ZodCheckMaxLength,
  min_length: checks.$ZodCheckMinLength,
  length_equals: checks.$ZodCheckLengthEquals,
  property: checks.$ZodCheckProperty,
  properties: checks.$ZodCheckProperties,
  mime_type: checks.$ZodCheckMimeType,
  overwrite: checks.$ZodCheckOverwrite,
} as Record<string, any>;

const STRING_FORMAT_CHECK_CLASSES: Record<string, Ctor> = {
  regex: checks.$ZodCheckRegex,
  lowercase: checks.$ZodCheckLowerCase,
  uppercase: checks.$ZodCheckUpperCase,
  includes: checks.$ZodCheckIncludes,
  starts_with: checks.$ZodCheckStartsWith,
  ends_with: checks.$ZodCheckEndsWith,
} as Record<string, any>;

function checkClass(def: Record<string, any>): Ctor | undefined {
  const [table, name] =
    def.check === "string_format" ? [STRING_FORMAT_CHECK_CLASSES, def.format] : [CHECK_CLASSES, def.check];
  return typeof name === "string" && has(table, name) ? table[name] : undefined;
}

// what strict mode refuses, and non-strict mode leaves out
class Unserializable extends Error {}

///////////////////////////////////////////////////
////////////////     SERIALIZE    /////////////////
///////////////////////////////////////////////////

interface EncodeCtx {
  emitted: Map<schemas.$ZodType, SerializedSchema>;
  // schemas written as something simpler, with what stopped them; they can't stand in as a check
  reduced: Map<schemas.$ZodType, Unserializable>;
  // schemas whose stand-in outputs something else, which their checks weren't written for
  untyped: Set<schemas.$ZodType>;
  // each shape as first read, since a getter may build a new schema every time
  shapes: Map<object, Record<string, schemas.$ZodType>>;
  ids: Set<string>;
  fnNames: Map<Function, string>;
  metadata: $ZodRegistry<any>;
  strict: boolean;
}

const OMIT: unique symbol = Symbol();

/** Serializes a schema to JSON that mirrors its def. Throws on anything the JSON can't carry, like an unnamed function, unless `strict` is `false`. */
export function serialize(schema: schemas.$ZodType, params?: SerializeParams): Serialized {
  const ctx: EncodeCtx = {
    emitted: new Map(),
    reduced: new Map(),
    untyped: new Set(),
    shapes: new Map(),
    ids: new Set(),
    fnNames: new Map(),
    metadata: params?.metadata ?? globalRegistry,
    strict: params?.strict ?? true,
  };
  const builtin = builtinFns();
  for (const name of Object.keys(builtin)) ctx.fnNames.set(builtin[name]!, name);
  const fns = params?.functions ?? {};
  for (const name of Object.keys(fns)) {
    if (has(builtin, name)) throw new Error(`serialize: "${name}" is a built-in function name`);
    ctx.fnNames.set(fns[name]!, name);
  }
  const root = encodeSchema(schema, ctx, "") as SerializedSchema;
  for (const node of ctx.emitted.values()) if (node.$id === undefined) delete node.$id;
  return { $zod: `${version.major}.${version.minor}.${version.patch}`, ...root };
}

function isSchema(v: unknown): v is schemas.$ZodType {
  return typeof v === "object" && v !== null && "_zod" in v && (v as any)._zod.def?.type !== undefined;
}

// in non-strict mode, `fallback()` stands in for a part that can't be carried
function attempt<T>(ctx: { strict: boolean }, fn: () => T, fallback: (e: Unserializable) => T): T {
  try {
    return fn();
  } catch (e) {
    if (ctx.strict || !(e instanceof Unserializable)) throw e;
    return fallback(e);
  }
}

function encodeSchema(
  s: schemas.$ZodType,
  ctx: EncodeCtx,
  path: string,
  asCheck = false
): SerializedSchema | SerializedRef {
  const prior = ctx.emitted.get(s);
  if (prior) {
    if (asCheck && ctx.reduced.has(s)) throw ctx.reduced.get(s)!;
    // a schema used twice, or one that contains itself, is written once
    if (prior.$id === undefined) {
      const metaId = ctx.metadata.get(s)?.id;
      let id = typeof metaId === "string" && !ctx.ids.has(metaId) ? metaId : `schema${ctx.ids.size}`;
      while (ctx.ids.has(id)) id += "_";
      ctx.ids.add(id);
      prior.$id = id;
    }
    return { $ref: prior.$id };
  }
  const src = findSource(s, ctx, path);
  if (src.error) {
    if (asCheck) throw src.error;
    ctx.reduced.set(s, src.error);
    // a wrapper with no metadata of its own is its inner schema
    if (src.inst !== s && !src.meta) {
      const node = encodeSchema(src.inst, ctx, path);
      if (!src.typed || ctx.untyped.has(src.inst)) ctx.untyped.add(s);
      return node;
    }
  }
  // `$id` first, so a later `$ref` to this node fills it in place
  const node = { $id: undefined } as unknown as SerializedSchema;
  ctx.emitted.set(s, node);
  Object.assign(node, src.own);
  const def = src.inst._zod.def as Record<string, any>;
  if (!src.leaf) {
    encodeSchemas(src.inst, node, ctx, path);
    if (src.inst._zod.traits.has("$ZodExactOptional")) node.exact = true;
    if (src.inst._zod.traits.has("$ZodCustomStringFormat")) node.custom = true;
  }
  const lost = src.leaf ? src.leaf === "any" : passesOn(def, (child) => ctx.untyped.has(child));
  if (lost || !src.typed) ctx.untyped.add(s);
  const written = (lost ? [] : (def.checks ?? [])).flatMap((ch: checks.$ZodCheck, i: number) =>
    attempt(
      ctx,
      () => encodeCheck(ch, ctx, `${path}.checks[${i}]`),
      () => []
    )
  );
  if (written.length) node.checks = written;
  const meta = src.meta ? mergeMeta(metaOf(src.inst, ctx), src.meta) : metaOf(src.inst, ctx);
  if (meta) node.meta = encodeMeta(meta, ctx, `${path}.meta`);
  return node;
}

// what a schema is written from
interface Source {
  // the schema itself, or in non-strict mode the inner one standing in for it
  inst: schemas.$ZodType;
  own: Record<string, unknown>;
  // metadata of the wrappers `inst` stands in for
  meta?: object | undefined;
  // set when nothing inside could stand in either
  leaf?: "string" | "any";
  // whether `inst` outputs what the schema did
  typed: boolean;
  error?: Unserializable;
}

// reads a schema's own fields, so one that can't be carried is known before any child is written
function findSource(s: schemas.$ZodType, ctx: EncodeCtx, path: string): Source {
  const def = s._zod.def as Record<string, any>;
  return attempt<Source>(
    ctx,
    () => {
      // non-strict mode keeps the def, so a subclass comes back as the class it extends
      if (ctx.strict) {
        const { traits } = s._zod;
        const name = className(def, traits.has("$ZodExactOptional"), traits.has("$ZodCustomStringFormat"));
        checkClassOf(s, name, path);
      }
      return { inst: s, own: encodeOwn(s, ctx, path), typed: true };
    },
    (error) => {
      const inner = simpler(def, isSchema);
      if (!inner) {
        const type = leaf(def);
        return { inst: s, own: { type }, leaf: type, typed: type === "string", error };
      }
      const src = findSource(inner, ctx, path);
      return { ...src, meta: metaOf(s, ctx) ?? src.meta, typed: src.typed && inner === def.innerType, error };
    }
  );
}

// registering a schema without metadata still makes it a member
const metaOf = (s: schemas.$ZodType, ctx: EncodeCtx): Record<string, unknown> | undefined =>
  ctx.metadata.get(s) ?? (ctx.metadata.has(s) ? {} : undefined);

// an inner schema's id stays its own, as in a registry
function mergeMeta(inner: object | undefined, own: object): Record<string, any> {
  const { id, ...meta } = (inner ?? {}) as Record<string, unknown>;
  return { ...meta, ...own };
}

// what stands in for a def that can't be carried whole: a wrapper's inner schema, or a codec's input
function simpler<T>(def: Record<string, unknown>, is: (v: unknown) => v is T): T | undefined {
  return is(def.innerType) ? def.innerType : is(def.in) ? def.in : undefined;
}

// a string stays a string, and anything else accepts anything
const leaf = (def: Record<string, unknown>): "string" | "any" =>
  def.type === "string" || def.type === "template_literal" ? "string" : "any";

// whether a def passes on the output of a child that `test` picks out
const passesOn = (def: Record<string, any>, test: (child: any) => boolean): boolean =>
  ["innerType", "out", "options", "left", "right"].some((k) => has(def, k) && [def[k]].flat().some(test));

// a rebuilt node is a fresh instance of the class its def names, so anything else would come back different
function checkClassOf(s: schemas.$ZodType | checks.$ZodCheck, expected: string | undefined, path: string): void {
  const constr = (s._zod as any).constr;
  const name = String(constr?.name).replace(/^\$?Zod(Mini)?/, "");
  const subclass = Object.getPrototypeOf(s) !== constr?.prototype;
  if (!subclass && expected !== undefined && (has(ALIASES, name) ? ALIASES[name] : name) === expected) return;
  throw new Unserializable(
    `serialize: cannot serialize ${subclass ? `a subclass of ${constr?.name}` : `a ${constr?.name}`} at ${path || "the root"}, which would rebuild as ${expected ? `a ${expected}` : "nothing"}`
  );
}

// a def's fields, less internal memos like a lazy's `_cachedInner`
const defKeys = (def: object): string[] => Object.keys(def).filter((k) => !k.startsWith("_"));

const holdsSchemas = (key: string): boolean => key === "checks" || has(SCHEMA_FIELDS, key);

function encodeOwn(inst: schemas.$ZodType | checks.$ZodCheck, ctx: EncodeCtx, path: string): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of defKeys(inst._zod.def)) {
    if (holdsSchemas(key)) continue;
    const value = encodeField(inst, key, ctx, `${path}.${key}`);
    if (value !== OMIT) out[key] = value;
  }
  return out;
}

// writes a def's child schemas to `out`
function encodeSchemas(
  inst: schemas.$ZodType | checks.$ZodCheck,
  out: Record<string, unknown>,
  ctx: EncodeCtx,
  path: string
): void {
  const def = inst._zod.def as Record<string, any>;
  for (const key of defKeys(def)) {
    if (!has(SCHEMA_FIELDS, key) || def[key] === undefined) continue;
    // the schema a lazy parses with, not a new one from its getter
    const value = key === "getter" ? (inst as schemas.$ZodLazy)._zod.innerType : def[key];
    out[key] = encodeChildren(SCHEMA_FIELDS[key]!, value, ctx, `${path}.${key}`, !isSchema(inst));
  }
}

function encodeField(inst: schemas.$ZodType | checks.$ZodCheck, key: string, ctx: EncodeCtx, at: string): unknown {
  const def = inst._zod.def as Record<string, any>;
  const desc = Object.getOwnPropertyDescriptor(def, key)!;
  if (key === "defaultValue" && desc.get) {
    const fn = (desc.get as any)[util.DEFAULT_FN];
    return fn ? encodeFn(fn, ctx, at) : encodeValue(desc.get.call(def), at);
  }
  const value = desc.get ? desc.get.call(def) : desc.value;
  if (value === undefined) return OMIT;
  if (key === "error" && typeof value === "function") {
    // a string message, going by the function `normalizeParams` makes for one
    if (!ctx.fnNames.has(value) && value.name === "error" && value.length === 3) return value();
    // an unnamed error map leaves the default messages
    return attempt<unknown>(
      ctx,
      () => encodeFn(value, ctx, at),
      () => OMIT
    );
  }
  if (key === "fn" && def.pattern && value[util.PATTERN_FN] === def.pattern) {
    if (!def.pattern.global && !def.pattern.sticky) return OMIT;
    throw new Unserializable(
      `serialize: cannot serialize ${def.pattern} at ${at}, whose g or y flag makes one match depend on the last`
    );
  }
  // the constructor rebuilds it, e.g. a format's default pattern
  if ((typeof value === "function" || value instanceof RegExp) && isDerived(inst, key, value)) return OMIT;
  if (typeof value === "function") {
    return key === "catchValue" && value[util.CONSTANT_CATCH] ? encodeValue(value(), at) : encodeFn(value, ctx, at);
  }
  return encodeValue(value, at);
}

function encodeCheck(
  ch: checks.$ZodCheck,
  ctx: EncodeCtx,
  path: string
): (SerializedSchema | SerializedRef | SerializedCheck)[] {
  if (isSchema(ch)) return [encodeSchema(ch, ctx, path, true)];
  const def = ch._zod.def as Record<string, any>;
  if (def.check === "describe" || def.check === "meta") {
    // they write to the global registry, which `meta` carries
    if (ctx.metadata === globalRegistry) return [];
    throw new Unserializable(
      `serialize: a ${def.check}() check at ${path} writes to z.globalRegistry, not the \`metadata\` registry`
    );
  }
  const Class = checkClass(def);
  if (!Class || (ch._zod as any).constr !== Class) {
    throw new Unserializable(
      `serialize: cannot serialize a check() or superRefine() function at ${path}; use refine() with a named function`
    );
  }
  checkClassOf(ch, (Class as any).name.replace(/^\$Zod/, ""), path);
  const out = encodeOwn(ch, ctx, path) as SerializedCheck;
  encodeSchemas(ch, out, ctx, path);
  return [out];
}

function encodeChildren(kind: FieldKind, value: any, ctx: EncodeCtx, path: string, inCheck: boolean): unknown {
  if (kind === "one") return value === null ? null : encodeSchema(value, ctx, path);
  if (kind === "list") {
    return (value as unknown[]).map((v, i) =>
      isSchema(v) ? encodeSchema(v, ctx, `${path}[${i}]`) : encodeValue(v, `${path}[${i}]`)
    );
  }
  // a properties() check reads hidden keys too, which an object schema ignores
  const hidden = inCheck
    ? Reflect.ownKeys(value).length !== Object.keys(value).length
    : Object.getOwnPropertySymbols(value).length;
  if (ctx.strict && hidden)
    throw new Unserializable(`serialize: cannot serialize a symbol or non-enumerable key at ${path}`);
  const shape: Record<string, schemas.$ZodType> = ctx.shapes.get(value) ?? { ...value };
  ctx.shapes.set(value, shape);
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(shape)) util.assignProp(out, k, encodeSchema(shape[k]!, ctx, `${path}.${k}`));
  return out;
}

// each key on its own, so non-strict mode drops only the keys it can't write
function encodeMeta(meta: object, ctx: EncodeCtx, path: string): Record<string, SerializedValue> {
  if (ctx.strict && Object.getOwnPropertySymbols(meta).length) {
    throw new Unserializable(`serialize: cannot serialize a symbol key at ${path}`);
  }
  const out: Record<string, SerializedValue> = {};
  for (const k of Object.keys(meta)) {
    const value = attempt<SerializedValue | typeof OMIT>(
      ctx,
      () => encodeValue((meta as any)[k], `${path}.${k}`),
      () => OMIT
    );
    if (value !== OMIT) util.assignProp(out, k, value);
  }
  return out;
}

// a field is derived when the constructor, given the def without it, fills in the same function or an equal pattern
function isDerived(inst: schemas.$ZodType | checks.$ZodCheck, key: string, value: unknown): boolean {
  const descs = Object.getOwnPropertyDescriptors(inst._zod.def);
  delete descs[key];
  // no checks, so building the probe runs no `onattach` hook, like a registry write
  if (descs.checks) descs.checks = { value: [], writable: true, enumerable: true, configurable: true };
  let rebuilt: unknown;
  try {
    rebuilt = new (inst._zod as any).constr(Object.defineProperties({}, descs))._zod.def[key];
  } catch {
    return false;
  }
  return (
    rebuilt === value || (rebuilt instanceof RegExp && value instanceof RegExp && String(rebuilt) === String(value))
  );
}

function encodeFn(fn: Function, ctx: EncodeCtx, path: string): SerializedValue {
  const name = ctx.fnNames.get(fn);
  if (name === undefined) {
    throw new Unserializable(`serialize: cannot serialize the function at ${path}; name it in the \`functions\` param`);
  }
  return { $fn: name };
}

function encodeValue(v: unknown, path: string, parents: unknown[] = []): SerializedValue {
  switch (typeof v) {
    case "string":
    case "boolean":
      return v;
    case "number":
      return Number.isFinite(v) && !Object.is(v, -0) ? v : { $number: Object.is(v, -0) ? "-0" : String(v) };
    case "bigint":
      return { $bigint: String(v) };
    case "undefined":
      return { $undefined: true };
    case "symbol": {
      const key = Symbol.keyFor(v);
      if (key === undefined) {
        throw new Unserializable(`serialize: cannot serialize a unique symbol at ${path}; use Symbol.for()`);
      }
      return { $symbol: key };
    }
    case "function":
      throw new Unserializable(`serialize: cannot serialize the function at ${path}`);
  }
  if (v === null) return null;
  if (parents.includes(v)) throw new Unserializable(`serialize: cannot serialize the circular value at ${path}`);
  const next = [...parents, v];
  const encode = (x: unknown, at: string | number) =>
    encodeValue(x, typeof at === "number" ? `${path}[${at}]` : `${path}.${at}`, next);
  if (Array.isArray(v)) {
    // a hole or an extra property would come back changed
    if (Reflect.ownKeys(v).some((k, i) => k !== (i < v.length ? String(i) : "length"))) {
      throw new Unserializable(`serialize: cannot serialize the array at ${path}, which has holes or extra properties`);
    }
    return v.map(encode);
  }
  // by prototype, so a subclass with behavior of its own is refused
  const proto = Object.getPrototypeOf(v);
  if (proto === Date.prototype)
    return { $date: Number.isNaN((v as Date).getTime()) ? "Invalid Date" : (v as Date).toISOString() };
  if (proto === RegExp.prototype) return { $regexp: String(v) };
  if (proto === Map.prototype)
    return { $map: [...(v as Map<unknown, unknown>)].map(([k, x], i) => [encode(k, i), encode(x, i)]) };
  if (proto === Set.prototype) return { $set: [...(v as Set<unknown>)].map(encode) };
  if (util.isPlainObject(v)) {
    const keys = Object.keys(v);
    if (Reflect.ownKeys(v).length !== keys.length) {
      throw new Unserializable(`serialize: cannot serialize a symbol or non-enumerable key at ${path}`);
    }
    const out: Record<string, SerializedValue> = {};
    for (const k of keys) util.assignProp(out, k, encode(v[k], k));
    return keys.length === 1 && keys[0]!.startsWith("$") ? { $escape: out } : out;
  }
  throw new Unserializable(`serialize: cannot serialize the ${(v as object).constructor?.name ?? "object"} at ${path}`);
}

///////////////////////////////////////////////////
////////////////    DESERIALIZE   /////////////////
///////////////////////////////////////////////////

// what became of a node
interface Outcome {
  // unset while it's being built
  inst?: schemas.$ZodType;
  // why `inst` is something simpler
  error?: Unserializable;
  // set when `inst` outputs something the node's checks weren't written for
  untyped?: boolean | undefined;
  meta?: Record<string, unknown> | undefined;
}

interface DecodeCtx {
  classes: DeserializeClasses;
  definitions: Map<string, SerializedSchema>;
  outcomes: Map<object, Outcome>;
  // shapes and lazy getters, run once everything around them is built, so a `$ref` back out resolves to the schema itself
  late: (() => unknown)[];
  // held back until the whole document is rebuilt, so a failed read registers nothing
  meta: [schemas.$ZodType, unknown][];
  fns: Record<string, (...args: any[]) => any>;
  strict: boolean;
}

/** @internal Rebuilds a schema from {@link serialize} output with a flavor's classes. */
export function _deserialize(
  doc: SerializedSchema,
  classes: DeserializeClasses,
  params?: DeserializeParams
): schemas.$ZodType {
  const ctx: DecodeCtx = {
    classes,
    definitions: new Map(),
    outcomes: new Map(),
    late: [],
    meta: [],
    fns: Object.assign(Object.create(null), params?.functions, builtinFns()),
    strict: params?.strict ?? true,
  };
  if (ctx.strict) checkVersion(doc?.$zod);
  indexDefinitions(doc, ctx);
  const root = decodeSchema(doc, ctx, "");
  for (const run of ctx.late) run();
  const registry = params?.registry ?? globalRegistry;
  for (const [inst, meta] of ctx.meta) registry.add(inst, meta as any);
  return root;
}

// a newer minor version may add fields this one would ignore without a word
function checkVersion(written: unknown): void {
  if (written === undefined) {
    throw new Error("deserialize: the document has no `$zod` version; pass `strict: false` to read it anyway");
  }
  const parts = typeof written === "string" && /^(\d+)\.(\d+)\.\d+$/.exec(written);
  if (parts && Number(parts[1]) === version.major && Number(parts[2]) <= version.minor) return;
  throw new Error(
    `deserialize: the document was written by Zod ${written}, which this version (${version.major}.${version.minor}.${version.patch}) can't read; pass \`strict: false\` to read it anyway`
  );
}

// finds every `$id` where a schema can stand, so a `$ref` resolves wherever its definition is
function indexDefinitions(node: unknown, ctx: DecodeCtx): void {
  if (typeof node !== "object" || node === null) return;
  const n = node as SerializedSchema;
  if (has(n, "$id")) {
    if (ctx.definitions.has(n.$id!)) throw new Error(`deserialize: more than one node has the $id "${n.$id}"`);
    ctx.definitions.set(n.$id!, n);
  }
  for (const key of Object.keys(n)) {
    if (!holdsSchemas(key)) continue;
    const value = n[key];
    if (SCHEMA_FIELDS[key] === "one") indexDefinitions(value, ctx);
    else for (const v of Object.values(value ?? {})) indexDefinitions(v, ctx);
  }
}

function decodeSchema(node: unknown, ctx: DecodeCtx, path: string, asCheck = false): schemas.$ZodType {
  if (!isNode(node)) throw new Error(`deserialize: expected a schema at ${path || "the root"}`);
  const n = target(node, ctx);
  let outcome = ctx.outcomes.get(n);
  if (!outcome) {
    outcome = {};
    ctx.outcomes.set(n, outcome);
    decodeNode(n, outcome, ctx, path);
  }
  const { inst, error } = outcome;
  if (asCheck) {
    if (error) throw error;
    if (!inst?._zod.traits.has("$ZodCheck")) throw new Unserializable(`deserialize: expected a check at ${path}`);
  }
  // registered once something uses the node, so a dropped check's stand-in isn't
  if (inst && outcome.meta) {
    ctx.meta.push([inst, decodeMeta(outcome.meta, ctx, `${path}.meta`)]);
    outcome.meta = undefined;
  }
  if (inst) return inst;
  // a schema inside itself, reached before it's built: resolve once parsing starts
  return new (ctx.classes("Lazy"))({
    type: "lazy",
    getter: () => {
      if (!outcome!.inst) throw new Error(`deserialize: the schema at ${path} is still being built`);
      return outcome!.inst;
    },
  });
}

function target(node: SerializedSchema, ctx: DecodeCtx): SerializedSchema {
  const n = has(node, "$ref") ? ctx.definitions.get(node.$ref as string) : node;
  if (!n) throw new Error(`deserialize: no node has the $id "${node.$ref}"`);
  return n;
}

function decodeNode(n: SerializedSchema, outcome: Outcome, ctx: DecodeCtx, path: string): void {
  outcome.meta = n.meta;
  attempt(
    ctx,
    () => build(n, outcome, ctx, path),
    (e) => {
      outcome.error = e;
      const inner = simpler(n, isNode);
      if (!inner) {
        const type = leaf(n);
        outcome.untyped = type === "any";
        build({ type, ...(type === "string" && n.checks && { checks: n.checks }) }, outcome, ctx, path);
        return;
      }
      const from = target(inner, ctx);
      if (n.meta) decodeNode({ ...from, meta: mergeMeta(from.meta, n.meta) }, outcome, ctx, path);
      else {
        // a wrapper with no metadata of its own is its inner schema
        outcome.inst = decodeSchema(inner, ctx, path);
        outcome.untyped = ctx.outcomes.get(from)!.untyped;
      }
      if (inner !== n.innerType) outcome.untyped = true;
    }
  );
}

const always =
  <T>(value: T) =>
  () =>
    value;

const NOT_DEF = ["$id", "$zod", "meta", "exact", "custom", "checks"];

function build(n: SerializedSchema, outcome: Outcome, ctx: DecodeCtx, path: string): void {
  const def: Record<string, any> = {};
  // own fields first, so a node that can't be rebuilt is known before any child is
  const keys = Object.keys(n).filter((k) => !NOT_DEF.includes(k));
  for (const key of keys) if (!has(SCHEMA_FIELDS, key)) decodeField(def, key, n[key], ctx, `${path}.${key}`);
  for (const key of keys) if (has(SCHEMA_FIELDS, key)) decodeField(def, key, n[key], ctx, `${path}.${key}`);
  if (passesOn(n, (child) => isNode(child) && !!ctx.outcomes.get(target(child, ctx))?.untyped)) outcome.untyped = true;
  else if (n.checks) decodeField(def, "checks", n.checks, ctx, `${path}.checks`);
  // an option that lost its discriminator would break the whole union, so the union tries each option instead
  if (
    !ctx.strict &&
    def.discriminator !== undefined &&
    !def.options.every((o: schemas.$ZodType) => discriminates(o, def.discriminator))
  ) {
    delete def.discriminator;
    delete def.inclusive;
    delete def.unionFallback;
  }
  const name = className(def, n.exact, n.custom);
  if (!name) throw new Unserializable(`deserialize: unknown schema type "${def.type}" at ${path || "the root"}`);
  if (name === "CustomStringFormat" && !def.fn) {
    if (!(def.pattern instanceof RegExp)) {
      throw new Unserializable(`deserialize: expected a pattern or fn at ${path || "the root"}`);
    }
    // the closure `z.stringFormat()` builds from a pattern
    def.fn = api._stringFormat(ctx.classes(name) as any, def.format, def.pattern)._zod.def.fn;
  }
  try {
    outcome.inst = new (ctx.classes(name))(def);
  } catch (e) {
    // such as a template literal with a part that has no pattern
    throw ctx.strict ? e : new Unserializable((e as Error).message);
  }
}

function discriminates(option: schemas.$ZodType, key: string): boolean {
  try {
    return !!option._zod.propValues?.[key]?.size;
  } catch {
    // a schema still being built can't tell yet
    return true;
  }
}

function decodeField(def: Record<string, any>, key: string, raw: unknown, ctx: DecodeCtx, path: string): void {
  if (key === "checks") {
    def.checks = list(raw, path).flatMap((c, i) =>
      attempt<unknown[]>(
        ctx,
        () => [decodeCheck(c, ctx, `${path}[${i}]`)],
        () => []
      )
    );
  } else if (key === "getter" || key === "shape") {
    let resolved: any;
    const late = () => {
      resolved ??= decodeChildren(SCHEMA_FIELDS[key]!, raw, ctx, path);
      // plain values once decoded, so the schema doesn't hold on to the document
      if (key === "getter") def.getter = always(resolved);
      else util.assignProp(def, key, resolved);
      return resolved;
    };
    ctx.late.push(late);
    if (key === "getter") def.getter = late;
    else Object.defineProperty(def, key, { get: late, enumerable: true, configurable: true });
  } else if (has(SCHEMA_FIELDS, key)) {
    def[key] = decodeChildren(SCHEMA_FIELDS[key]!, raw, ctx, path);
  } else if (key === "error") {
    // as `{ error }`, since an empty string alone means no message
    if (typeof raw === "string") def.error = (util.normalizeParams({ error: raw }) as { error?: unknown }).error;
    else
      attempt(
        ctx,
        () => {
          def.error = decodeValue(raw, ctx, path);
        },
        () => {}
      );
  } else if (key === "defaultValue") {
    // the getter `defaultDef` builds, tags and all
    const built = util.defaultDef(def.type, def.innerType, decodeValue(raw, ctx, path));
    Object.defineProperty(def, key, Object.getOwnPropertyDescriptor(built, key)!);
  } else {
    const value = decodeValue(raw, ctx, path);
    util.assignProp(def, key, key === "catchValue" && typeof value !== "function" ? util.constantCatch(value) : value);
  }
}

function decodeCheck(node: unknown, ctx: DecodeCtx, path: string): checks.$ZodCheck {
  if (isNode(node)) return decodeSchema(node, ctx, path, true) as any;
  if (typeof node !== "object" || node === null) throw new Error(`deserialize: expected a check at ${path}`);
  const def: Record<string, any> = {};
  for (const key of Object.keys(node)) decodeField(def, key, (node as any)[key], ctx, `${path}.${key}`);
  const Class = checkClass(def);
  if (!Class) {
    throw new Unserializable(
      `deserialize: unknown check "${def.check}${def.format ? `:${def.format}` : ""}" at ${path}`
    );
  }
  return new Class(def) as any;
}

function decodeChildren(kind: FieldKind, raw: unknown, ctx: DecodeCtx, path: string): unknown {
  if (kind === "one") return raw === null ? null : decodeSchema(raw, ctx, path);
  if (kind === "list") {
    return list(raw, path).map((v, i) =>
      isNode(v) ? decodeSchema(v, ctx, `${path}[${i}]`) : decodeValue(v, ctx, `${path}[${i}]`)
    );
  }
  if (typeof raw !== "object" || raw === null) throw new Error(`deserialize: expected an object at ${path}`);
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(raw)) util.assignProp(out, k, decodeSchema((raw as any)[k], ctx, `${path}.${k}`));
  return out;
}

function list(raw: unknown, path: string): unknown[] {
  if (!Array.isArray(raw)) throw new Error(`deserialize: expected an array at ${path}`);
  return raw;
}

// a record like any other, so a lone key such as `$date` is a key and not a tag
function decodeMeta(raw: Record<string, unknown>, ctx: DecodeCtx, path: string): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(raw)) {
    attempt(
      ctx,
      () => util.assignProp(out, k, decodeValue(raw[k], ctx, `${path}.${k}`)),
      () => {}
    );
  }
  return out;
}

function isNode(v: unknown): v is SerializedSchema {
  return typeof v === "object" && v !== null && !Array.isArray(v) && (has(v, "type") || has(v, "$ref"));
}

function decodeValue(v: unknown, ctx: DecodeCtx, path: string): any {
  if (typeof v !== "object" || v === null) return v;
  if (Array.isArray(v)) return v.map((x, i) => decodeValue(x, ctx, `${path}[${i}]`));
  const keys = Object.keys(v);
  if (keys.length === 1 && keys[0]!.startsWith("$")) {
    const x = (v as any)[keys[0]!];
    switch (keys[0]) {
      case "$number":
        return Number(x);
      case "$bigint":
        return BigInt(x);
      case "$undefined":
        return undefined;
      case "$symbol":
        return Symbol.for(x as string);
      case "$date":
        return new Date(x);
      case "$regexp": {
        const end = (x as string).lastIndexOf("/");
        return new RegExp((x as string).slice(1, end), (x as string).slice(end + 1));
      }
      case "$map":
        return new Map(
          (x as [unknown, unknown][]).map(([k, y]) => [decodeValue(k, ctx, path), decodeValue(y, ctx, path)])
        );
      case "$set":
        return new Set((x as unknown[]).map((y) => decodeValue(y, ctx, path)));
      case "$fn": {
        if (typeof x !== "string" || !has(ctx.fns, x)) {
          throw new Unserializable(
            `deserialize: no function named "${x}" at ${path}; pass it in the \`functions\` param`
          );
        }
        return ctx.fns[x];
      }
      case "$escape":
        return decodePlain(x, ctx, path);
      default:
        throw new Unserializable(`deserialize: unknown tag "${keys[0]}" at ${path}`);
    }
  }
  return decodePlain(v, ctx, path);
}

function decodePlain(v: object, ctx: DecodeCtx, path: string): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(v)) util.assignProp(out, k, decodeValue((v as any)[k], ctx, `${path}.${k}`));
  return out;
}
