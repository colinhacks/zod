import { useTheme } from "darjeeling/components";
import { Moon, Sun } from "lucide-react";
import { useLayoutEffect, useState } from "react";

const icon = (active: boolean) =>
  `size-6.5 rounded-full p-1.5 ${active ? "bg-dk-accent text-dk-accent-foreground" : "text-dk-muted-foreground"}`;

export function ThemeToggle({ className = "" }: { className?: string }) {
  const { setTheme, resolvedTheme } = useTheme();
  // the server can't know the reader's theme, so neither icon is marked until the page runs
  const [mounted, setMounted] = useState(false);
  useLayoutEffect(() => setMounted(true), []);
  const theme = mounted ? resolvedTheme : undefined;
  return (
    <button
      type="button"
      aria-label="Toggle Theme"
      onClick={() => setTheme(theme === "light" ? "dark" : "light")}
      className={`inline-flex items-center rounded-full border ${className}`}
    >
      <Sun fill="currentColor" className={icon(theme === "light")} />
      <Moon fill="currentColor" className={icon(theme === "dark")} />
    </button>
  );
}
