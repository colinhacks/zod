'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { BaseTabs as BareTabs, BaseTabsList as BareTabsList, BaseTabsTrigger as BareTabsTrigger, Tabs, TabsContent, TabsList, TabsTrigger } from './tabs';
import { prepaintMarks, usePrepaintReady } from './prepaint';
/*
 * One choice for the whole page among a few variants of the same content: a dialect, a package
 * manager, a framework. Code tabs marked `tab-group="<group>"` become
 * `<CodeBlockTabs groupId="<group>" persist>`, and every tabs root with a `groupId` joins one
 * listener set per id inside ./tabs.tsx and saves the choice under that
 * id in sessionStorage and localStorage. These components are built on the same primitives (the
 * non-simple `Tabs`, whose values keep their case, unlike `<Tabs items>`, which lowercases them),
 * with the same `groupId` and `persist`, so a choice made in any of them, a code-tab strip
 * included, switches all of them and holds across reloads. A site wraps them once with its group
 * and values (Reylo's `<DialectTabs>` and `<Dialect>`). `tabsRestoreScript` (./head-scripts.ts)
 * puts a stale saved value right before the tabs read it, and every panel is server-rendered so the
 * saved one shows from the first paint (./prepaint.tsx).
 */
/**
 * `<VariantTabs group values>` shows a strip of the values above the panel of the chosen one.
 * `<VariantTabs group values follow>` shows no strip, only the chosen panel: it follows the choice
 * made elsewhere on the page, as the TypeScript under an example's tabbed SQL does.
 */
export function VariantTabs({ group, values, badges, follow = false, children }) {
    const ref = usePrepaintReady();
    return (_jsxs(Tabs, { ref: ref, ...prepaintMarks(group, true), groupId: group, persist: true, defaultValue: values[0], className: follow ? 'dk-variant-follow' : 'dk-variant-tabs', children: [!follow && (_jsx(TabsList, { children: values.map((value) => (_jsxs(TabsTrigger, { value: value, children: [value, badges?.[value] ? _jsx("span", { className: "dk-tab-badge", children: badges[value] }) : null] }, value))) })), children] }));
}
/** One variant's panel inside `<VariantTabs>`. */
export function Variant({ value, children }) {
    return (_jsx(TabsContent, { value: value, forceMount: true, className: "dk-variant-panel", children: children }));
}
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
export function VariantSwitch({ group, values, label }) {
    const ref = usePrepaintReady();
    return (_jsx(BareTabs, { ref: ref, ...prepaintMarks(group, true), "data-dk-switch": "", groupId: group, persist: true, defaultValue: values[0], className: "dk-variant-switch", children: _jsx(BareTabsList, { "aria-label": label, children: values.map((value) => (_jsx(BareTabsTrigger, { value: value, children: value }, value))) }) }));
}
