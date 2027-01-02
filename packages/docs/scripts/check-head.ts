// every page needs a title, a description, and a canonical link to its own address; run after the build, on its output
import { readFileSync, readdirSync } from "node:fs";
import site from "../docs.config.ts";

const client = "build/client";
const faults: string[] = [];
const files = readdirSync(client, { recursive: true }).map(String);
const pages = files.filter((file) => file.endsWith(".html") && file !== "404.html");

for (const file of pages) {
  const head = readFileSync(`${client}/${file}`, "utf8").split("</head>")[0];
  const address = `${site.url}/${file.replace(/\/?index\.html$/, "")}`;
  if (!/<title>[^<]+<\/title>/.test(head)) faults.push(`${address} has no title`);
  if (!/<meta name="description" content="[^"]+"/.test(head)) faults.push(`${address} has no description`);
  if (!head.includes(`<link rel="canonical" href="${address}"/>`))
    faults.push(`${address} has no canonical link to itself`);
}

if (faults.length || !pages.length) {
  console.error(`check-head: ${faults.join("\n            ") || `no pages in ${client}`}`);
  process.exit(1);
}
console.log(`check-head: ${pages.length} pages, each with a title, a description and a canonical link`);
