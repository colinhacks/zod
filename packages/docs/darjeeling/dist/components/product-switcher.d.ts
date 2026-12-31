import { type ReactNode } from 'react';
export type ProductSwitcherItem = {
    id: string;
    title: string;
    subtitle?: string;
    href: string;
    icon?: ReactNode;
};
/**
 * Top-left sidebar product switcher (sits in `PageList.header`).
 * Renders a dropdown button for the active product with single-line subtitle and menu items.
 */
export declare function ProductSwitcher({ items, active, label, }: {
    items: readonly ProductSwitcherItem[];
    active: string;
    label?: string;
}): import("react").JSX.Element | null;
