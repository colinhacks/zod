import * as Primitive from '@radix-ui/react-tabs';
import { type ComponentProps } from 'react';
export type BaseTabsProps = ComponentProps<typeof Primitive.Root> & {
    /** Roots of the same id share their choice, saved under the id. */
    groupId?: string;
    /** Save the choice in localStorage too, so it outlives the tab. */
    persist?: boolean;
};
/** A tabs root: Radix's, with the shared and saved choice of a `groupId`, and an address's fragment opening the tab that holds it. */
export declare function BaseTabs({ ref, groupId, persist, defaultValue, value: controlled, onValueChange, ...props }: BaseTabsProps): import("react").JSX.Element;
export declare const BaseTabsList: import("react").ForwardRefExoticComponent<Primitive.TabsListProps & import("react").RefAttributes<HTMLDivElement>>;
/**
 * A tab. Radix focuses a pressed tab from its script, and a browser draws an element focused that way
 * with the ring meant for the keyboard. So a press Radix takes (the main button, without Control)
 * marks the tab until it loses focus or takes a key, and base.css leaves a marked tab's ring out.
 */
export declare function BaseTabsTrigger({ onMouseDown, onKeyDown, onBlur, ...props }: ComponentProps<typeof Primitive.Trigger>): import("react").JSX.Element;
/** A panel, registered so that a fragment naming it, or an element inside it, opens it. */
export declare function BaseTabsContent({ value, ref, ...props }: ComponentProps<typeof Primitive.Content>): import("react").JSX.Element;
export declare function TabsList({ className, ...props }: ComponentProps<typeof Primitive.List>): import("react").JSX.Element;
export declare function TabsTrigger({ className, ...props }: ComponentProps<typeof Primitive.Trigger>): import("react").JSX.Element;
export declare function Tabs({ className, items, label, defaultIndex, defaultValue, ...props }: BaseTabsProps & {
    items?: string[];
    label?: string;
    defaultIndex?: number;
}): import("react").JSX.Element;
/** A panel of `<Tabs>`: with `<Tabs items>` and no `value`, named by its place among its siblings. */
export declare function Tab({ value, ...props }: Omit<ComponentProps<typeof Primitive.Content>, 'value'> & {
    value?: string;
}): import("react").JSX.Element;
export declare function TabsContent({ className, ...props }: ComponentProps<typeof Primitive.Content>): import("react").JSX.Element;
