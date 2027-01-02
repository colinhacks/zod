import { renameSync, rmSync } from "node:fs";

const client = "build/client";

// the search index is /api/search's alone, not a public file
renameSync(`${client}/search-index.json`, "build/search-index.json");

// /404 itself is a missing address like any other, which 404.html answers
rmSync(`${client}/404`, { recursive: true });
