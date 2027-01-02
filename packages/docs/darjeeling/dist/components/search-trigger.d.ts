import { type ComponentProps } from 'react';
/** The dialog, for the search provider (./provider.tsx), which opens it on ⌘K and Ctrl+K. */
export declare const SearchDialog: import("react").LazyExoticComponent<typeof import("./search").default>;
/** The address of the site's search index, or nothing on a site without search. */
export declare const SearchIndexUrl: import("react").Context<string | undefined>;
export declare function SearchIcon({ size }: {
    size?: number;
}): import("react").JSX.Element;
/** The search field's look, as a button: an icon, "Search", and the keys that open it. `onOpen` runs first, to close what holds the field. */
export declare function SearchField({ onOpen }: {
    onOpen?: () => void;
}): import("react").JSX.Element | null;
/** A button that opens the search, for a site's own header too: an icon, or `children`. Nothing on a site without search. */
export declare function SearchButton({ children, ...props }: Omit<ComponentProps<'button'>, 'type' | 'onPointerEnter' | 'onFocus' | 'onTouchStart' | 'onClick'>): import("react").JSX.Element | null;
/** The `/` key opens the search from anywhere on the page but a field being typed in. */
export declare function SearchKeys(): null;
