import { useLocation } from "darjeeling/route";
import { useEffect } from "react";

/** Goes to the heading an address names, as `?id=foo` or `#foo`, on load and after every navigation. */
export default function Scroller() {
  const { pathname, search, hash } = useLocation();
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new page with the same query has a heading of its own
  useEffect(() => {
    const id = new URLSearchParams(search).get("id") ?? decodeURIComponent(hash.slice(1));
    if (id) document.getElementById(id)?.scrollIntoView();
  }, [pathname, search, hash]);
  return null;
}
