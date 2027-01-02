import { readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";

const client = "build/client";

// the search index is /api/search's alone, not a public file
renameSync(`${client}/search-index.json`, "build/search-index.json");

// darjeeling takes the page's script out of 404.html, but this one's menu, search and theme switch need it; and /404 itself is a missing address like any other
writeFileSync(`${client}/404.html`, readFileSync(`${client}/404/index.html`));
rmSync(`${client}/404`, { recursive: true });
