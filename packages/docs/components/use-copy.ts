import { useEffect, useRef, useState } from "react";

/** Copies what `text` gives, and says so for `reset` milliseconds. */
export function useCopy(text: () => string | null | undefined, reset: number) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = async () => {
    const value = text();
    if (value == null) return;
    try {
      await navigator.clipboard.writeText(value);
    } catch (err) {
      console.error("Failed to copy:", err);
      return;
    }
    window.clearTimeout(timer.current);
    setCopied(true);
    timer.current = window.setTimeout(() => setCopied(false), reset);
  };
  return [copied, copy] as const;
}
