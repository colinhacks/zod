import { useEffect } from "react";

/** Keeps the `d` key from switching the theme, which darjeeling's document does with no way to turn it off. */
export function NoThemeKey() {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "d" || event.metaKey || event.ctrlKey || event.altKey) return;
      // the chat's and the search's own fields are inside a shadow root, which only the path sees into
      const [pressed] = event.composedPath();
      const typing =
        pressed instanceof HTMLElement && (pressed.isContentEditable || pressed.matches("input, textarea, select"));
      if (!typing) event.stopImmediatePropagation();
    };
    window.addEventListener("keydown", onKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", onKeyDown, { capture: true });
  }, []);
  return null;
}
