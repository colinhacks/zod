import type { ComponentProps } from 'react';
export type LinkProps = ComponentProps<'a'> & {
    /** Whether `href` leaves the site: by default, when it names a scheme (`https:`, `mailto:`) or starts with `//`. */
    external?: boolean;
    /** Fetch the page's data and modules when the pointer comes near (React Router's `intent`). */
    prefetch?: boolean;
};
/**
 * A link: one into the site goes through darjeeling's router (../router/client.tsx), so the page
 * changes without a full load; one out of it opens in a new tab. Its address carries the site's base
 * (`/guide` is `/docs/guide` under `/docs/`), and a fragment or relative address is resolved against the
 * page's, as React Router's `Link` did.
 */
export declare function Link({ href, external, prefetch, children, onClick, onPointerEnter, onFocus, ...props }: LinkProps): import("react").JSX.Element;
export type ImageProps = Omit<ComponentProps<'img'>, 'src'> & {
    src?: string;
    sizes?: string;
    priority?: boolean;
};
/** An image, fetched early when `priority` is set. */
export declare function Image({ src, alt, priority, ...props }: ImageProps): import("react").JSX.Element;
