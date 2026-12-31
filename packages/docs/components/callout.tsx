import { AlertTriangle, CircleX, Info } from "lucide-react";
import type { ReactNode } from "react";

const types = {
  info: { border: "border-s-blue-500/50", icon: <Info className="size-5 fill-blue-500 text-dk-card" /> },
  warn: { border: "border-s-orange-500/50", icon: <AlertTriangle className="size-5 fill-orange-500 text-dk-card" /> },
  error: { border: "border-s-red-500/50", icon: <CircleX className="size-5 fill-red-500 text-dk-card" /> },
};

type CalloutProps = { type?: keyof typeof types; title?: ReactNode; icon?: ReactNode; children?: ReactNode };

/** A note set apart from the text; a page writes the plain kind as a blockquote. */
export function Callout({ type = "info", title, icon, children }: CalloutProps) {
  return (
    <div
      className={`my-6 flex flex-row gap-2 rounded-lg border border-s-2 bg-dk-card p-3 text-sm text-dk-card-foreground shadow-md ${types[type].border}`}
    >
      {icon ?? types[type].icon}
      <div className="min-w-0 flex-1">
        {title ? <p className="not-prose mb-2 font-medium">{title}</p> : null}
        <div className="text-dk-muted-foreground prose-no-margin">{children}</div>
      </div>
    </div>
  );
}
