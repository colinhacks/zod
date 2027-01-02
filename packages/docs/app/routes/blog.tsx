import { BlogLayout } from "@/components/blog-layout";
import { InlineCodeTitle } from "@/components/inline-code-title";
import site from "@/docs.config";
import { BLOG_DESCRIPTION } from "@/lib/feed";
import { formatDate } from "@/lib/format-date";
import { pageTags } from "@/lib/meta";
import { posts as allPosts } from "@/lib/source.server";
import { fetchStars } from "@/lib/stars.server";
import { Link } from "darjeeling/components";
import type { Route } from "darjeeling/route";
import { titleOf } from "darjeeling/site";

export async function loader() {
  const stars = await fetchStars(["colinhacks/zod"]);
  return {
    stars: stars["colinhacks/zod"],
    posts: allPosts.map(({ url, title, description, date }) => ({ url, title, description, date })),
  };
}

export const meta = (): Route.MetaDescriptors =>
  pageTags({
    title: titleOf(site, "blog", "Blog"),
    cardTitle: "Blog",
    description: BLOG_DESCRIPTION,
    address: "zod.dev/blog",
    url: `${site.url}/blog`,
    type: "website",
  });

export { feedLink as links } from "@/lib/feed";

export default function BlogIndexPage({ loaderData: { stars, posts } }: Route.ComponentProps<typeof loader>) {
  return (
    <BlogLayout stars={stars}>
      <main className="grow container px-4 py-16 md:py-24">
        <div className="mx-auto max-w-4xl">
          <h1 className="flex items-baseline justify-between text-[11px] font-medium uppercase tracking-[0.18em] text-dk-muted-foreground">
            Blog
            <span className="flex items-baseline gap-4">
              <a href="/blog/rss.xml" className="hover:text-[var(--ui-color)] transition-colors">
                RSS
              </a>
              <span className="tabular-nums">{posts.length} posts</span>
            </span>
          </h1>
          <ul>
            {posts.map((post) => (
              <li key={post.url} className="border-b border-dk-border">
                <Link
                  href={post.url}
                  prefetch
                  className="group grid gap-x-10 gap-y-3 py-9 md:grid-cols-[minmax(0,1fr)_9rem] md:py-11 items-baseline"
                >
                  <div>
                    <h2 className="text-3xl md:text-[42px] font-semibold tracking-[-0.03em] leading-[1.05] group-hover:text-[var(--ui-color)] transition-colors">
                      <InlineCodeTitle text={post.title} />
                    </h2>
                    {post.description ? (
                      <p className="mt-4 text-dk-muted-foreground text-[17px] leading-relaxed max-w-[54ch]">
                        {post.description}
                      </p>
                    ) : null}
                  </div>
                  <time
                    dateTime={new Date(post.date).toISOString()}
                    className="text-sm text-dk-muted-foreground tabular-nums md:text-right md:pt-2 order-first md:order-none"
                  >
                    {formatDate(post.date)}
                  </time>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </main>
    </BlogLayout>
  );
}
