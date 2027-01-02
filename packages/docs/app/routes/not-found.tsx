import { DocsLayout } from "@/components/docs-layout";
import * as server from "@/lib/source.server";
import type { Route } from "darjeeling/route";

export const loader = () => ({ nav: server.nav });

export const meta = (): Route.MetaDescriptors => [
  { title: "Page not found | Zod" },
  { name: "robots", content: "noindex" },
];

export default function NotFound({ loaderData }: Route.ComponentProps<typeof loader>) {
  return (
    <DocsLayout nav={loaderData.nav}>
      <article className="flex w-full min-w-0 flex-1 flex-col gap-6 px-4 pt-8 md:px-6 md:pt-12 xl:px-12 xl:mx-auto max-w-[1120px]">
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
          <h1 className="text-6xl font-bold text-dk-foreground border-none py-0!">404</h1>
          <p className="mt-4 text-lg text-dk-muted-foreground">This page could not be found.</p>
        </div>
      </article>
    </DocsLayout>
  );
}
