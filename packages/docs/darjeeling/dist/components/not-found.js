import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { isRouteErrorResponse } from "../router/context.js";
// Next.js's page for a missing address, which the site showed until it left Next.js: "404" and
// "This page could not be found.", centred, in the system's font, black on white or white on black
// by the browser's theme.
const page = { fontFamily: 'system-ui,"Segoe UI",Roboto,Helvetica,Arial,sans-serif,"Apple Color Emoji","Segoe UI Emoji"', height: '100vh', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' };
const code = { display: 'inline-block', margin: '0 20px 0 0', padding: '0 23px 0 0', fontSize: 24, fontWeight: 500, verticalAlign: 'top', lineHeight: '49px' };
const message = { fontSize: 14, fontWeight: 400, lineHeight: '49px', margin: 0 };
const theme = 'body{color:#000;background:#fff;margin:0}.dk-error-code{border-right:1px solid rgba(0,0,0,.3)}@media (prefers-color-scheme:dark){body{color:#fff;background:#000}.dk-error-code{border-right:1px solid rgba(255,255,255,.3)}}';
export function NotFound({ status = 404, text = 'This page could not be found.' }) {
    return (_jsx("div", { style: page, children: _jsxs("div", { children: [_jsx("style", { dangerouslySetInnerHTML: { __html: theme } }), _jsx("h1", { className: "dk-error-code", style: code, children: status }), _jsx("div", { style: { display: 'inline-block' }, children: _jsx("h2", { style: message, children: text }) })] }) }));
}
/**
 * What a page shows in place of its route when it cannot be drawn (the root's `ErrorBoundary` unless
 * the site's `app/root.tsx` exports its own): a missing page as the 404, and any other error as its
 * status, with the error itself under the dev server.
 */
export function DocsErrorBoundary({ error }) {
    if (isRouteErrorResponse(error))
        return _jsx(NotFound, { status: error.status, text: error.status === 404 ? undefined : error.statusText || 'This page could not be shown.' });
    return _jsx(NotFound, { status: 500, text: import.meta.env.DEV ? String(error) : 'This page could not be shown.' });
}
