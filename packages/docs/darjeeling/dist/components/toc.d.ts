import { type ReactNode } from 'react';
import * as Primitive from './anchors';
import type { TOCItemType } from './anchors';
/** The entries, for the column and the popover; `AnchorProvider` watches their headings. */
export declare function TOCProvider({ toc, children }: {
    toc: TOCItemType[];
    children: ReactNode;
}): import("react").JSX.Element;
export declare const useTOCItems: () => Primitive.TOCItemType[];
/** The entries' scrolling box, faded at both ends. */
export declare function TOCScrollArea({ children }: {
    children: ReactNode;
}): import("react").JSX.Element;
/** The two styles: "clerk", the column's, and the curved one with its dot, the popover's. */
type Curved = {
    curved?: boolean;
};
/** The entries over the accent's stretch of line, which follows the headings in view. */
export declare function TOCItems({ curved, onClickItem }: Curved & {
    onClickItem?: () => void;
}): import("react").JSX.Element;
export {};
