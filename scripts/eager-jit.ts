// Vitest setup for the eager-jit project: every object schema compiles its fast path on its first synchronous parse.

import * as core from "../packages/zod/src/v4/core/index.js";

core.globalConfig.jitWarmup = 0;
