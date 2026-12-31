import { Suspense, lazy, useEffect, useState } from "react";

const InkeepChat = lazy(() => import("./inkeep-chat"));

/** The chat button in the page's corner, loaded once the page runs: it needs the document, which the server lacks. */
export function InkeepBubble() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return (
    <Suspense fallback={null}>
      <InkeepChat />
    </Suspense>
  );
}
