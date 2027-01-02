import { BlogLayout } from "@/components/blog-layout";
import { BlogToc } from "@/components/blog-toc";
import { InlineCodeTitle, stripBackticks } from "@/components/inline-code-title";
import { mdxComponents } from "@/components/mdx";
import { type PageData, PageDataProvider } from "@/components/page-data";
import site from "@/docs.config";
import { formatDate } from "@/lib/format-date";
import { pageTags } from "@/lib/meta";
import { findPost, readContent } from "@/lib/source.server";
import { fetchStars } from "@/lib/stars.server";
import { fetchTweets } from "@/lib/tweets.server";
import { Link } from "darjeeling/components";
import { loadPage } from "darjeeling/page";
import type { Route } from "darjeeling/route";
import { use, useMemo } from "react";

const AUTHOR_URL = "https://x.com/colinhacks";

const LABEL = "text-[11px] font-medium uppercase tracking-[0.16em] text-dk-muted-foreground";

export async function loader({ params }: Route.LoaderArgs) {
  const slug = params.slug ?? "";
  const post = findPost(slug);
  if (!post) throw new Response("Not found", { status: 404 });
  const { path, title, description, author = "Colin McDonnell", date } = post;
  const components: PageData = { tweets: await fetchTweets(await readContent(post)) };
  const stars = await fetchStars(["colinhacks/zod"]);
  return { slug, path, title, description, author, date, components, stars: stars["colinhacks/zod"] };
}

type PostProps = Route.ComponentProps<typeof loader>;

export function meta({ loaderData }: Route.MetaArgs<typeof loader>): Route.MetaDescriptors {
  if (!loaderData) return [];
  const { slug, title, description } = loaderData;
  return pageTags({
    title: stripBackticks(title),
    description,
    address: `zod.dev/blog/${slug}`,
    url: `${site.url}/blog/${slug}`,
    type: "article",
  });
}

export { feedLink as links } from "@/lib/feed";

function MetaLine({ author, date }: { author: string; date: string }) {
  return (
    <p className="flex flex-wrap items-center gap-x-2 text-sm text-dk-muted-foreground">
      <a href={AUTHOR_URL} className="font-medium text-dk-foreground hover:text-[var(--ui-color)]">
        {author}
      </a>
      <span className="opacity-50">·</span>
      <time dateTime={new Date(date).toISOString()}>{formatDate(date, "long")}</time>
    </p>
  );
}

export default function Page({ loaderData }: PostProps) {
  // a link to a heading draws the route again; the post itself hasn't changed, so what was drawn is kept
  return useMemo(() => <BlogPost data={loaderData} />, [loaderData]);
}

function BlogPost({ data }: { data: PostProps["loaderData"] }) {
  const { path, title, author, date, components, stars } = data;
  const [{ default: Content, toc }] = use(loadPage(path, "pages"));
  // h2s plus their h3s, except under Bug fixes where the h3s are long and numerous
  const sections = useMemo(() => {
    let section = "";
    return toc.filter((t) => {
      if (t.depth === 2) section = t.url;
      return t.depth === 2 || (t.depth === 3 && section !== "#bug-fixes");
    });
  }, [toc]);

  return (
    <BlogLayout stars={stars}>
      <main key={path} className="grow container px-4 py-12 md:py-20">
        <div className="mx-auto max-w-5xl lg:grid lg:grid-cols-[minmax(0,1fr)_13rem] lg:gap-12">
          <article className="min-w-0 max-w-3xl">
            <nav aria-label="Breadcrumb" className={LABEL}>
              <Link href="/blog" className="hover:text-[var(--ui-color)]">
                Blog
              </Link>
            </nav>
            <h1 className="mt-4 text-4xl md:text-[52px] font-semibold tracking-[-0.03em] leading-[1.05]">
              <InlineCodeTitle text={title} />
            </h1>
            <div className="mt-4 lg:hidden">
              <MetaLine author={author} date={date} />
            </div>
            <div className="prose blog-prose min-w-0 mt-8">
              <PageDataProvider value={components}>
                <Content components={mdxComponents} />
              </PageDataProvider>
            </div>
            <footer className="mt-12 pt-6 border-t border-dk-border">
              <MetaLine author={author} date={date} />
            </footer>
          </article>
          <aside className="hidden lg:block lg:sticky lg:top-[calc(var(--banner-height)+6rem)] self-start text-sm">
            <dl className="grid gap-y-5">
              <div>
                <dt className={LABEL}>Published</dt>
                <dd className="mt-1">
                  <time dateTime={new Date(date).toISOString()}>{formatDate(date, "long")}</time>
                </dd>
              </div>
              <div>
                <dt className={LABEL}>Author</dt>
                <dd className="mt-1">
                  <a href={AUTHOR_URL} className="hover:text-[var(--ui-color)]">
                    {author}
                  </a>
                </dd>
              </div>
            </dl>
            <BlogToc sections={sections} labelClassName={LABEL} />
          </aside>
        </div>
      </main>
    </BlogLayout>
  );
}
