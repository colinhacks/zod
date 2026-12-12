import type * as errors from "./errors.js";
import type { $ZodMemoizer, $ZodType, $ZodTypeDef, ParseContextInternal, ParsePayload } from "./schemas.js";
import * as util from "./util.js";

export class $ZodCyclicError extends Error {
  constructor() {
    super(`Cannot parse a reference cycle that closes through a transform`);
    this.name = "ZodCyclicError";
  }
}

interface Entry {
  value: unknown;
  /** `null` during the visit's synchronous part, so a hit then is an ancestor; a `Link` while async work is left; then what `record` returns. */
  issues: unknown[] | Link | null;
  /** Set when a back-edge takes it for valid before it finishes. */
  assumed?: boolean;
  /** Set when its own checks fail. */
  failed?: boolean;
}

/** A visit in an async parse, carried on the context because a continuation keeps the one it was given. */
interface Link {
  up: Link | undefined;
  /** Settles once the entry has its issues. */
  done: Promise<unknown> | undefined;
  /** The parents of the visits waiting on this one. */
  waiters: Set<Link> | undefined;
}

interface State {
  /** Weak throughout because `attach` caches a bucket on the schema instance, which outlives the parse. */
  buckets: WeakMap<$ZodType, WeakMap<object, Entry>>;
  /** The same for a pass with checks skipped, whose results a checked pass must never reuse. */
  unchecked: WeakMap<$ZodType, WeakMap<object, Entry>> | undefined;
  /** Nodes a back-edge resolved to before they finished. */
  backEdges: WeakSet<object> | undefined;
  /** Sync visits in progress, so the outermost one knows it is. */
  depth: number;
  /** Set once a node a back-edge took for valid fails after all. */
  stale: boolean;
  /** The pass this one parses again, whose failures it keeps. */
  prev: State | undefined;
  /** Async visits and checks still running, counted since one a union left behind can still fail a node. */
  busy: number;
  /** Settles once `busy` is back to zero. */
  idle: Promise<void> | undefined;
  wake: (() => void) | undefined;
}

/** Keyed off the context object every schema in one parse call already shares. */
const STATE = "~memo";
type WithState = { [STATE]?: State; "~link"?: Link };

const NO_ISSUES: unknown[] = [];

// a value a cycle can close through
function isRef(value: unknown): value is object {
  return value !== null && typeof value === "object";
}

// the issues from `start` on (an encode runs a node's own checks first), each by reference beside its path length since receivers only prepend, or copied while pathless
function record(issues: errors.$ZodRawIssue[], start: number): unknown[] {
  if (issues.length <= start) return NO_ISSUES;
  const out: unknown[] = [];
  for (let i = start; i < issues.length; i++) {
    const iss = issues[i]!;
    out.push(iss.path ? iss : { ...iss }, iss.path?.length);
  }
  return out;
}

// a fresh copy per hand-out, its path cut back to the recorded length
function replay(rec: unknown[], into: errors.$ZodRawIssue[]): void {
  for (let i = 0; i < rec.length; i += 2) {
    const iss = rec[i] as errors.$ZodRawIssue;
    into.push(iss.path ? { ...iss, path: iss.path.slice(iss.path.length - (rec[i + 1] as number)) } : { ...iss });
  }
}

// whether `target` can't finish until `from` does: it is above `from`, or above a visit waiting on something that is
function blockedOn(from: Link | undefined, target: Link): boolean {
  // a wait this visit already has adds no edge, so it can't close a loop
  if (from && target.waiters?.has(from)) return false;
  const seen = new Set<Link>();
  const pending = [from];
  while (pending.length) {
    for (let link = pending.pop(); link && !seen.has(link); link = link.up) {
      if (link === target) return true;
      seen.add(link);
      if (link.waiters) for (const waiter of link.waiters) pending.push(waiter);
    }
  }
  return false;
}

// out of line so the sync path captures nothing more
function waitFor(hit: Entry, link: Link, up: Link | undefined, payload: ParsePayload): Promise<ParsePayload> {
  if (up) {
    link.waiters ??= new Set();
    link.waiters.add(up);
  }
  return link.done!.then(() => {
    replay(hit.issues as unknown[], payload.issues);
    return payload;
  });
}

type Parse = (payload: ParsePayload, ctx: ParseContextInternal) => util.MaybeAsync<ParsePayload>;

function newState(prev: State | undefined): State {
  return {
    buckets: new WeakMap(),
    unchecked: undefined,
    backEdges: undefined,
    depth: 0,
    stale: false,
    prev,
    busy: 0,
    idle: undefined,
    wake: undefined,
  };
}

// an outermost visit's result, unless a node a back-edge took for valid failed after all: then the visit parses again, keeping every node found to fail, so nothing can rest on one being valid
function finish(
  state: State,
  r: ParsePayload,
  start: number,
  input: unknown,
  retry: Parse,
  ctx: ParseContextInternal
): util.MaybeAsync<ParsePayload> {
  if (!state.stale || r.issues.length > start) return r;
  // each pass settles every node the last one failed, so only a chain of failures each hidden behind the last can need more, and that gives up rather than go on
  if (state.prev?.prev?.prev) {
    r.issues.push(util.issue("Invalid input", input, undefined));
    return r;
  }
  r.issues.length = start;
  r.value = input;
  return retry(r, { ...ctx, "~link": undefined, "~memo": newState(state) } as ParseContextInternal);
}

// a node an earlier pass found to fail, which assuming nodes valid can only hide, never cause
function failedBefore(state: State | undefined, inst: $ZodType, input: object, unchecked: unknown): Entry | undefined {
  for (; state; state = state.prev) {
    const hit = (unchecked ? state.unchecked : state.buckets)?.get(inst)?.get(input);
    if (hit && (hit.failed || (hit.issues as unknown[] | null)?.length)) return hit;
  }
  return undefined;
}

function track(state: State, p: Promise<ParsePayload>): Promise<ParsePayload> {
  state.busy++;
  return p.finally(() => {
    if (!--state.busy && state.wake) {
      state.wake();
      state.idle = undefined;
      state.wake = undefined;
    }
  });
}

// in an async parse a node can still be failing in a concurrent visit, so wait for every one first
async function finishLater(
  done: util.MaybeAsync<ParsePayload>,
  state: State,
  start: number,
  input: unknown,
  retry: Parse,
  ctx: ParseContextInternal
): Promise<ParsePayload> {
  while (state.busy) {
    state.idle ??= new Promise((r) => {
      state.wake = r;
    });
    await state.idle;
  }
  return finish(state, await done, start, input, retry, ctx);
}

// an outermost visit decides once nothing it could rest on is still running, and stays sync when nothing is, so a union keeps its option order
function end(
  r: util.MaybeAsync<ParsePayload>,
  state: State,
  start: number,
  input: unknown,
  retry: Parse,
  ctx: ParseContextInternal
): util.MaybeAsync<ParsePayload> {
  return r instanceof Promise || state.busy
    ? finishLater(r, state, start, input, retry, ctx)
    : finish(state, r, start, input, retry, ctx);
}

function ownChecks(
  inst: $ZodType,
  input: object,
  start: number,
  r: ParsePayload,
  ctx: ParseContextInternal
): ParsePayload {
  if (r.issues.length > start) {
    const state = (ctx as WithState)[STATE]!;
    const entry = (ctx.skipChecks ? state.unchecked : state.buckets)?.get(inst)?.get(input);
    if (entry) {
      entry.failed = true;
      if (entry.assumed) state.stale = true;
    }
  }
  return r;
}

const recursive: WeakMap<object, boolean> = /*@__PURE__*/ new WeakMap();

/** What the walk established, in order of certainty: ordered so the strongest answer among children wins. */
const NONE = 0;
const ASSUMED = 1;
const PROVEN = 2;
type Answer = typeof NONE | typeof ASSUMED | typeof PROVEN;

/** Whether this schema's subtree contains a cycle, so one parse can re-enter it. */
function isRecursive(inst: $ZodType, stack: Set<object>, resolve: boolean): Answer {
  const cached = recursive.get(inst);
  if (cached !== undefined) return cached ? PROVEN : NONE;
  // Relative to the walk in progress, so not cached.
  if (stack.has(inst)) return PROVEN;
  stack.add(inst);

  let result: Answer = NONE;
  const check = (child: any) => {
    if (result !== PROVEN && child?._zod) {
      const answer = isRecursive(child, stack, resolve);
      if (answer > result) result = answer;
    }
  };

  // `Reflect.ownKeys` rather than `Object.keys`, so a cycle through a declared symbol key is still seen
  const shape = (sh: object, spread: boolean): Answer => {
    let answer: Answer = NONE;
    for (const key of Reflect.ownKeys(sh)) {
      const desc = Object.getOwnPropertyDescriptor(sh, key);
      // a Proxy can list a key it has no descriptor for, which nothing can parse
      if (!desc) continue;
      // an object resolves its shape by spread, so a key it does not enumerate is never parsed; `z.properties` reads every own key and so keeps them all
      if (spread && !desc.enumerable) continue;
      // resolving runs user code, and a factory mints a fresh subtree per read, so an edge the walk can't follow counts as a cycle
      const child = desc.get ? ASSUMED : desc.value?._zod ? isRecursive(desc.value, stack, resolve) : NONE;
      if (child > answer) answer = child;
    }
    return answer;
  };

  const merge = (answer: Answer) => {
    if (answer > result) result = answer;
  };

  const def = inst._zod.def as any;
  const kind = def.type as $ZodTypeDef["type"];
  switch (kind) {
    case "object": {
      const raw = util.rawShape(def);
      // a def with no raw shape answers `shape` from an accessor of its own, and running that can mint a whole fresh subtree
      merge(raw ? shape(raw, true) : ASSUMED);
      check(def.catchall);
      break;
    }
    case "array":
      check(def.element);
      break;
    case "tuple":
      for (const el of def.items) check(el);
      check(def.rest);
      break;
    case "record":
    case "map":
      check(def.keyType);
      check(def.valueType);
      break;
    case "set":
      check(def.valueType);
      break;
    case "union":
      for (const el of def.options) check(el);
      break;
    case "intersection":
      check(def.left);
      check(def.right);
      break;
    case "optional":
    case "nullable":
    case "default":
    case "prefault":
    case "catch":
    case "readonly":
    case "nonoptional":
    case "promise":
    case "success":
      check(def.innerType);
      break;
    case "pipe":
      check(def.in);
      check(def.out);
      break;
    case "function":
      check(def.input);
      check(def.output);
      break;
    // `$ZodLazy` caches its inner on the def, so a resolved edge is followed exactly
    case "lazy": {
      const inner = def._cachedInner ?? (resolve ? (inst as any)._zod.innerType : undefined);
      // walked with resolution off: one hop sees past the deferral, and a lazy that yields only another unresolved lazy is generative, so it stops there
      merge(inner ? isRecursive(inner, stack, false) : ASSUMED);
      break;
    }
    // a leaf by choice: `parts` are regex fragments, not data positions
    case "template_literal":
    // leaves
    case "string":
    case "number":
    case "int":
    case "boolean":
    case "bigint":
    case "symbol":
    case "undefined":
    case "null":
    case "void":
    case "never":
    case "any":
    case "unknown":
    case "date":
    case "nan":
    case "enum":
    case "literal":
    case "file":
    case "transform":
    case "custom":
      break;
    default: {
      // a new built-in kind becomes a compile error here
      kind satisfies never;
      // a user-defined kind can still hold children, and only its author knows where, so fall back to scanning the def — skipping accessors, since reading one can run user code
      for (const key in def) {
        const desc = Object.getOwnPropertyDescriptor(def, key);
        if (!desc || desc.get) continue;
        const value = desc.value;
        if (!value || typeof value !== "object") continue;
        if (value._zod) check(value);
        else if (Array.isArray(value)) for (const el of value) check(el);
      }
    }
  }

  stack.delete(inst);
  return settle(inst, result);
}

/** An assumed answer must not outlive the resolution that settles it, so only a certain one is cached. */
function settle(inst: $ZodType, answer: Answer): Answer {
  if (answer !== ASSUMED) recursive.set(inst, answer === PROVEN);
  return answer;
}

/**
 * Whether one parse can re-enter this schema, i.e. its subtree contains a cycle.
 * Exported for `z.compile`, which refuses to compile such a schema: cycle
 * breaking is driven from here off state keyed on the parse context, and a
 * generated fast path has no context to key on.
 */
export function isRecursiveSchema(inst: $ZodType): boolean {
  // z.compile never parses, so nothing would ever resolve a lazy for it; it runs once and already treats a throw here as recursive
  return isRecursive(inst, new Set(), true) !== NONE;
}

function bucketFor(buckets: State["buckets"], inst: $ZodType): WeakMap<object, Entry> {
  let bucket = buckets.get(inst);
  if (!bucket) {
    bucket = new WeakMap();
    buckets.set(inst, bucket);
  }
  return bucket;
}

// Set immediately before delegating to core and cleared immediately after, so `alloc` registers only for a visit this module is driving.
let handoff: WeakMap<object, Entry> | undefined;

// Allocated but unfinished entries. `alloc` and the matching pop both happen in the synchronous part of a parse, so they nest even when children are async, and one stack serves every schema.
const open: Entry[] = [];

const memo: $ZodMemoizer = {
  alloc(_inst, payload, empty) {
    const bucket = handoff;
    if (!bucket) return empty;
    handoff = undefined;
    const entry: Entry = { value: empty, issues: null };
    bucket.set(payload.value as object, entry);
    open.push(entry);
    return empty;
  },

  guard(inst) {
    inst._zod.deferred ??= [];
    inst._zod.deferred.push(() => {
      const base = inst._zod.parse;
      const wrapped = (payload: ParsePayload, ctx: ParseContextInternal): util.MaybeAsync<ParsePayload> => {
        // The value is a placeholder a back-edge is still waiting on, so the cycle closes through this transform. Its output can't exist in time to bind.
        if (ctx.direction !== "backward" && isBackEdge(ctx, payload.value)) throw new $ZodCyclicError();
        return base(payload, ctx);
      };
      inst._zod.parse = wrapped;
      if (inst._zod.run === base) inst._zod.run = wrapped;
    });
  },

  attach(inst) {
    let isRecursiveInst: boolean | undefined;
    let rechecked = false;
    // a recursive schema is re-entered many times per pass and its bucket never changes
    let lastBuckets: State["buckets"] | undefined;
    let lastBucket: WeakMap<object, Entry> | undefined;

    // Wraps `parse` in a deferred so it sees the container's final parse. Core's own deferred copies `parse` into `run` when there are no checks, and it ran first, so `run` is patched to match; with checks, `run` reads `parse` dynamically.
    inst._zod.deferred ??= [];
    inst._zod.deferred.push(() => {
      const base = inst._zod.parse;
      let checked: Parse | undefined;
      let run: Parse | undefined;

      const wrapped = (payload: ParsePayload, ctx: ParseContextInternal): util.MaybeAsync<ParsePayload> => {
        if (isRecursiveInst === undefined) {
          const walked = isRecursive(inst, new Set(), false);
          if (walked === NONE) {
            // Nothing here can ever fire, so take it back out.
            inst._zod.parse = base;
            if (inst._zod.run === (run ?? wrapped)) inst._zod.run = checked ?? base;
            return base(payload, ctx);
          }
          // this parse resolves the deferred edges on its own path, so ask once more before latching
          if (walked === PROVEN || rechecked) isRecursiveInst = true;
          else rechecked = true;
        }

        const input = payload.value;
        if (!isRef(input)) return base(payload, ctx);

        let state = (ctx as WithState)[STATE];
        if (!state) {
          state = newState(undefined);
          (ctx as WithState)[STATE] = state;
        }

        // an encode's check-free first pass shares the state through its spread context, so it keeps buckets of its own
        if (ctx.skipChecks) state.unchecked ??= new WeakMap();
        const buckets = ctx.skipChecks ? state.unchecked! : state.buckets;
        // keyed on the pass, since an async visit hands its children a context of their own that must not outlive the parse
        if (lastBuckets !== buckets) {
          lastBuckets = buckets;
          lastBucket = bucketFor(buckets, inst);
        }
        const bucket = lastBucket!;

        const hit = bucket.get(input) ?? (state.prev && failedBefore(state.prev, inst, input, ctx.skipChecks));
        const start = payload.issues.length;
        // a schema with checks decides in `run`, after them
        const top = !checked && (ctx.async ? !(ctx as WithState)["~link"] : !state.depth);
        if (hit) {
          payload.value = hit.value;
          const issues = hit.issues;
          if (Array.isArray(issues)) {
            replay(issues, payload.issues);
          } else if (issues && !blockedOn((ctx as WithState)["~link"], issues)) {
            // a concurrent visit holds the entry and may discard its issues, so reuse them only once it finishes
            const r = waitFor(hit, issues, (ctx as WithState)["~link"], payload);
            return top ? end(r, state, start, input, wrapped, ctx) : r;
          } else {
            // still being parsed by a visit that needs this one: its own checks cover it, so skip them here
            payload.memo = true;
            state.backEdges ??= new WeakSet();
            state.backEdges.add(hit.value as object);
            // taken for valid until it finishes, which the outermost visit checks
            hit.assumed = true;
          }
          // a reuse at the top can rest on a node an earlier visit failed after taking it for valid
          return top ? end(payload, state, start, input, wrapped, ctx) : payload;
        }

        let link: Link | undefined;
        if (ctx.async) {
          link = { up: (ctx as WithState)["~link"], done: undefined, waiters: undefined };
          // a literal key, since a computed one here cost 3x
          ctx = { ...ctx, "~link": link } as ParseContextInternal;
        }

        handoff = bucket;
        const depth = open.length;
        let result: util.MaybeAsync<ParsePayload>;
        state.depth++;
        try {
          result = base(payload, ctx);
        } catch (e) {
          // a throw below skips every pop, and a check that catches it would leave this visit popping a stranger's entry
          open.length = depth;
          throw e;
        } finally {
          handoff = undefined;
          state.depth--;
        }
        // A container that rejected its input outright allocated nothing.
        const entry = open.length > depth ? open.pop()! : undefined;

        // Both paths written out so the sync one allocates no closure. It runs once per node, and capturing here cost more than everything else combined.
        if (result instanceof Promise) {
          const done = track(
            state,
            result.then((r) => {
              if (entry) {
                entry.issues = record(r.issues, start);
                if (entry.assumed && entry.issues.length) state.stale = true;
              }
              return r;
            })
          );
          if (entry && link) {
            link.done = done;
            entry.issues = link;
          }
          return top ? end(done, state, start, input, wrapped, ctx) : done;
        }
        if (entry) {
          entry.issues = record(result.issues, start);
          if (entry.assumed && entry.issues.length) state.stale = true;
        }
        return top ? end(result, state, start, input, wrapped, ctx) : result;
      };

      inst._zod.parse = wrapped;
      if (inst._zod.run === base) inst._zod.run = wrapped;
      else {
        // a node's own checks run here, after its entry is recorded: they and its parse alone decide whether it is valid, not a wrapper's check on the same payload
        checked = inst._zod.run;
        run = (payload, ctx) => {
          const input = payload.value;
          const start = payload.issues.length;
          let state = (ctx as WithState)[STATE];
          const top = !state || (ctx.async ? !(ctx as WithState)["~link"] : !state.depth);
          const r = checked!(payload, ctx);
          state = (ctx as WithState)[STATE];
          if (!state || !isRef(input)) return r;
          if (r instanceof Promise) {
            // a back-edge in an async parse can come after this returns, so ask once it settles
            const done = track(
              state,
              r.then((r) => ownChecks(inst, input, start, r, ctx))
            );
            return top ? end(done, state, start, input, run!, ctx) : done;
          }
          ownChecks(inst, input, start, r, ctx);
          return top ? end(r, state, start, input, run!, ctx) : r;
        };
        inst._zod.run = run;
      }
    });
  },
};

/** The memoizer that gives containers cycle support. `zod` installs it by default; `zod/mini` opts in with `config({ memoizer: memoizer() })`. */
export function memoizer(): $ZodMemoizer {
  return memo;
}

/** Whether this value is a node a back-edge resolved to before it finished. */
export function isBackEdge(ctx: object, value: unknown): boolean {
  const backEdges = (ctx as WithState)[STATE]?.backEdges;
  return backEdges !== undefined && isRef(value) && backEdges.has(value);
}
