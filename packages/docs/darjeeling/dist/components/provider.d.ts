import { type ThemeProviderProps } from 'next-themes';
import { type ComponentType, type ReactNode } from 'react';
/** A key of the search's shortcut, and how it is drawn. */
export type HotKey = {
    key: string | ((event: KeyboardEvent) => boolean);
    display: ReactNode;
};
type SearchContextValue = {
    enabled: boolean;
    open: boolean;
    hotKey: HotKey[];
    setOpenSearch: (open: boolean) => void;
};
export declare const useSearchContext: () => SearchContextValue;
export type SearchDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
};
/** The theme provider's settings: next-themes', as `{ defaultTheme: 'dark', enableSystem: false }`. */
export type ThemeOptions = Omit<ThemeProviderProps, 'children'>;
export declare function RootProvider({ search, theme, themeKey, children }: {
    search?: ComponentType<SearchDialogProps>;
    theme?: ThemeOptions;
    themeKey?: boolean;
    children: ReactNode;
}): import("react").JSX.Element;
export {};
