import { CopyMarkdownButton } from "@/components/copy-markdown-button";
import { DocsLayout } from "@/components/docs-layout";
import { resourceSlugs } from "@/components/ecosystem";
import { mdxComponents } from "@/components/mdx";
import { type PageData, PageDataProvider } from "@/components/page-data";
import { Pager } from "@/components/pager";
import { Toc, TocPopover, TocProvider } from "@/components/toc";
import site from "@/docs.config";
import { pageMarkdown } from "@/lib/markdown.server";
import { pageTags } from "@/lib/meta";
import * as server from "@/lib/source.server";
import { fetchStars } from "@/lib/stars.server";
import { loadPage } from "darjeeling/page";
import type { Route } from "darjeeling/route";
import { titleOf } from "darjeeling/site";
import { Github } from "lucide-react";
import { use, useMemo } from "react";

export async function loader({ params }: Route.LoaderArgs) {
  const slug = (params["*"] ?? "").replace(/\/$/, "");
  const page = server.findPage(slug);
  if (!page) throw new Response("Not found", { status: 404 });
  const components: PageData = {
    latestPost: slug === "" ? server.nav.posts[0] : undefined,
    stars: slug === "ecosystem" ? await fetchStars(resourceSlugs) : undefined,
  };
  return {
    slug,
    path: page.path,
    title: page.title ?? "",
    description: page.description,
    markdown: await pageMarkdown(page),
    nav: server.nav,
    neighbours: server.neighbours(slug),
    components,
  };
}

type PageProps = Route.ComponentProps<typeof loader>;

export function meta({ loaderData }: Route.MetaArgs<typeof loader>): Route.MetaDescriptors {
  if (!loaderData) return [];
  const { slug, title, description } = loaderData;
  return [
    ...pageTags({
      title: titleOf(site, slug, title),
      cardTitle: title,
      description,
      address: slug ? `zod.dev/${slug}` : "zod.dev",
      url: `${site.url}/${slug}`,
      type: "website",
    }),
    { name: "keywords", content: "zod,typescript,validation,schema" },
  ];
}

export default function Page({ loaderData }: PageProps) {
  // a link to a heading draws the route again; the page itself hasn't changed, so what was drawn is kept
  return useMemo(() => <DocsPage data={loaderData} />, [loaderData]);
}

function DocsPage({ data }: { data: PageProps["loaderData"] }) {
  const [{ default: Content, toc: headings }] = use(loadPage(data.path, "pages"));
  const toc = useMemo(() => headings.filter((item) => item.depth <= 3), [headings]);
  return (
    <DocsLayout nav={data.nav}>
      <TocProvider toc={toc}>
        {/* the contents' column is held open here, since a long page is painted before it arrives */}
        <div className={`flex w-full min-w-0 flex-col ${toc.length ? "xl:pe-(--toc-width)" : ""}`}>
          {toc.length ? <TocPopover key={data.path} toc={toc} /> : null}
          <article
            key={data.path}
            className={`flex w-full flex-1 flex-col gap-6 px-4 pt-8 md:px-6 md:pt-12 xl:px-12 xl:mx-auto ${toc.length ? "max-w-[860px]" : "max-w-[1120px]"}`}
          >
            {data.title !== "Intro" ? (
              <div className="mb-6">
                <h1 className="text-3xl font-semibold">{data.title}</h1>
                <div className="h-2" />
                <div className="flex items-center gap-2">
                  <CopyMarkdownButton content={data.markdown} />
                  <a
                    href={`https://github.com/colinhacks/zod/edit/main/packages/docs/content/${data.path}`}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1.5 px-2 py-1 text-xs text-dk-muted-foreground hover:text-dk-foreground border border-dk-border rounded hover:bg-dk-muted/50 transition-colors"
                  >
                    <Github className="w-3 h-3" />
                    Edit this page
                  </a>
                </div>
              </div>
            ) : null}
            <div className="prose">
              <PageDataProvider value={data.components}>
                <Content components={mdxComponents} />
              </PageDataProvider>
            </div>
            <div className="flex-1" />
            <Pager {...data.neighbours} />
          </article>
        </div>
        {toc.length ? <Toc key={data.path} toc={toc} /> : null}
      </TocProvider>
    </DocsLayout>
  );
}
