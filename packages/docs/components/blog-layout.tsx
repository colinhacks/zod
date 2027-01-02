import { Link } from "darjeeling/components";
import { ChevronDown } from "lucide-react";
import { type ReactNode, useState } from "react";
import { GitHubStarPill } from "./github-star-pill";
import { Logo } from "./logo";
import { SearchButton, SearchField } from "./search";
import { ThemeToggle } from "./theme-toggle";
import { iconButton } from "./ui";

/** The blog's frame: a bar over the page, whose theme switch is behind a menu on a narrow screen. */
export function BlogLayout({ stars, children }: { stars?: number; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-1 flex-col pt-14">
      <header
        id="blog-header"
        className={`fixed left-1/2 top-(--banner-height) z-40 box-content w-full max-w-[1400px] -translate-x-1/2 border-b border-dk-foreground/10 bg-dk-background/80 backdrop-blur-lg transition-shadow lg:mt-2 lg:w-[calc(100%-1rem)] lg:rounded-2xl lg:border ${open ? "shadow-lg" : "shadow-sm"}`}
      >
        <div className="flex h-14 w-full flex-row items-center px-4 lg:h-12">
          <Link href="/" className="inline-flex items-center font-semibold">
            <Logo />
          </Link>
          <div className="flex flex-1 flex-row items-center justify-end gap-1.5">
            <SearchButton className="lg:hidden" />
            <SearchField className="w-full max-w-[240px] rounded-full max-lg:hidden" />
            <ThemeToggle className="p-1 max-lg:hidden" />
          </div>
          <div className="ms-1.5">
            <GitHubStarPill repo="colinhacks/zod" stars={stars} />
          </div>
          <button
            type="button"
            aria-label="Toggle Menu"
            aria-expanded={open}
            onClick={() => setOpen((was) => !was)}
            className={`${iconButton} -me-2 lg:hidden ${open ? "bg-dk-accent/50" : ""}`}
          >
            <ChevronDown className={`size-5 transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
          </button>
        </div>
        {/* a closed row of no height, so opening and closing both animate */}
        <div
          inert={!open}
          className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out lg:hidden ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"}`}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="flex flex-row justify-end p-4 max-sm:pt-6">
              <ThemeToggle className="p-1" />
            </div>
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}
