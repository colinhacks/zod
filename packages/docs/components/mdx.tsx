import { Link } from "darjeeling/components";
import type { MDXComponents } from "mdx/types";
import type { ComponentProps } from "react";
import { Accordion, Accordions } from "./accordion";
import { Callout } from "./callout";
import { CodeBlock } from "./code-block";
import { Heading } from "./heading";
import { Tab, Tabs } from "./tabs";

type HeadingProps = ComponentProps<"h1">;

/** What a page's Markdown is drawn with, and the components it can use without importing them. */
export const mdxComponents = {
  a: Link,
  blockquote: Callout,
  h1: (props: HeadingProps) => <Heading as="h1" {...props} />,
  h2: (props: HeadingProps) => <Heading as="h2" {...props} />,
  h3: (props: HeadingProps) => <Heading as="h3" {...props} />,
  h4: (props: HeadingProps) => <Heading as="h4" {...props} />,
  h5: (props: HeadingProps) => <Heading as="h5" {...props} />,
  h6: (props: HeadingProps) => <Heading as="h6" {...props} />,
  pre: CodeBlock,
  table: (props: ComponentProps<"table">) => (
    <div className="relative overflow-auto">
      <table {...props} />
    </div>
  ),
  Accordion,
  Accordions,
  Callout,
  Tab,
  Tabs,
} satisfies MDXComponents;
