import type { Nav, NavItem } from "@/lib/nav";
import site from "@/docs.config";
import { Link } from "darjeeling/components";
import { useLocation } from "darjeeling/route";
import { ArrowRight, Menu, X } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { GitHubMark } from "./github-star-pill";
import { InlineCodeTitle } from "./inline-code-title";
import { Logo } from "./logo";
import { SearchButton, SearchField } from "./search";
import { ThemeToggle } from "./theme-toggle";
import { ghostButton, iconButton } from "./ui";
import { VersionSwitcher } from "./version-switcher";

function SidebarLabel({ children }: { children: ReactNode }) {
  return (
    <p
      className="inline-flex items-center gap-2 mb-2 px-2 mt-8 text-lg font-medium tracking-wide dark:text-white"
      style={{ fontVariant: "all-petite-caps" }}
    >
      {children}
    </p>
  );
}

function SidebarLink({ href, children }: { href: string; children: ReactNode }) {
  const active = useLocation().pathname === href;
  return (
    <Link
      href={href}
      prefetch
      aria-current={active ? "page" : undefined}
      className={`flex rounded-md p-2 text-start [overflow-wrap:anywhere] md:py-1.5 ${
        active
          ? "bg-dk-primary/10 text-dk-primary"
          : "text-dk-muted-foreground transition-colors hover:bg-dk-accent/50 hover:text-dk-accent-foreground/80 hover:transition-none"
      }`}
    >
      {children}
    </Link>
  );
}

const pageLink = ({ title, href }: NavItem) => (
  <SidebarLink key={href} href={href}>
    <span>
      <InlineCodeTitle text={title} />
    </span>
  </SidebarLink>
);

function Sidebar({ nav, open }: { nav: Nav; open: boolean }) {
  return (
    <aside
      id="docs-sidebar"
      data-open={open}
      className="fixed top-[calc(var(--banner-height)+var(--header-height))] z-30 bg-dk-card text-sm md:sticky md:h-[calc(100dvh-var(--banner-height)-var(--header-height))] max-md:inset-x-0 max-md:bottom-0 max-md:bg-dk-background/80 max-md:text-[15px] max-md:backdrop-blur-lg max-md:data-[open=false]:invisible"
    >
      <div className="flex size-full max-w-full flex-col pt-2 md:ms-auto md:w-(--sidebar-width) md:border-e md:pt-4">
        <div className="flex flex-col gap-2 px-4">
          <div className="flex flex-row pt-1 max-md:hidden">
            <Link href="/" className="inline-flex text-[15px] items-center font-medium">
              <Logo />
            </Link>
          </div>
          <VersionSwitcher />
          <SearchField className="rounded-lg font-extralight max-md:hidden" />
        </div>
        <div className="h-full overflow-x-hidden overflow-y-auto scrollbar-quiet p-4 mask-[linear-gradient(to_bottom,transparent,white_12px)]">
          {nav.groups.map(({ label, items }) => (
            <div key={label} className="contents">
              <SidebarLabel>{label}</SidebarLabel>
              {items.map(pageLink)}
            </div>
          ))}
          <SidebarLabel>Blog</SidebarLabel>
          {nav.posts.map(pageLink)}
          <SidebarLink href="/blog">
            <span className="inline-flex items-center gap-1">
              View all
              <ArrowRight className="size-4 shrink-0" />
            </span>
          </SidebarLink>
        </div>
        <div className="flex flex-row items-center justify-between border-t px-4 py-3">
          <a
            href={site.repo}
            rel="noreferrer noopener"
            target="_blank"
            aria-label="GitHub"
            className={`${iconButton} text-dk-muted-foreground`}
          >
            <GitHubMark className="size-5 md:size-4.5" />
          </a>
          <ThemeToggle />
        </div>
      </div>
    </aside>
  );
}

/** Every docs page's frame: the sidebar, which a phone opens from the header, and the page beside it. */
export function DocsLayout({ nav, children }: { nav: Nav; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new page closes the menu
  useEffect(() => setOpen(false), [pathname]);
  return (
    <>
      <header className="sticky top-(--banner-height) z-30 flex h-14 flex-row items-center border-b border-dk-foreground/10 bg-dk-background/80 px-4 backdrop-blur-lg md:hidden">
        <Link href="/" className="inline-flex items-center font-semibold">
          <Logo />
        </Link>
        <div className="flex-1" />
        <SearchButton />
        <button
          type="button"
          aria-label="Toggle Sidebar"
          aria-expanded={open}
          aria-controls="docs-sidebar"
          onClick={() => setOpen((was) => !was)}
          className={`${ghostButton} -me-2 p-1.5`}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </header>
      <div
        className="flex flex-1 flex-row [--header-height:calc(var(--spacing)*14)] md:[--header-height:0px] md:[--sidebar-width:268px] lg:[--sidebar-width:286px] xl:[--toc-width:286px]"
      >
        <Sidebar nav={nav} open={open} />
        {children}
      </div>
    </>
  );
}
