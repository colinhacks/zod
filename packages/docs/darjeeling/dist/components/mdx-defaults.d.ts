import { type ComponentProps, type ReactNode } from 'react';
import { Image, Link } from './link';
declare function Cards({ className, ...props }: ComponentProps<'div'>): import("react").JSX.Element;
/** A card, a link when it has an `href`. */
declare function Card({ icon, title, description, className, children, ...props }: Omit<ComponentProps<'div'>, 'title'> & {
    icon?: ReactNode;
    title: ReactNode;
    description?: ReactNode;
    href?: string;
    external?: boolean;
}): import("react").JSX.Element;
export declare const defaultMdxComponents: {
    a: typeof Link;
    img: (props: ComponentProps<typeof Image>) => import("react").JSX.Element;
    h1: (props: ComponentProps<"h1">) => import("react").JSX.Element;
    h5: (props: ComponentProps<"h1">) => import("react").JSX.Element;
    h6: (props: ComponentProps<"h1">) => import("react").JSX.Element;
    table: (props: ComponentProps<"table">) => import("react").JSX.Element;
    Card: typeof Card;
    Cards: typeof Cards;
};
export {};
