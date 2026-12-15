# Security Policy

## What counts as a vulnerability

Zod treats schemas as trusted code and input as untrusted. A report is in scope when untrusted input alone:

- passes a schema whose documented rules should reject it
- runs arbitrary code, pollutes `Object.prototype`, or replaces the output's prototype
- makes a built-in check, like a format regex, take quadratic or worse time on a string

These are out of scope. Report bugs as public issues:

- **Unbounded input.** Work, stack depth, and errors grow with input size and nesting. Cap payloads before parsing, and put `.max()` first on arrays, sets, and maps.
- **Non-JSON object graphs.** Cycles, shared references, getters, proxies, and custom prototypes come from app code or a non-JSON deserializer.
- **Schemas and code from untrusted sources.** Zod treats a JSON Schema passed to `z.fromJSONSchema()`, a `.regex()` pattern, and every callback as trusted code.
- **Process access.** Zod does not defend against existing code execution or modified globals like `Object.prototype`.

## Reporting a vulnerability

Please report suspected security vulnerabilities privately through GitHub Security Advisories:

https://github.com/colinhacks/zod/security/advisories/new

If you can't use GitHub, email security@zod.dev.

Do not open a public issue for a suspected vulnerability. Include enough detail to reproduce the issue, the affected version or commit, and any known mitigations.

Security fixes are published in the latest release line. Older major versions may receive fixes at maintainer discretion.
