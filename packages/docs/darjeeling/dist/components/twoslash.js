'use client';
import { jsx as _jsx } from "react/jsx-runtime";
import { Popover } from '@base-ui/react/popover';
import { createContext, use, useMemo, useRef, useState } from 'react';
const PopupContext = createContext(undefined);
function usePopup() {
    const ctx = use(PopupContext);
    if (!ctx)
        throw new Error('Missing Popup Context');
    return ctx;
}
const classes = (...names) => names.filter(Boolean).join(' ');
export function Popup({ delay = 300, children }) {
    const [open, setOpen] = useState(false);
    const openTimeout = useRef(undefined);
    const closeTimeout = useRef(undefined);
    const value = useMemo(() => ({
        open,
        setOpen,
        handleOpen(event) {
            if (event.pointerType === 'touch')
                return;
            if (closeTimeout.current)
                clearTimeout(closeTimeout.current);
            openTimeout.current = window.setTimeout(() => setOpen(true), delay);
        },
        handleClose(event) {
            if (event.pointerType === 'touch')
                return;
            if (openTimeout.current)
                clearTimeout(openTimeout.current);
            closeTimeout.current = window.setTimeout(() => setOpen(false), delay);
        },
    }), [delay, open]);
    return (_jsx(Popover.Root, { open: open, onOpenChange: setOpen, children: _jsx(PopupContext, { value: value, children: children }) }));
}
export function PopupTrigger({ children, ...props }) {
    const ctx = usePopup();
    return (_jsx(Popover.Trigger, { onPointerEnter: ctx.handleOpen, onPointerLeave: ctx.handleClose, render: (triggerProps) => (_jsx("button", { ...triggerProps, type: "button", className: classes('twoslash-hover', triggerProps.className), children: children })), ...props }));
}
export function PopupContent({ className, side = 'bottom', align = 'center', sideOffset = 4, ref, ...props }) {
    const ctx = usePopup();
    return (_jsx(Popover.Portal, { children: _jsx(Popover.Positioner, { side: side, align: align, sideOffset: sideOffset, children: _jsx(Popover.Popup, { ref: ref, className: classes('dk-twoslash-popover', className), onPointerEnter: ctx.handleOpen, onPointerLeave: ctx.handleClose, initialFocus: false, finalFocus: false, ...props }) }) }));
}
