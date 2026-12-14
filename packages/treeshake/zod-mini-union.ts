import * as z from "zod/mini"

const schema = z.union([z.object({ a: z.string() }), z.object({ b: z.number() })]);

schema.parse({ a: "asdf" });
