import { jsx as _jsx } from "react/jsx-runtime";
import { useRouterOrNull } from "../router/context.js";
import { withBase } from "../router/match.js";
/** A click the browser should handle itself: another button, a modifier for a new tab or window, or a target. */
const ownClick = (event, target) => event.defaultPrevented || event.button !== 0 || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey || (!!target && target !== '_self');
/**
 * A link: one into the site goes through darjeeling's router (../router/client.tsx), so the page
 * changes without a full load; one out of it opens in a new tab. Its address carries the site's base
 * (`/guide` is `/docs/guide` under `/docs/`), and a fragment or relative address is resolved against the
 * page's, as React Router's `Link` did.
 */
export function Link({ href = '#', external = !!(href.match(/^\w+:/) || href.startsWith('//')), prefetch, children, onClick, onPointerEnter, onFocus, ...props }) {
    const router = useRouterOrNull();
    if (external || !router) {
        return (_jsx("a", { href: href, ...(external ? { rel: 'noreferrer noopener', target: '_blank' } : {}), onClick: onClick, onPointerEnter: onPointerEnter, onFocus: onFocus, ...props, children: children }));
    }
    const url = new URL(href, `http://x${router.location.pathname}${router.location.search}`);
    const to = url.pathname + url.search + url.hash;
    const warm = prefetch ? () => router.preload(to) : undefined;
    return (_jsx("a", { ...props, href: withBase(url.pathname, router.base) + url.search + url.hash, onClick: (event) => {
            onClick?.(event);
            if (ownClick(event, props.target) || props.download !== undefined)
                return;
            event.preventDefault();
            router.navigate(to);
        }, onPointerEnter: (event) => {
            onPointerEnter?.(event);
            warm?.();
        }, onFocus: (event) => {
            onFocus?.(event);
            warm?.();
        }, children: children }));
}
/** An image, fetched early when `priority` is set. */
export function Image({ src, alt, priority, ...props }) {
    return _jsx("img", { alt: alt, src: src, fetchPriority: priority ? 'high' : 'auto', ...props });
}
