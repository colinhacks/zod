// fails the build on a page without one title, one description and one canonical link to itself
import { readFileSync, readdirSync } from "node:fs";
import site from "../docs.config.ts";

const client = "build/client";
const files = readdirSync(client, { recursive: true }).map(String);
const pages = files.filter((file) => file.endsWith(".html") && file !== "404.html");

const faults = pages.flatMap((file) => {
  const [head] = readFileSync(`${client}/${file}`, "utf8").split("</head>");
  const address = `${site.url}/${file.replace(/\/?index\.html$/, "")}`;
  const found = (tag: RegExp) => [...head.matchAll(tag)].map(([, value]) => value.trim());
  const titles = found(/<title>([^<]*)/g);
  const descriptions = found(/<meta name="description" content="([^"]*)/g);
  const canonicals = found(/<link rel="canonical" href="([^"]*)/g);
  return [
    titles.length === 1 && titles[0] ? [] : `${address} needs one title`,
    descriptions.length === 1 && descriptions[0] ? [] : `${address} needs one description`,
    canonicals.length === 1 && canonicals[0] === address ? [] : `${address} needs one canonical link, to itself`,
  ].flat();
});

if (faults.length || !pages.length) {
  console.error(`check-head: ${faults.join("\n            ") || `no pages in ${client}`}`);
  process.exit(1);
}
console.log(`check-head: ${pages.length} pages, each with a title, a description and a canonical link`);
