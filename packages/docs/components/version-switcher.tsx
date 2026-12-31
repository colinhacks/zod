import logo from "@/assets/logo/logo.webp";
import { Link } from "darjeeling/components";
import { ChevronsUpDown } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

type Version = {
  title: string;
  description: string;
  href: string;
  icon: { src: string; width: number; height: number };
};

const versions: Version[] = [
  { title: "Zod 4", description: "The latest version of Zod", href: "/", icon: { src: logo, width: 24, height: 20 } },
  {
    title: "Zod 3",
    description: "In maintenance mode",
    href: "https://v3.zod.dev",
    icon: {
      src: "https://raw.githubusercontent.com/colinhacks/zod/3782fe29920c311984004c350b9fefaf0ae4c54a/logo.svg",
      width: 24,
      height: 24,
    },
  },
];

function VersionName({ version }: { version: Version }) {
  const { src, width, height } = version.icon;
  return (
    <>
      <img
        alt={version.title}
        src={src}
        width={width}
        height={height}
        style={{ width, height }}
        className="object-contain"
      />
      <span className="flex-1 text-start">
        <span className="block text-sm font-medium">{version.title}</span>
        <span className="block text-xs text-dk-muted-foreground">{version.description}</span>
      </span>
    </>
  );
}

/** The version these docs are for, over a menu of the others. */
export function VersionSwitcher() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const [current] = versions;
  const row = "flex w-full flex-row items-center gap-2 px-2 py-1.5";
  return (
    <div ref={root} className="relative -mx-2">
      <button
        ref={trigger}
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={open ? menu : undefined}
        onClick={() => setOpen((was) => !was)}
        className="flex w-full flex-row items-center gap-2.5 rounded-lg ps-2 pe-4 py-1.5 hover:bg-dk-accent/50 hover:text-dk-accent-foreground"
      >
        <VersionName version={current} />
        <ChevronsUpDown className="size-4 text-dk-muted-foreground" />
      </button>
      {open ? (
        <div
          id={menu}
          className="absolute inset-x-0 top-full mt-1 z-50 min-w-[220px] overflow-hidden rounded-lg border bg-dk-popover text-sm text-dk-popover-foreground shadow-lg origin-top animate-popover-in"
        >
          {versions.map((version) =>
            version === current ? (
              <Link
                key={version.href}
                href={version.href}
                onClick={() => setOpen(false)}
                className={`${row} bg-dk-accent text-dk-accent-foreground`}
              >
                <VersionName version={version} />
              </Link>
            ) : (
              <a key={version.href} href={version.href} className={`${row} hover:bg-dk-accent/50`}>
                <VersionName version={version} />
              </a>
            )
          )}
        </div>
      ) : null}
    </div>
  );
}
