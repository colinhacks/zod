import {
  BaseTabs,
  BaseTabsContent,
  BaseTabsList,
  type BaseTabsProps,
  BaseTabsTrigger,
  prepaintMarks,
  usePrepaintReady,
} from "darjeeling/components";
import { Children, type ReactNode, createContext, isValidElement, use, useState } from "react";

// the value a choice has always been saved under: `Zod Mini` as `zod-mini`
const tabValue = (title: string) => title.toLowerCase().replace(/\s/, "-");

const Items = createContext<string[]>([]);

type TabProps = { title?: string; value?: string; children?: ReactNode };

type TabsProps = Omit<BaseTabsProps, "defaultValue" | "value" | "onValueChange"> & { items?: string[] };

/** Tabs named by `items`, or by each tab's own `title`; a `groupId` shares the reader's choice with every group of that id. */
export function Tabs({ items, groupId, persist, children, ...props }: TabsProps) {
  const titles =
    items ??
    Children.toArray(children)
      .filter((child) => isValidElement<TabProps>(child))
      .flatMap((child) => child.props.title ?? child.props.value ?? []);
  const values = titles.map(tabValue);
  const [value, setValue] = useState(values[0]);
  const root = usePrepaintReady<HTMLDivElement>();
  return (
    <BaseTabs
      ref={root}
      {...props}
      {...prepaintMarks(groupId, persist)}
      groupId={groupId}
      persist={persist}
      value={value}
      // a group elsewhere may share the id and have tabs this one lacks
      onValueChange={(next) => values.includes(next) && setValue(next)}
      className="my-4 flex flex-col overflow-hidden rounded-xl border bg-dk-card"
    >
      <BaseTabsList className="flex flex-row items-end gap-4 overflow-x-auto bg-dk-secondary px-4 text-dk-muted-foreground">
        {titles.map((title) => (
          <BaseTabsTrigger
            key={title}
            value={tabValue(title)}
            // radix focuses a pressed tab from script, which draws the ring meant for the keyboard
            onPointerDown={(event) => event.currentTarget.toggleAttribute("data-pressed", true)}
            onBlur={(event) => event.currentTarget.removeAttribute("data-pressed")}
            className="data-pressed:outline-none whitespace-nowrap border-b border-transparent py-2 text-sm font-medium transition-colors hover:text-dk-accent-foreground data-[state=active]:border-dk-primary data-[state=active]:text-dk-primary"
          >
            {title}
          </BaseTabsTrigger>
        ))}
      </BaseTabsList>
      <Items value={values}>{children}</Items>
    </BaseTabs>
  );
}

export function Tab({ title, value = title, children }: TabProps) {
  const values = use(Items);
  if (!value || !values.includes(tabValue(value)))
    throw new Error(`<Tab value="${value}"> isn't one of its <Tabs>' items`);
  return (
    <BaseTabsContent
      forceMount
      value={tabValue(value)}
      className="p-4 prose-no-margin [&>figure:only-child]:-m-4 [&>figure:only-child]:rounded-none [&>figure:only-child]:border-none"
    >
      {children}
    </BaseTabsContent>
  );
}
