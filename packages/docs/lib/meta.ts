import site from "@/docs.config";
import type { Route } from "darjeeling/route";

type Card = {
  title: string;
  /** The title the card draws, where the page's own has the site's name after it. */
  cardTitle?: string;
  description?: string;
  /** The page's address without the scheme: `zod.dev/basics`. */
  address: string;
  url: string;
  type: "website" | "article";
};

// an apostrophe too, which encodeURIComponent leaves and a card's address has always had encoded
const encode = (text: string) => encodeURIComponent(text).replaceAll("'", "%27");

/** A page's title, description, canonical link, and Open Graph and X tags, with its card drawn by /og.png. */
export function pageTags({ title, cardTitle = title, description, address, url, type }: Card): Route.MetaDescriptors {
  const card = [`title=${encode(cardTitle)}`, `description=${encode(description ?? "")}`, `path=${encode(address)}`];
  const image = `${site.url}/og.png?${card.join("&")}`;
  const describe = (tag: Record<string, string>) => (description ? [{ ...tag, content: description }] : []);
  return [
    { title },
    ...describe({ name: "description" }),
    { tagName: "link", rel: "canonical", href: url },
    { property: "og:title", content: title },
    ...describe({ property: "og:description" }),
    { property: "og:url", content: url },
    { property: "og:site_name", content: site.name },
    { property: "og:image", content: image },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: title },
    { property: "og:type", content: type },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:site", content: site.x?.site },
    { name: "twitter:creator", content: site.x?.creator },
    { name: "twitter:title", content: title },
    ...describe({ name: "twitter:description" }),
    { name: "twitter:image", content: image },
    { name: "twitter:image:width", content: "1200" },
    { name: "twitter:image:height", content: "630" },
    { name: "twitter:image:alt", content: title },
  ];
}
