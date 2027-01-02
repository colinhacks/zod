import { Search as SearchIcon } from "lucide-react";
import { type ReactNode, Suspense, createContext, lazy, use, useEffect, useState } from "react";
import { iconButton } from "./ui";

const InkeepSearchBox = lazy(() => import("./inkeep-search"));

const OpenSearch = createContext<() => void>(() => undefined);

/** The search dialog, and the shortcut that opens it: ⌘K, or Ctrl+K. */
export function SearchProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  // its script loads the first time it is asked for
  const [asked, setAsked] = useState(false);
  const show = () => {
    setAsked(true);
    setOpen(true);
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: show only calls state setters, which never change
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key !== "k") return;
      event.preventDefault();
      show();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
  return (
    <OpenSearch value={show}>
      {children}
      {asked ? (
        <Suspense fallback={null}>
          <InkeepSearchBox open={open} onOpenChange={setOpen} />
        </Suspense>
      ) : null}
    </OpenSearch>
  );
}

export function SearchButton({ className = "" }: { className?: string }) {
  return (
    <button type="button" aria-label="Open Search" onClick={use(OpenSearch)} className={`${iconButton} ${className}`}>
      <SearchIcon className="size-5" />
    </button>
  );
}

/** The search button drawn as a field, with its shortcut. */
export function SearchField({ className = "" }: { className?: string }) {
  const [modifier, setModifier] = useState("⌘");
  useEffect(() => {
    if (navigator.userAgent.includes("Windows")) setModifier("Ctrl");
  }, []);
  return (
    <button
      type="button"
      onClick={use(OpenSearch)}
      className={`inline-flex items-center gap-2 border bg-dk-secondary/50 p-1.5 text-sm text-dk-muted-foreground transition-colors hover:bg-dk-accent hover:text-dk-accent-foreground ${className}`}
    >
      <SearchIcon className="ms-1 size-4" />
      Search
      <span className="ms-auto inline-flex gap-0.5">
        {[modifier, "K"].map((key) => (
          <kbd key={key} className="rounded-md border bg-dk-background px-1.5">
            {key}
          </kbd>
        ))}
      </span>
    </button>
  );
}
