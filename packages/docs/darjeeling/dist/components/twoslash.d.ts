import { Popover } from '@base-ui/react/popover';
import { type ComponentProps, type ReactNode } from 'react';
export declare function Popup({ delay, children }: {
    delay?: number;
    children: ReactNode;
}): import("react").JSX.Element;
export declare function PopupTrigger({ children, ...props }: ComponentProps<typeof Popover.Trigger>): import("react").JSX.Element;
export declare function PopupContent({ className, side, align, sideOffset, ref, ...props }: ComponentProps<typeof Popover.Popup> & Pick<ComponentProps<typeof Popover.Positioner>, 'align' | 'side' | 'sideOffset'>): import("react").JSX.Element;
