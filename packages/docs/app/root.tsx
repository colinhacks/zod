import "./global.css";
import interLatin from "@/assets/fonts/inter-latin.woff2?url";
import { Banner } from "@/components/banner";
import { InkeepBubble } from "@/components/inkeep-bubble";
import { NoThemeKey } from "@/components/no-theme-key";
import Scroller from "@/components/scroller";
import { SearchProvider } from "@/components/search";
import { Analytics } from "@vercel/analytics/react";
import { DocsDocument } from "darjeeling/document";
import type { Route } from "darjeeling/route";
import type { ReactNode } from "react";
import fontsCss from "./fonts.css?url";

export const links: Route.LinksFunction = () => [
  { rel: "preload", href: interLatin, as: "font", type: "font/woff2", crossOrigin: "" },
  { rel: "stylesheet", href: fontsCss },
  { rel: "icon", href: "/icon.png", sizes: "1304x1076", type: "image/png" },
  { rel: "apple-touch-icon", href: "/apple-icon.png", sizes: "1304x1076", type: "image/png" },
];

export default function Root({ children }: { children: ReactNode }) {
  return (
    <DocsDocument>
      <Banner id="zod46">
        💎 Zod 4.6 is out! <span>&nbsp;</span>
        <a className="underline" href="/blog/zod-4-6">
          Read the announcement.
        </a>
      </Banner>
      <SearchProvider>{children}</SearchProvider>
      <InkeepBubble />
      <Analytics />
      <Scroller />
      <NoThemeKey />
    </DocsDocument>
  );
}
