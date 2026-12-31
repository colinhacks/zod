import type { TOCItemType } from "darjeeling/components";
import { ChevronRight, Text } from "lucide-react";
import { type ReactNode, type RefObject, createContext, use, useCallback, useEffect, useRef, useState } from "react";

const idOf = (item: TOCItemType) => item.url.slice(1);

const ActiveIds = createContext<string[]>([]);

/** Follows which of the page's headings are in view, for the list beside the page and the one above it. */
export function TocProvider({ toc, children }: { toc: TOCItemType[]; children: ReactNode }) {
  const [active, setActive] = useState<string[]>([]);
  useEffect(() => {
    const ids = toc.map(idOf);
    let visible: string[] = [];
    const headings = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          visible = visible.filter((id) => id !== target.id);
          if (isIntersecting) visible.push(target.id);
        }
        if (visible.length) setActive(ids.filter((id) => visible.includes(id)));
      },
      { rootMargin: "-20px 0% -40% 0%", threshold: 1 }
    );
    for (const id of ids) {
      const heading = document.getElementById(id);
      if (heading) headings.observe(heading);
    }

    // the last sections never reach the band above, so the page's end marks everything from the first active one
    const end = document.body.appendChild(document.createElement("div"));
    end.style.height = "1px";
    end.style.marginTop = "-1px";
    const bottom = new IntersectionObserver(
      ([{ isIntersecting }]) => {
        if (isIntersecting) setActive((was) => (was.length ? ids.slice(ids.indexOf(was[0])) : ids.slice(-1)));
      },
      { rootMargin: "0px 0px 6px 0px" }
    );
    bottom.observe(end);

    return () => {
      headings.disconnect();
      bottom.disconnect();
      end.remove();
      setActive([]);
    };
  }, [toc]);
  return <ActiveIds value={active}>{children}</ActiveIds>;
}

type Marked = { top: number; height: number };

const linkTo = (list: HTMLElement, item: TOCItemType) =>
  list.querySelector<HTMLAnchorElement>(`a[href="${CSS.escape(item.url)}"]`);

/** Where an entry's text starts and ends in the list. */
function extent(link: HTMLElement) {
  const { paddingTop, paddingBottom } = getComputedStyle(link);
  return {
    top: link.offsetTop + Number.parseFloat(paddingTop),
    bottom: link.offsetTop + link.clientHeight - Number.parseFloat(paddingBottom),
  };
}

/** The stretch of the rail beside the active entries, measured again whenever the list changes size. */
function useMarked(list: RefObject<HTMLElement | null>, toc: TOCItemType[]) {
  const active = use(ActiveIds);
  const [marked, setMarked] = useState<Marked>({ top: 0, height: 0 });
  const measure = useCallback(() => {
    const element = list.current;
    if (!element?.clientHeight) return;
    const extents = toc
      .filter((item) => active.includes(idOf(item)))
      .flatMap((item) => linkTo(element, item) ?? [])
      .map(extent);
    if (!extents.length) return setMarked({ top: 0, height: 0 });
    const top = Math.min(...extents.map((e) => e.top));
    setMarked({ top, height: Math.max(...extents.map((e) => e.bottom)) - top });
  }, [list, toc, active]);
  useResize(list, measure);
  return marked;
}

function useResize(ref: RefObject<HTMLElement | null>, measure: () => void) {
  useEffect(() => {
    if (!ref.current) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref, measure]);
}

/** Keeps the last active entry in the middle of the list's own scrolling box. */
function useFollow(list: RefObject<HTMLElement | null>, toc: TOCItemType[]) {
  const last = use(ActiveIds).at(-1);
  useEffect(() => {
    const box = list.current?.parentElement;
    const item = toc.find((item) => idOf(item) === last);
    const link = item && list.current && linkTo(list.current, item);
    if (!box || !link) return;
    box.scrollTo({ top: link.offsetTop - (box.clientHeight - link.clientHeight) / 2, behavior: "smooth" });
  }, [list, toc, last]);
}

const RAIL = "bg-dk-foreground/10";

const railOf = (item: TOCItemType) => (item.depth >= 3 ? 10 : 0);

function TocLink({
  item,
  className = "",
  indent,
  children,
  onClick,
}: { item: TOCItemType; className?: string; indent: number; children?: ReactNode; onClick?: () => void }) {
  const active = use(ActiveIds).includes(idOf(item));
  return (
    <a
      href={item.url}
      aria-current={active ? "location" : undefined}
      onClick={onClick}
      style={{ paddingInlineStart: indent }}
      className={`toc-link prose py-1.5 text-sm transition-colors [overflow-wrap:anywhere] first:pt-0 last:pb-0 ${active ? "text-dk-primary" : "text-dk-muted-foreground"} ${className}`}
    >
      {children}
      {item.title}
    </a>
  );
}

/** The entries over a rail that steps in with each level. */
function SteppedList({ toc }: { toc: TOCItemType[] }) {
  const list = useRef<HTMLDivElement>(null);
  const marked = useMarked(list, toc);
  useFollow(list, toc);
  const [rail, setRail] = useState<{ d: string; width: number; height: number }>();
  const measure = useCallback(() => {
    const element = list.current;
    if (!element?.clientHeight) return;
    let d = "";
    let width = 0;
    let height = 0;
    for (const item of toc) {
      const link = linkTo(element, item);
      if (!link) continue;
      const { top, bottom } = extent(link);
      const x = railOf(item) + 1;
      d += `${d ? "L" : "M"}${x} ${top} L${x} ${bottom} `;
      width = Math.max(width, x + 1);
      height = Math.max(height, bottom);
    }
    setRail({ d, width, height });
  }, [toc]);
  useResize(list, measure);
  const mask =
    rail &&
    `url("data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${rail.width} ${rail.height}"><path d="${rail.d}" stroke="black" stroke-width="1" fill="none" /></svg>`
    )}")`;
  return (
    <>
      {rail ? (
        <div
          aria-hidden
          className="absolute start-0 top-0"
          style={{ width: rail.width, height: rail.height, maskImage: mask }}
        >
          <div className="bg-dk-primary transition-all" style={{ marginTop: marked.top, height: marked.height }} />
        </div>
      ) : null}
      <div ref={list} className="flex flex-col">
        {toc.map((item, i) => {
          const at = railOf(item);
          const above = railOf(toc[i - 1] ?? item);
          const below = railOf(toc[i + 1] ?? item);
          return (
            <TocLink
              key={item.url}
              item={item}
              className="relative"
              indent={item.depth <= 2 ? 14 : item.depth === 3 ? 26 : 36}
            >
              {at !== above ? (
                <svg aria-hidden="true" viewBox="0 0 16 16" className="absolute -top-1.5 start-0 size-4">
                  <line x1={above} y1="0" x2={at} y2="12" className="stroke-dk-foreground/10" strokeWidth="1" />
                </svg>
              ) : null}
              <span
                aria-hidden
                className={`absolute w-px ${RAIL} ${at !== above ? "top-1.5" : "top-0"} ${at !== below ? "bottom-1.5" : "bottom-0"}`}
                style={{ insetInlineStart: at }}
              />
            </TocLink>
          );
        })}
      </div>
    </>
  );
}

const BELOW_BARS = "top-[calc(var(--banner-height)+var(--header-height))]";

/** "On this page", beside the page from 80rem. */
export function Toc({ toc }: { toc: TOCItemType[] }) {
  return (
    <div
      className={`sticky ${BELOW_BARS} h-[calc(100dvh-var(--banner-height)-var(--header-height))] -ms-(--toc-width) pb-2 pt-12 max-xl:hidden`}
    >
      <div className="flex h-full w-(--toc-width) max-w-full flex-col gap-3 pe-4">
        <h3 className="inline-flex items-center gap-1.5 text-sm text-dk-muted-foreground">
          <Text className="size-4" />
          On this page
        </h3>
        <div className="relative ms-px min-h-0 overflow-y-auto text-sm scrollbar-quiet">
          <SteppedList toc={toc} />
        </div>
      </div>
    </div>
  );
}

function FlatList({ toc, onPick }: { toc: TOCItemType[]; onPick: () => void }) {
  const list = useRef<HTMLDivElement>(null);
  const marked = useMarked(list, toc);
  useFollow(list, toc);
  return (
    <>
      <div
        aria-hidden
        className="absolute start-0 top-0 w-px bg-dk-primary transition-all"
        style={{ marginTop: marked.top, height: marked.height }}
      />
      <div ref={list} className="flex flex-col border-s border-dk-foreground/10">
        {toc.map((item) => (
          <TocLink
            key={item.url}
            item={item}
            indent={item.depth <= 2 ? 12 : item.depth === 3 ? 24 : 32}
            onClick={onPick}
          />
        ))}
      </div>
    </>
  );
}

/** Below 80rem: a bar over the page that names the section being read and opens the list. */
export function TocPopover({ toc }: { toc: TOCItemType[] }) {
  const [open, setOpen] = useState(false);
  // the list is drawn from the first time it opens, and stays so that closing animates
  const [opened, setOpened] = useState(false);
  const bar = useRef<HTMLElement>(null);
  const last = use(ActiveIds).at(-1);
  const current = toc.find((item) => idOf(item) === last)?.title;
  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (!bar.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("click", onClick);
    return () => window.removeEventListener("click", onClick);
  }, [open]);
  return (
    <div className={`sticky ${BELOW_BARS} z-10 h-10 overflow-visible xl:hidden`}>
      <header
        ref={bar}
        className={`border-b border-dk-foreground/10 bg-dk-background/80 backdrop-blur-md transition-shadow ${open ? "shadow-lg" : ""}`}
      >
        <button
          type="button"
          aria-expanded={open}
          onClick={() => {
            setOpened(true);
            setOpen((was) => !was);
          }}
          className="inline-flex w-full items-center gap-2 text-nowrap px-4 py-2.5 text-start text-sm focus-visible:outline-none md:px-6"
        >
          <Text className="size-4 shrink-0" />
          On this page
          <ChevronRight
            className={`size-4 shrink-0 text-dk-muted-foreground transition-all ${current ? "" : "opacity-0"} ${open ? "rotate-90" : "-ms-1.5"}`}
          />
          <span
            className={`-ms-1.5 truncate text-dk-muted-foreground transition-opacity ${!current || open ? "opacity-0" : ""}`}
          >
            {current}
          </span>
        </button>
        {/* a closed row of no height, so opening and closing both animate */}
        <div
          inert={!open}
          className={`grid transition-[grid-template-rows,opacity] duration-150 ease-out ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"}`}
        >
          <div className="min-h-0 overflow-hidden ps-px">
            <div className="relative mx-4 mt-2 mb-4 max-h-[calc(50vh-1.5rem)] overflow-y-auto text-sm scrollbar-quiet md:mx-6">
              {opened ? <FlatList toc={toc} onPick={() => setOpen(false)} /> : null}
            </div>
          </div>
        </div>
      </header>
    </div>
  );
}
