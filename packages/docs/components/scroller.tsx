import { useLocation } from "darjeeling/route";
import { useEffect } from "react";

/** Goes to the heading an address names, as `?id=foo` or `#foo`, on load and whenever the page or its query changes. */
export default function Scroller() {
  const { pathname, search } = useLocation();
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new page with the same query has a heading of its own
  useEffect(() => {
    // a link to `#bar` on a page opened at `?id=foo` is the browser's to follow, so the hash alone doesn't run this
    const id = new URLSearchParams(search).get("id") ?? window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView();
  }, [pathname, search]);
  return null;
}
