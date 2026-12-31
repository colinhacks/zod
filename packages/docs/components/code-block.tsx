import { Check, Copy } from "lucide-react";
import { type ComponentProps, useRef } from "react";
import { ghostButton } from "./ui";
import { useCopy } from "./use-copy";

type CodeBlockProps = Omit<ComponentProps<"pre">, "title"> & { title?: string; icon?: string };

/** A highlighted block of code, with its file's name in a bar when it has one, and a button that copies it. */
export function CodeBlock({ title, icon, className = "", style, children, ...props }: CodeBlockProps) {
  const pre = useRef<HTMLPreElement>(null);
  const [copied, copy] = useCopy(() => pre.current?.textContent, 1500);
  const button = (
    <button
      type="button"
      aria-label={copied ? "Copied Text" : "Copy Text"}
      onClick={copy}
      className={`${ghostButton} p-2 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 ${
        copied ? "" : "[@media(hover:hover)]:opacity-0"
      } ${title ? "-me-2" : "absolute right-2 top-2 z-[2] backdrop-blur-md"}`}
    >
      <Check className={`size-3.5 transition-transform ${copied ? "" : "scale-0"}`} />
      <Copy className={`absolute size-3.5 transition-transform ${copied ? "scale-0" : ""}`} />
    </button>
  );
  return (
    <figure
      className={`code-block not-prose group relative my-6 overflow-hidden rounded-lg border bg-dk-secondary/50 text-sm ${className}`}
      style={style}
    >
      {title ? (
        <div className="flex flex-row items-center gap-2 border-b bg-dk-muted px-4 py-1.5">
          {icon ? (
            <span
              className="text-dk-muted-foreground [&_svg]:size-3.5"
              // biome-ignore lint/security/noDangerouslySetInnerHtml: the language's icon, drawn by darjeeling at build time
              dangerouslySetInnerHTML={{ __html: icon }}
            />
          ) : null}
          <figcaption className="flex-1 truncate text-dk-muted-foreground">{title}</figcaption>
          {button}
        </div>
      ) : (
        button
      )}
      <pre
        ref={pre}
        {...props}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a block wider than the page scrolls, from the keyboard too
        tabIndex={0}
        className="max-h-[600px] overflow-auto py-4 focus-visible:outline-none scrollbar-quiet"
      >
        {children}
      </pre>
    </figure>
  );
}
