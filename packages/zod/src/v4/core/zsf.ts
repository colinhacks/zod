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
export type ZSFValue = null | boolean | number | string | ZSFValue[] | { [k: string]: ZSFValue };

/** A schema's def, with its child schemas and checks serialized in place. */
export interface ZSFSchema {
  type: schemas.$ZodTypeDef["type"];
  checks?: ZSFCheck[];
  /** Registry metadata, e.g. `description`. */
  meta?: { [k: string]: ZSFValue };
  /** Marks a node that a `$ref` elsewhere points to. */
  $id?: string;
  /** An exact optional, whose def matches a plain optional's. */
  exact?: true;
  /** A custom string format, which may share a built-in format's name. */
  custom?: true;
  [k: string]: unknown;
}

export interface ZSFRef {
  $ref: string;
}

/** A serialized check def. A string format used as a check (`z.string().email()`) is a full {@link ZSFSchema}. */
export interface ZSFCheck {
  check: string;
  [k: string]: unknown;
}

/** What `toZSF()` returns: the root schema, stamped with the version of Zod that wrote it. */
export type ZSF = ZSFSchema & { $zod: string };

export interface ToZSFParams {
  /** Functions to serialize by name as `{ "$fn": name }`. Pass the same map to `fromZSF()`. */
  functions?: Record<string, (...args: any[]) => any>;
  /** Where to read metadata from. Default `z.globalRegistry`. */
  metadata?: $ZodRegistry<Record<string, any>>;
  /** With `false`, leaves out what can't be serialized instead of throwing: a check or message is dropped, and any other schema becomes its inner type or `z.any()`. Default `true`. */
  strict?: boolean;
}

export interface FromZSFParams {
  /** Functions referenced by `{ "$fn": name }`. */
  functions?: Record<string, (...args: any[]) => any>;
  /** Where to register `meta`. Default `z.globalRegistry`. */
  registry?: $ZodRegistry<any>;
  /** With `false`, reads a document from another version of Zod and leaves out what this one can't rebuild, as `toZSF()` does. Default `true`. */
  strict?: boolean;
}

type Ctor = new (def: any) => schemas.$ZodType;

/** Looks up the class a flavor builds, by its name less the `Zod` or `ZodMini` prefix. */
export type ZSFClasses = (name: ZSFClass) => Ctor;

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

/** Every class `fromZSF()` builds, by its name less the `Zod` or `ZodMini` prefix. */
export type ZSFClass =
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
const ALIASES: Record<string, ZSFClass> = { Preprocess: "Pipe" };

// the class a def rebuilds as
function className(def: Record<string, any>, exact: unknown, custom: unknown): ZSFClass | undefined {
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

// def fields that hold schemas, and in what shape
const SCHEMA_FIELDS: Record<string, "one" | "list" | "record"> = {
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

// fields decoded after their node exists, so a `$ref` back to the node resolves to it
const isLate = (type: unknown, key: string): boolean => key === "getter" || (key === "shape" && type === "object");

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

let messageMaps: string[] | undefined;
// the message behind an error map `normalizeParams` made from a string, which it recognizes by source
function messageOf(error: Function): string | undefined {
  messageMaps ??= ["x", { error: "x" }].map((p) => String((util.normalizeParams(p) as { error: unknown }).error));
  if (!messageMaps.includes(String(error))) return undefined;
  const message = error();
  return typeof message === "string" ? message : undefined;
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

// what strict mode refuses, and non-strict mode drops
class Unserializable extends Error {}

///////////////////////////////////////////////////
////////////////     SERIALIZE    /////////////////
///////////////////////////////////////////////////

interface EncodeCtx {
  emitted: Map<schemas.$ZodType, ZSFSchema>;
  nodes: ZSFSchema[];
  ids: Set<string>;
  fnNames: Map<Function, string>;
  metadata: $ZodRegistry<Record<string, any>>;
  strict: boolean;
}

const OMIT: unique symbol = Symbol();

/** Serializes a schema to JSON that mirrors its def. Throws on anything the JSON can't carry, like an unnamed function, unless `strict` is `false`. */
export function toZSF(schema: schemas.$ZodType, params?: ToZSFParams): ZSF {
  const ctx: EncodeCtx = {
    emitted: new Map(),
    nodes: [],
    ids: new Set(),
    fnNames: new Map(),
    metadata: params?.metadata ?? globalRegistry,
    strict: params?.strict ?? true,
  };
  const builtin = builtinFns();
  for (const name of Object.keys(builtin)) ctx.fnNames.set(builtin[name]!, name);
  const fns = params?.functions ?? {};
  for (const name of Object.keys(fns)) {
    if (has(builtin, name)) throw new Error(`toZSF: "${name}" is a built-in function name`);
    ctx.fnNames.set(fns[name]!, name);
  }
  const root = encodeSchema(schema, ctx, "") as ZSFSchema;
  for (const node of ctx.nodes) if (node.$id === undefined) delete node.$id;
  return { $zod: `${version.major}.${version.minor}.${version.patch}`, ...root };
}

function isSchema(v: unknown): v is schemas.$ZodType {
  return typeof v === "object" && v !== null && "_zod" in v && (v as any)._zod.def?.type !== undefined;
}

// runs `fn`; in non-strict mode an unserializable part rolls back what `fn` emitted and returns `fallback()`
function attempt<T>(ctx: EncodeCtx, fn: () => T, fallback: () => T): T {
  const emitted = ctx.emitted.size;
  const nodes = ctx.nodes.length;
  try {
    return fn();
  } catch (e) {
    if (ctx.strict || !(e instanceof Unserializable)) throw e;
    // forget nodes that left the output, so no later `$ref` names one
    let i = 0;
    for (const key of [...ctx.emitted.keys()]) if (i++ >= emitted) ctx.emitted.delete(key);
    ctx.nodes.length = nodes;
    return fallback();
  }
}

// a check passes `fallback: false`, so non-strict mode drops the whole check rather than leaving a schema that can't check
function encodeSchema(s: schemas.$ZodType, ctx: EncodeCtx, path: string, fallback = true): ZSFSchema | ZSFRef {
  const prior = ctx.emitted.get(s);
  if (prior) {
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
  // `$id` first, so a later `$ref` to this node fills it in place
  const node = { $id: undefined } as unknown as ZSFSchema;
  ctx.emitted.set(s, node);
  ctx.nodes.push(node);
  fill(s, node, ctx, path, fallback);
  return node;
}

function fill(s: schemas.$ZodType, node: ZSFSchema, ctx: EncodeCtx, path: string, fallback = true): void {
  const write = () => {
    const exact = s._zod.traits.has("$ZodExactOptional");
    const custom = s._zod.traits.has("$ZodCustomStringFormat");
    // non-strict mode keeps the def, so a subclass comes back as the class it extends
    if (ctx.strict) checkClassOf(s, className(s._zod.def, exact, custom), path);
    encodeDef(s, node, ctx, path);
    if (exact) node.exact = true;
    if (custom) node.custom = true;
    const meta = ctx.metadata.get(s);
    if (meta && Object.keys(meta).length) node.meta = encodeMeta(meta, ctx, `${path}.meta`);
  };
  if (!fallback) {
    write();
    return;
  }
  attempt(ctx, write, () => {
    for (const key of Object.keys(node)) if (key !== "$id") delete node[key];
    // a wrapper becomes what it wraps, anything else accepts anything
    const inner = (s._zod.def as { innerType?: unknown }).innerType;
    if (isSchema(inner) && !ctx.emitted.has(inner)) {
      ctx.emitted.set(inner, node);
      ctx.nodes.push(node);
      fill(inner, node, ctx, path);
    } else node.type = "any";
  });
}

// a rebuilt node is a fresh instance of the class its def names, so anything else would come back different
function checkClassOf(s: schemas.$ZodType | checks.$ZodCheck, expected: string | undefined, path: string): void {
  const constr = (s._zod as any).constr;
  const name = String(constr?.name).replace(/^\$?Zod(Mini)?/, "");
  const subclass = Object.getPrototypeOf(s) !== constr?.prototype;
  if (!subclass && expected !== undefined && (has(ALIASES, name) ? ALIASES[name] : name) === expected) return;
  throw new Unserializable(
    `toZSF: cannot serialize ${subclass ? `a subclass of ${constr?.name}` : `a ${constr?.name}`} at ${path || "the root"}, which would rebuild as ${expected ? `a ${expected}` : "nothing"}`
  );
}

function encodeDef(
  inst: schemas.$ZodType | checks.$ZodCheck,
  out: Record<string, unknown>,
  ctx: EncodeCtx,
  path: string
) {
  const def = inst._zod.def as Record<string, any>;
  // internal memos like a lazy's `_cachedInner`
  const keys = Object.keys(def).filter((k) => !k.startsWith("_"));
  const late = keys.filter((k) => isLate(def.type, k));
  const encoded: Record<string, unknown> = {};
  // in the order `fromZSF()` decodes, so a `$ref` never names a node decoded after it
  for (const key of [...keys.filter((k) => !late.includes(k)), ...late]) {
    const value = encodeField(inst, def, key, ctx, `${path}.${key}`);
    if (value !== OMIT) encoded[key] = value;
  }
  for (const key of keys) if (has(encoded, key)) out[key] = encoded[key];
}

function encodeField(
  inst: schemas.$ZodType | checks.$ZodCheck,
  def: Record<string, any>,
  key: string,
  ctx: EncodeCtx,
  at: string
): unknown {
  const desc = Object.getOwnPropertyDescriptor(def, key)!;
  if (key === "defaultValue" && desc.get) {
    const fn = (desc.get as any)[util.DEFAULT_FN];
    return fn ? encodeFn(fn, ctx, at) : encodeValue(desc.get.call(def), at);
  }
  const value = desc.get ? desc.get.call(def) : desc.value;
  if (value === undefined) return OMIT;
  if (key === "error" && typeof value === "function") {
    // an unnamed error map leaves the default messages
    return (
      messageOf(value) ??
      attempt<unknown>(
        ctx,
        () => encodeFn(value, ctx, at),
        () => OMIT
      )
    );
  }
  if (key === "checks") {
    const list = (value as checks.$ZodCheck[]).flatMap((ch, i) =>
      attempt(
        ctx,
        () => encodeCheck(ch, ctx, `${at}[${i}]`),
        () => []
      )
    );
    return list.length ? list : OMIT;
  }
  if (has(SCHEMA_FIELDS, key)) return encodeChildren(SCHEMA_FIELDS[key]!, value, ctx, at);
  // the constructor rebuilds it, e.g. a format's default pattern
  if ((typeof value === "function" || value instanceof RegExp) && isDerived(inst, key, value)) return OMIT;
  if (typeof value === "function") {
    return value[util.CONSTANT_CATCH] ? encodeValue(value(), at) : encodeFn(value, ctx, at);
  }
  return encodeValue(value, at);
}

function encodeCheck(ch: checks.$ZodCheck, ctx: EncodeCtx, path: string): (ZSFSchema | ZSFRef | ZSFCheck)[] {
  if (isSchema(ch)) return [encodeSchema(ch, ctx, path, false)];
  const def = ch._zod.def as Record<string, any>;
  if (def.check === "describe" || def.check === "meta") {
    // they write to the global registry, which `meta` carries
    if (ctx.metadata === globalRegistry) return [];
    throw new Unserializable(
      `toZSF: a ${def.check}() check at ${path} writes to z.globalRegistry, not the \`metadata\` registry`
    );
  }
  const Class = checkClass(def);
  if (!Class || (ch._zod as any).constr !== Class) {
    throw new Unserializable(
      `toZSF: cannot serialize a check() or superRefine() function at ${path}; use refine() with a named function`
    );
  }
  checkClassOf(ch, (Class as any).name.replace(/^\$Zod/, ""), path);
  const out = {} as ZSFCheck;
  encodeDef(ch, out, ctx, path);
  return [out];
}

function encodeChildren(kind: "one" | "list" | "record", value: any, ctx: EncodeCtx, path: string): unknown {
  if (kind === "one") {
    return value === null ? null : encodeSchema(typeof value === "function" ? value() : value, ctx, path);
  }
  if (kind === "list") {
    return (value as unknown[]).map((v, i) =>
      isSchema(v) ? encodeSchema(v, ctx, `${path}[${i}]`) : encodeValue(v, `${path}[${i}]`)
    );
  }
  if (ctx.strict && Object.getOwnPropertySymbols(value).length) {
    throw new Unserializable(`toZSF: cannot serialize a symbol key at ${path}`);
  }
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(value)) util.assignProp(out, k, encodeSchema(value[k], ctx, `${path}.${k}`));
  return out;
}

// each key on its own, so non-strict mode drops only the keys it can't write
function encodeMeta(meta: Record<string, unknown>, ctx: EncodeCtx, path: string): Record<string, ZSFValue> {
  const out: Record<string, ZSFValue> = {};
  for (const k of Object.keys(meta)) {
    const value = attempt<ZSFValue | typeof OMIT>(
      ctx,
      () => encodeValue(meta[k], `${path}.${k}`),
      () => OMIT
    );
    if (value !== OMIT) util.assignProp(out, k, value);
  }
  return out;
}

// a field is derived when the constructor, given the def without it, fills in an equivalent value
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
  if (rebuilt === value) return true;
  // a closure the constructor rebuilds is a new function with the same source
  if (typeof rebuilt === "function") return typeof value === "function" && String(rebuilt) === String(value);
  return rebuilt instanceof RegExp && value instanceof RegExp && String(rebuilt) === String(value);
}

function encodeFn(fn: Function, ctx: EncodeCtx, path: string): ZSFValue {
  const name = ctx.fnNames.get(fn);
  if (name === undefined) {
    throw new Unserializable(`toZSF: cannot serialize the function at ${path}; name it in the \`functions\` param`);
  }
  return { $fn: name };
}

function encodeValue(v: unknown, path: string): ZSFValue {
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
        throw new Unserializable(`toZSF: cannot serialize a unique symbol at ${path}; use Symbol.for()`);
      }
      return { $symbol: key };
    }
    case "function":
      throw new Unserializable(`toZSF: cannot serialize the function at ${path}`);
  }
  if (v === null) return null;
  if (Array.isArray(v)) return v.map((x, i) => encodeValue(x, `${path}[${i}]`));
  if (v instanceof Date) return { $date: Number.isNaN(v.getTime()) ? "Invalid Date" : v.toISOString() };
  if (v instanceof RegExp) return { $regexp: String(v) };
  if (v instanceof Map) {
    return { $map: [...v].map(([k, x], i) => [encodeValue(k, path), encodeValue(x, `${path}[${i}]`)]) };
  }
  if (v instanceof Set) return { $set: [...v].map((x, i) => encodeValue(x, `${path}[${i}]`)) };
  if (util.isPlainObject(v)) {
    if (Object.getOwnPropertySymbols(v).length) {
      throw new Unserializable(`toZSF: cannot serialize a symbol key at ${path}`);
    }
    const out: Record<string, ZSFValue> = {};
    for (const k of Object.keys(v)) util.assignProp(out, k, encodeValue(v[k], `${path}.${k}`));
    const keys = Object.keys(out);
    return keys.length === 1 && keys[0]!.startsWith("$") ? { $escape: out } : out;
  }
  throw new Unserializable(`toZSF: cannot serialize the ${(v as object).constructor?.name ?? "object"} at ${path}`);
}

///////////////////////////////////////////////////
////////////////    DESERIALIZE   /////////////////
///////////////////////////////////////////////////

interface DecodeCtx {
  classes: ZSFClasses;
  ids: Map<string, schemas.$ZodType>;
  refs: Set<string>;
  fns: Record<string, (...args: any[]) => any>;
  registry: $ZodRegistry<any>;
  strict: boolean;
}

/** @internal Rebuilds a schema from {@link toZSF} output with a flavor's classes. */
export function _fromZSF(doc: ZSF, classes: ZSFClasses, params?: FromZSFParams): schemas.$ZodType {
  const ctx: DecodeCtx = {
    classes,
    ids: new Map(),
    refs: new Set(),
    fns: Object.assign(Object.create(null), params?.functions, builtinFns()),
    registry: params?.registry ?? globalRegistry,
    strict: params?.strict ?? true,
  };
  if (ctx.strict) checkVersion(doc?.$zod);
  const root = decodeSchema(doc, ctx, "");
  for (const ref of ctx.refs) if (!ctx.ids.has(ref)) throw new Error(`fromZSF: no node has the $id "${ref}"`);
  return root;
}

// a newer minor version may add fields this one would ignore without a word
function checkVersion(written: unknown): void {
  const [major, minor] = typeof written === "string" ? written.split(".").map(Number) : [];
  if (major === version.major && minor !== undefined && minor <= version.minor) return;
  throw new Error(
    written === undefined
      ? "fromZSF: the document has no `$zod` version; pass `strict: false` to read it anyway"
      : `fromZSF: the document was written by Zod ${written}, which this version (${version.major}.${version.minor}.${version.patch}) can't read; pass \`strict: false\` to read it anyway`
  );
}

// like `attempt`, for decoding
function tryDecode<T>(ctx: DecodeCtx, fn: () => T, fallback: () => T): T {
  try {
    return fn();
  } catch (e) {
    if (ctx.strict || !(e instanceof Unserializable)) throw e;
    return fallback();
  }
}

function decodeSchema(node: ZSFSchema | ZSFRef, ctx: DecodeCtx, path: string, fallback = true): schemas.$ZodType {
  if (typeof node !== "object" || node === null || Array.isArray(node)) {
    throw new Error(`fromZSF: expected a schema at ${path || "the root"}`);
  }
  if (has(node, "$ref")) {
    const ref = (node as ZSFRef).$ref;
    ctx.refs.add(ref);
    const target = ctx.ids.get(ref);
    if (target) return target;
    // the target is still being built; resolve once parsing starts
    return new (ctx.classes("Lazy"))({ type: "lazy", getter: () => ctx.ids.get(ref) });
  }
  const n = node as ZSFSchema;
  const inst = fallback
    ? tryDecode(
        ctx,
        () => build(n, ctx, path),
        () => {
          // a wrapper becomes what it wraps, anything else accepts anything
          const inner = n.innerType as ZSFSchema | undefined;
          return isNode(inner) ? decodeSchema(inner, ctx, path) : new (ctx.classes("Any"))({ type: "any" });
        }
      )
    : build(n, ctx, path);
  const meta =
    n.meta &&
    tryDecode(
      ctx,
      () => decodeValue(n.meta, ctx, `${path}.meta`),
      () => undefined
    );
  if (meta) ctx.registry.add(inst, meta);
  return inst;
}

function build(n: ZSFSchema, ctx: DecodeCtx, path: string): schemas.$ZodType {
  const def: Record<string, any> = {};
  let late: (() => unknown) | undefined;
  for (const key of Object.keys(n)) {
    const at = `${path}.${key}`;
    if (key === "$id" || key === "$zod" || key === "meta" || key === "exact" || key === "custom") continue;
    if (!isLate(n.type, key)) {
      decodeField(def, key, n[key], ctx, at);
      continue;
    }
    let resolved: unknown;
    const decode = (): unknown => {
      resolved ??= decodeChildren(SCHEMA_FIELDS[key]!, n[key], ctx, at);
      return resolved;
    };
    if (key === "getter") {
      def.getter = decode;
      late = decode;
    } else {
      // a data property once decoded, as a plain `z.object()` shape is
      const get = () => {
        const value = decode();
        util.assignProp(def, key, value);
        return value;
      };
      Object.defineProperty(def, key, { get, enumerable: true, configurable: true });
      late = get;
    }
  }
  const name = className(def, n.exact, n.custom);
  if (!name) throw new Unserializable(`fromZSF: unknown schema type "${def.type}" at ${path || "the root"}`);
  const inst = new (ctx.classes(name))(def);
  if (typeof n.$id === "string") ctx.ids.set(n.$id, inst);
  // decode now, so errors surface here rather than on first parse
  late?.();
  return inst;
}

function decodeField(def: Record<string, any>, key: string, raw: unknown, ctx: DecodeCtx, path: string) {
  if (key === "checks") {
    def.checks = (raw as unknown[]).flatMap((c, i) =>
      tryDecode(
        ctx,
        () => [decodeCheck(c as ZSFCheck, ctx, `${path}[${i}]`)],
        () => []
      )
    );
  } else if (has(SCHEMA_FIELDS, key)) {
    def[key] = decodeChildren(SCHEMA_FIELDS[key]!, raw, ctx, path);
  } else if (key === "error") {
    const error =
      typeof raw === "string"
        ? util.normalizeParams(raw)
        : tryDecode(
            ctx,
            () => ({ error: decodeValue(raw, ctx, path) }),
            () => ({})
          );
    if ((error as { error?: unknown }).error) def.error = (error as { error?: unknown }).error;
  } else if (key === "defaultValue") {
    // the getter `defaultDef` builds, tags and all
    const built = util.defaultDef(def.type, def.innerType, decodeValue(raw, ctx, path));
    Object.defineProperty(def, key, Object.getOwnPropertyDescriptor(built, key)!);
  } else {
    const value = decodeValue(raw, ctx, path);
    util.assignProp(def, key, key === "catchValue" && typeof value !== "function" ? util.constantCatch(value) : value);
  }
}

function decodeCheck(node: ZSFCheck | ZSFSchema | ZSFRef, ctx: DecodeCtx, path: string): checks.$ZodCheck {
  if (has(node, "type") || has(node, "$ref")) return decodeSchema(node as ZSFSchema, ctx, path, false) as any;
  const def: Record<string, any> = {};
  for (const key of Object.keys(node)) decodeField(def, key, (node as ZSFCheck)[key], ctx, `${path}.${key}`);
  const Class = checkClass(def);
  if (!Class) {
    throw new Unserializable(`fromZSF: unknown check "${def.check}${def.format ? `:${def.format}` : ""}" at ${path}`);
  }
  return new Class(def) as any;
}

function decodeChildren(kind: "one" | "list" | "record", raw: any, ctx: DecodeCtx, path: string): unknown {
  if (kind === "one") return raw === null ? null : decodeSchema(raw, ctx, path);
  if (kind === "list") {
    return (raw as unknown[]).map((v, i) =>
      isNode(v) ? decodeSchema(v, ctx, `${path}[${i}]`) : decodeValue(v, ctx, `${path}[${i}]`)
    );
  }
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(raw)) util.assignProp(out, k, decodeSchema(raw[k], ctx, `${path}.${k}`));
  return out;
}

function isNode(v: unknown): v is ZSFSchema | ZSFRef {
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
          throw new Unserializable(`fromZSF: no function named "${x}" at ${path}; pass it in the \`functions\` param`);
        }
        return ctx.fns[x];
      }
      case "$escape":
        return decodePlain(x, ctx, path);
      default:
        throw new Unserializable(`fromZSF: unknown tag "${keys[0]}" at ${path}`);
    }
  }
  return decodePlain(v, ctx, path);
}

function decodePlain(v: object, ctx: DecodeCtx, path: string): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(v)) util.assignProp(out, k, decodeValue((v as any)[k], ctx, `${path}.${k}`));
  return out;
}
