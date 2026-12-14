# z.compile

AOT compiler for v4 schemas.

## Surface

Two entry points, intentionally non-overlapping:

- `z.compile(schema)` — returns a cloned schema whose `_zod.run` runs an AOT-compiled fast path. On a failure, a second compiled function collects the issues, handing the failing children to the original runtime. Eager compile at call time. Original schema untouched. Clone is a normal `ZodType` — `.parse`, `.safeParse`, `.refine`, `.extend`, intersection, pipe, etc. all work as usual. Note that derivations (`.refine`, `.extend`, `.optional`, `.meta`, …) construct *new* schemas that do not inherit the fast path — compile the final schema, not an intermediate. Never throws: a schema the compiler refuses comes back unchanged and keeps using the runtime parser, matching what global mode already does. `z.compile(schema, { strict: true })` raises the refusal instead, which is what the bench matrix and the fuzzer use to classify a schema.
- `import "zod/compile"` — installs a global post-processor that wraps every newly-constructed schema with a one-shot lazy compile shim. Backed by a subpath export whose backing module is marked `sideEffects: true` in `package.json`.

There is no `z.compile()` no-arg form. Different shapes for different jobs: explicit per-schema compile vs. project-wide opt-in.

### Tree-shaking note

`z.compile` is exported from the main `zod` namespace. Measured against the built dist (esbuild and Rollup, minified): both bundlers fully drop `core/compile.ts` (~25-28 KB minified) from a namespace import when `z.compile` is unused — the earlier concern that namespace imports retain the compiler did not survive measurement. The cost only materializes when the namespace object escapes static analysis (re-exporting the whole namespace, dynamic property access). The side-effect module `zod/compile` is retained only when imported, via the `sideEffects` allowlist in `package.json`. Decision: `z.compile` stays on the main namespace.

## Failure model

The compiled fast path is a happy-path validator. It returns the parsed/transformed output or an `INVALID` sentinel, and holds no failure handling of its own.

On `INVALID`, the wrapper runs the schema's **collector**, compiled on the first failure and kept:

- It walks the containers above every array in compiled code, and checks each other child as one **unit** with the fast path's own codegen.
- A failed unit goes to the runtime (`child._zod.run` with the parse's context), and each container merges the results through the runtime's own handlers (`handlePropertyResult`, `handleArrayResult`).
- A unit that hoists a callback, a regex or a validator goes to the runtime unchecked, since it already ran once in the fast path. A cheaper unit is checked again, so a failing one reads its input's properties three times rather than twice, which a getter or a Proxy trap can observe.
- Objects with no array below them, checks of their own, a catchall or strict keys are units, as are tuples, unions, intersections and records.
- A schema with no array has no collector, and its failure runs the whole runtime as before. So does a root that fails its own type check, and a caller passing `abortEarly`.

`INVALID` is not uniformly a rejection, so codegen tracks a `definite` flag and `z.validate` skips its interpreted fallback only while it survives. Two things clear it. Any hoisted **user callback** — a refine, transform, custom predicate, catch value or lazy getter — clears it through `addUserConstant`, because that callback can throw and generated code can return `INVALID` before ever reaching it, so the rejection is no longer proof the interpreter would have rejected rather than thrown. The gap that keeps this necessary is the **check chain**: a continuable issue such as `.min()` does not settle the interpreter's walk, so `z.string().min(5).refine(boom)` on `"ab"` reaches the refine and throws, where generated code returned `INVALID` at the failed `.min()`. Between *children* the two now agree — #6544 gave the interpreter the same first-failure exit — so the sibling case alone would no longer justify the flag. A **runtime island** and a **record key whose own compile is not definite** clear it directly, for the same reason applied to a construct rather than a callback. An **intersection** clears it for the stronger reason below. What survives is the callback-free subset — type, range and format checks, enums, literals, unions, and object, array and tuple members — which is the shape a type guard is usually asked about.

The transform case is why the flag exists rather than a throw in generated code: a transform handing back a thenable must keep answering `INVALID`, because the interpreter's own union falls through to the next branch there instead of propagating. `compile-differential` pins that.

An intersection's `INVALID` can also stand for input the interpreter accepts. The interpreter drops an `unrecognized_keys` or record `invalid_key` issue that only one side raises, and throws on an unmergeable merge, so a compiled intersection can reject what the interpreter strips and accepts. Codegen tracks this per subtree as `bails`, and each construct that reads `INVALID` as a miss passes a bailing child's `INVALID` up to the fallback instead of consuming it:

- a union's options before the last
- an optional whose inner substitutes a value for `undefined`
- an object key or tuple slot that turns a failure on absent input into `undefined` or truncation
- a record key's numeric retry and loose pass-through

A catch clears the flag, since it re-runs its inner on the interpreter whenever the fast path rejects. Callbacks and islands don't set it. Advancing past them changes only throw versus success for a callback that throws, so unions of refine, transform and catch options keep their fast path.

Consequences:

- 100% error parity with uncompiled Zod by construction. Compiled code never builds an issue: each one comes from a failing child's runtime run, merged by the runtime's handlers. We don't maintain a second error-path implementation, which is the main reason this design is preferable to arktype's dual `Allows` + `Apply` codegen.
- User-supplied `.refine` / `.transform` / `.superRefine` callbacks run **at most twice** on invalid input — once in the fast path, once on the runtime. This matches Zod's existing Standard Schema sync-then-async behavior. The bound is enforced, including under global mode where every nested schema carries its own compiled wrapper: before a child goes to the runtime the parse ctx is flagged, and downstream compiled wrappers skip their fast paths for the rest of that parse. Two gaps remain. A `z.lazy()` or a runtime island runs its child with a fresh context, so under global mode a child that fails there can still run a callback three times. A `.catch()` that recovered in the fast path has already run its inner twice, compiled and then on the runtime, and runs it a third time when another child fails.
- Success-path *value* parity is the compiler's responsibility, verified via differential tests against the runtime (key order, `undefined`-valued vs absent keys, array holes, frozenness, and NaN/-0 included — plus a per-fixture assertion that the fast path actually produced the value rather than silently falling back). It is not free; it has to be earned per schema type and per check.
- Anything the fast path can't model *exactly* raises `ZodCompileUnsupportedError` at codegen time, which `compile()` absorbs by returning the schema uncompiled unless `strict` is set — there are no silently-dead always-fallback fast paths and no plain `Error` escapes, and a `new Function` failure (malformed codegen, CSP rejection) is converted to the same type. Containers island unsupported children; unions don't (a falsely-rejecting branch would corrupt match semantics), and `z.xor` always falls back for the same reason. Custom `when`-gated checks, NaN/Invalid-Date comparison bounds, and `__proto__` shape/record keys also force fallback.
- String formats are classified by an **allowlist** of formats whose `def.pattern` is the complete check, not by whether a pattern exists. Several formats advertise a shape-only pattern and validate the rest separately — `credit_card` (Luhn digit), `iban` (mod-97 checksum), `base64`, `base64url`, `jwt`, `ipv6`, `cidrv6`, `url` — and those hoist the runtime validator instead. A custom format compiles `def.fn`, the predicate the runtime itself calls, rather than trusting the pattern it was built from. A format that appears in neither list loses its fast path rather than compiling to a regex that accepts more than the runtime does.

## Scope cuts

- **Forward direction only.** Codec encode / `ctx.direction === "backward"` paths skip the fast path and go straight to the runtime. The wrapper checks `ctx.direction` and bails on backward. Add backward codegen later if benches motivate it.
- **No async.** The compiler eagerly throws if it encounters an async refinement, transform, or check during the codegen walk. There is no affordance for promises anywhere in generated code. `safeParseAsync` skips the fast path.
- **jitless.** Global mode respects `config().jitless`: the shim restores the runtime parser instead of compiling, so `import "zod/compile"` is inert in CSP/no-eval environments. Calling `z.compile(schema)` explicitly remains an explicit opt-in to `new Function`; under CSP the raw `EvalError` is converted to `ZodCompileUnsupportedError`, which the default entry point absorbs like any other refusal.
- **No recursive schemas.** A schema whose subtree contains a cycle is refused at codegen and parses through the runtime. Input containing a reference cycle terminates because the memoizer registers each in-progress output before its children run, keyed on the parse context every schema in that call shares; a generated fast path takes an input and returns a value, so it has no context to key on and would follow the cycle until the stack ran out. A compiled node also hands back to the runtime when the value it receives is a memoizer back edge, so a transform sitting on a cycle still raises `$ZodCyclicError` from its own parse. Supporting this properly means threading the parse context and `memo.alloc` into generated containers.

## Output construction

Generated code always builds new objects and arrays; it never mutates input or `payload.value`. Justified by `packages/bench/compile-passthrough.ts` and `packages/bench/compile-output.ts`: build-new wins or ties mutate-in-place across every benchmarked shape, and produces predictable semantics (callers can mutate the returned value freely).

The wrapper only writes to `payload.value` after the fast path returns a non-INVALID result. No partial-mutation corruption window.

## Global mode mechanics

`import "zod/compile"` sets `globalConfig.postProcessor` to the compile function. The schema constructor in `core.ts` (the `_` function) invokes the post-processor once per construction, after `init()` walks the inheritance chain and `_zod.deferred` flushes.

The post-processor does **not** compile eagerly. It installs a one-shot `_zod.run` shim that compiles on first parse and overwrites itself. This avoids paying compile cost for the N-1 throwaway intermediate schemas in any builder chain (`z.string().min(3).max(10).regex(...)` is four constructor calls; only the last is ever used). Mirrors the existing object JIT (`generateFastpass`) pattern.

Reentrancy: the post-processor short-circuits when a module-local `compiling` flag is set, so internal schema construction during a compile pass (e.g. via `util.clone`) doesn't recurse.

## Code sharing with the runtime

Where the compiler emits a check whose logic also lives in `util.*` or the runtime parser, hoist the runtime function via `addConstant(ctx, fn)` and emit a call. One source of truth; future fixes propagate automatically; eliminates the silent-drift class of bug that fix(v4) commits keep producing.

Already done: `util.floatSafeRemainder` for `multipleOf`, the def's own `defaultValue` getter for a default (read once, as the runtime does; a primitive constant default is inlined), `parseValidURL`, `isValidBase64`, `isValidBase64URL`, `isValidJWT`, hoisted regex patterns for string formats, and hoisted user `.refine` / `.transform` / `.overwrite` functions.

Inline only when the operation is 1–3 bytecodes of language-native ops (`typeof`, `===`, `Array.isArray`, `instanceof`, basic comparisons, property access). Wrapping `typeof x === "string"` in a util call would be strictly worse.

For the Apply-mode work (if it ever happens), every issue-emission site should call a hoisted issue-builder from the runtime — `util.finalizeIssue`, `util.prefixIssues`, the canonical payload shapes for `invalid_type` / `too_small` / `too_big` etc. Issue construction is in cold branches; call overhead doesn't matter; parity matters a lot.

## Composability

The clone returned by `z.compile(schema)` is a normal Zod schema. It can be embedded anywhere — `z.object({ field: compiled })`, intersected, piped, etc. Inside an uncompiled parent the fast path is still invoked but loses much of its win: the parent re-pays the per-field payload allocation, path tracking, and `_zod.run` dispatch overhead. To get whole-graph performance, compile the outermost schema or enable global mode.

Children of the cloned schema are shared by reference with the original. `z.compile(schema)` is a snapshot operation. Mutating the original (`s.refine(...)` returns a new schema, etc.) does not affect the clone and vice versa.

## Non-goals

- **Two compiled codegens per node (arktype-style `Allows` + `Apply`).** Declined; see [The failure path](#the-failure-path). The runtime-fallback model gets us error parity without the maintenance cost of a parallel error-path codegen.
- **Returning a function instead of a schema.** Considered. Returning a schema preserves chaining and composition, integrates with Standard Schema via the existing `safeParse → _zod.run` path, and lets the fast path be exposed transparently with no parallel API surface.
- **In-place mutation of the input schema.** Considered. Cloning avoids the mutation-surprise footgun for library code that takes user schemas as inputs.
- **Public `globalConfig.postProcessor`.** Internal implementation detail. Not documented as part of the public config surface. If multiple consumers ever need to register hooks, this becomes a registry, not a single slot.

## The failure path

A failing compiled parse used to re-walk the whole input on the runtime. On collection-heavy input that walk was most of the cost: about 65% of a failing `safeParse` on ArkType's `items` input. The collector replaces it where it pays.

Measured on ArkType's invalid inputs against `main` at e328b699 (Node 24, minimum of 8 interleaved processes):

| input | `safeParse().error.issues` | `safeParse().issues` |
| --- | --- | --- |
| items: 100 objects, one bad | 4,753 → 2,373 ns | 3,685 → 1,341 ns |
| product: 16 issues | 12.6 → 12.3 µs | 11.0 → 10.8 µs |
| moltar: no array, so no collector | 1,426 → 1,432 ns | 502 → 499 ns |
| patterns: a regex on a 10k-char string | 61.1 → 61.1 µs | 59.5 → 59.8 µs |

Valid parses are unchanged, since the fast path's generated code is byte-identical. A schema's first failure compiles its collector once: 31 µs for `items`, 363 µs for `product`.

Why it's shaped this way:

- **A second function, not a collecting fast path.** Built into the fast path itself, the failure branches took `moltar`'s parser past V8's 460-byte inlining limit, and its valid parse went from 12 to 25 ns. Once those branches had run in a process, V8 kept them live, and valid `items` slowed from 563 to 702 ns. A separate function avoids both. ArkType's `Allows` and `Apply` traversals are split the same way.
- **A unit that calls out goes straight to the runtime.** Compiled code never builds an issue, so a failing unit always runs on the runtime too. Checking a callback, a regex or a validator again in the collector would make that a third run. That's why `patterns` gains nothing: its failing regex still runs twice, never three times.
- **Only containers above an array are walked.** Merging a key through the runtime's handler costs more than the runtime's own walk of a small object, and a failing leaf's runtime work is the same either way. `product` spends its time on its 16 failing leaves and six URL checks. An array of 100 objects with one bad one skips 99 runtime element walks.
- **Issues still come from the runtime.** Building them in compiled code would take a second issue path through every check, an estimated 2.5–4.5 KB gzipped for compile users. What remains of a failing parse after the walk is finalizing issues and building the error, which no codegen removes.

## Runtime islands

Object, tuple, array, record (value side), intersection, and catch codegen route children through `compileChild`. A child that throws `ZodCompileUnsupportedError` is rolled back and replaced with a hoisted runtime call (`runtimeRun(schema, value)`), so one unsupported leaf doesn't abort compilation of the surrounding structure. Unions and discriminated unions deliberately do **not** island: first-match/exactly-one semantics require per-branch failures to mean "the runtime would reject", not "couldn't compile".
