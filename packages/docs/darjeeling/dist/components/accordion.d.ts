import * as Primitive from '@radix-ui/react-accordion';
import { type ComponentProps, type ReactNode } from 'react';
type Value = string | string[];
/** A list of items, any number open at once (`type="multiple"`, the default) or one at a time (`type="single"`). */
export declare function Accordions({ type, defaultValue, ref, children, ...props }: {
    type?: 'single' | 'multiple';
    defaultValue?: Value;
    children?: ReactNode;
} & Omit<ComponentProps<'div'>, 'defaultValue' | 'dir'>): import("react").JSX.Element;
/** One item: its `title` is the trigger, an `id` makes its heading a link target with a Copy Link button. */
export declare function Accordion({ title, id, value, children, ...props }: {
    title: ReactNode;
    id?: string;
    value?: string;
    children?: ReactNode;
} & Omit<ComponentProps<typeof Primitive.Item>, 'value' | 'title'>): import("react").JSX.Element;
export {};
