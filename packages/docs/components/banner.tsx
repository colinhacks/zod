import { X } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { iconButton } from "./ui";

const HEIGHT = "3rem";

/** The bar over every page, until the reader closes it; a new `id` shows it to them again. */
export function Banner({ id, children }: { id: string; children: ReactNode }) {
  // the name a closed banner has always been kept under, so one closed before stays closed
  const key = `nd-banner-${id}`;
  const [open, setOpen] = useState(true);
  useEffect(() => setOpen(localStorage.getItem(key) !== "true"), [key]);
  if (!open) return null;

  const close = () => {
    setOpen(false);
    localStorage.setItem(key, "true");
  };
  return (
    <div
      id={id}
      className="sticky top-0 z-40 flex flex-row items-center justify-center bg-dk-secondary px-4 text-center text-sm font-medium"
      style={{ height: HEIGHT }}
    >
      <style
        dangerouslySetInnerHTML={{
          __html: `:root:not(.${key}) { --banner-height: ${HEIGHT}; } .${key} #${id} { display: none; }`,
        }}
      />
      <script
        dangerouslySetInnerHTML={{
          __html: `if (localStorage.getItem("${key}") === "true") document.documentElement.classList.add("${key}");`,
        }}
      />
      {children}
      <button
        type="button"
        aria-label="Close Banner"
        onClick={close}
        className={`${iconButton} absolute end-2 top-1/2 -translate-y-1/2 text-dk-muted-foreground`}
      >
        <X className="size-5" />
      </button>
    </div>
  );
}
