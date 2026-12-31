import type { ReactNode } from 'react';
/**
 * `<VariantTabs group values>` shows a strip of the values above the panel of the chosen one.
 * `<VariantTabs group values follow>` shows no strip, only the chosen panel: it follows the choice
 * made elsewhere on the page, as the TypeScript under an example's tabbed SQL does.
 */
export declare function VariantTabs({ group, values, badges, follow, children }: {
    group: string;
    values: readonly string[];
    badges?: Partial<Record<string, string>>;
    follow?: boolean;
    children: ReactNode;
}): import("react").JSX.Element;
/** One variant's panel inside `<VariantTabs>`. */
export declare function Variant({ value, children }: {
    value: string;
    children: ReactNode;
}): import("react").JSX.Element;
/**
 * `<VariantSwitch group values aside>`: the choice alone, a small segmented control with no panels,
 * for a code-tab group whose tabs are files and whose panels follow the page's choice. Inside a
 * code-tab group, marked `aside`, it is drawn at the right end of the group's strip
 * (./code-tabs.tsx): Reylo's examples show `main.ts | users_by_ids.sql` on the left and
 * Postgres | MySQL | SQLite on the right, where they had a tab per file and dialect,
 * `users_by_ids.sql (Postgres)` and so on, which wrapped onto two lines. It is built on the
 * unstyled tabs (`BaseTabs`), which keep the same listener set per `groupId` as every other tabs root, so it
 * switches and follows them all; the head script shows its saved choice from the first paint
 * (`data-dk-switch`, ./head-scripts.ts). `label` names it for a screen reader.
 */
export declare function VariantSwitch({ group, values, label }: {
    group: string;
    values: readonly string[];
    label?: string;
    aside?: boolean;
}): import("react").JSX.Element;
