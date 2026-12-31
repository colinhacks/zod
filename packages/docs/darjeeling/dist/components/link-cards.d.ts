import type { ReactNode } from 'react';
/** Two-column grid of destination cards for overview pages (such as Deployment or Dialects). */
export declare function LinkCards({ children }: {
    children: ReactNode;
}): import("react").JSX.Element;
/** One clickable destination card with an optional icon tile, preview badge, and description. */
export declare function LinkCard({ title, href, description, icon, badge, }: {
    title: string;
    href: string;
    description: string;
    icon?: ReactNode;
    badge?: string;
}): import("react").JSX.Element;
