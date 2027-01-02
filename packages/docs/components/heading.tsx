import { Link } from "darjeeling/components";
import { Link as LinkIcon } from "lucide-react";
import type { ComponentPropsWithoutRef } from "react";

type Types = "h1" | "h2" | "h3" | "h4" | "h5" | "h6";

export function Heading({ as: As, className = "", ...props }: ComponentPropsWithoutRef<"h1"> & { as: Types }) {
  if (!props.id) return <As className={className} {...props} />;

  return (
    <As className={`flex scroll-m-28 flex-row items-center gap-2 ${className}`} {...props}>
      <Link data-card="" href={`?id=${props.id}#${props.id}`} className="peer">
        {props.children}
      </Link>
      <LinkIcon
        aria-label="Link to section"
        className="size-3.5 shrink-0 text-dk-muted-foreground opacity-0 transition-opacity peer-hover:opacity-100 max-sm:hidden"
      />
    </As>
  );
}
