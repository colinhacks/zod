import { Link } from "darjeeling/components";
import { ChevronLeft, ChevronRight } from "lucide-react";

type Neighbour = { title: string; href: string; description?: string };

function PagerLink({ page, next }: { page: Neighbour; next?: boolean }) {
  const Icon = next ? ChevronRight : ChevronLeft;
  return (
    <Link
      href={page.href}
      prefetch
      className={`flex flex-col gap-2 rounded-lg border p-4 text-sm transition-colors hover:bg-dk-accent/80 hover:text-dk-accent-foreground @max-lg:col-span-full ${next ? "text-end" : ""}`}
    >
      <span className={`inline-flex items-center gap-1.5 font-medium ${next ? "flex-row-reverse" : ""}`}>
        <Icon className="-mx-1 size-4 shrink-0" />
        {page.title}
      </span>
      <span className="text-dk-muted-foreground truncate">{page.description}</span>
    </Link>
  );
}

/** The pages before and after this one, at its foot. */
export function Pager({ previous, next }: { previous?: Neighbour; next?: Neighbour }) {
  return (
    <div className={`@container grid gap-4 pb-6 ${previous && next ? "grid-cols-2" : "grid-cols-1"}`}>
      {previous ? <PagerLink page={previous} /> : null}
      {next ? <PagerLink page={next} next /> : null}
    </div>
  );
}
