import { type ComponentProps, type ReactNode } from 'react';
import { BaseTabsContent, BaseTabsList, BaseTabsTrigger, type BaseTabsProps } from './tabs';
export declare function Pre({ className, ...props }: ComponentProps<'pre'>): import("react").JSX.Element;
export type CodeBlockProps = Omit<ComponentProps<'figure'>, 'title'> & {
    /** The file name, in a bar above the code. */
    title?: ReactNode;
    /** An icon before the title, as an element or SVG markup. */
    icon?: ReactNode;
    /** Keep Shiki's own background. */
    keepBackground?: boolean;
    /** What sits in the title's bar, or at the top right of a block without one: the copy button. */
    Actions?: (props: {
        className: string;
    }) => ReactNode;
    'data-line-numbers'?: boolean;
    'data-line-numbers-start'?: number;
    'data-full'?: boolean;
    /** Show this many lines, then scroll (a fence's `maxLines`, or `maxLines=20`). */
    'data-max-lines'?: number;
};
export declare function CodeBlock({ ref, title, keepBackground, icon, Actions, children, className, ...props }: CodeBlockProps): import("react").JSX.Element;
/** A group of code tabs (remark-code-tab writes one for consecutive blocks with a `tab`). */
export declare function CodeBlockTabs({ className, children, ...props }: BaseTabsProps): import("react").JSX.Element;
export declare function CodeBlockTabsList({ className, ...props }: ComponentProps<typeof BaseTabsList>): import("react").JSX.Element;
export declare function CodeBlockTabsTrigger({ children, className, ...props }: ComponentProps<typeof BaseTabsTrigger>): import("react").JSX.Element;
export declare function CodeBlockTab(props: ComponentProps<typeof BaseTabsContent>): import("react").JSX.Element;
