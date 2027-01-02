import { Check, Copy } from "lucide-react";
import { useCopy } from "./use-copy";

export function CopyMarkdownButton({ content }: { content: string }) {
  const [copied, copy] = useCopy(() => content, 2000);
  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex items-center gap-1.5 px-2 py-1 text-xs text-dk-muted-foreground hover:text-dk-foreground border border-dk-border rounded hover:bg-dk-muted/50 transition-colors"
      title="Copy markdown content"
    >
      {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
      Copy markdown
    </button>
  );
}
