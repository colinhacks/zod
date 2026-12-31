import { jsx as _jsx } from "react/jsx-runtime";
import { DocsErrorBoundary } from "../components/not-found.js";
import { RouterContext } from "./context.js";
/** The root's `ErrorBoundary`, or Darjeeling's: the page for a missing address, or the error's status. */
function ErrorPage({ root, error }) {
    const Boundary = root.ErrorBoundary ?? DocsErrorBoundary;
    return _jsx(Boundary, { error: error });
}
export function App({ router, root, module, params, loaderData, error }) {
    const Root = root.default;
    let page = null;
    if (error !== undefined)
        page = _jsx(ErrorPage, { root: root, error: error });
    else if (module?.default)
        page = _jsx(module.default, { loaderData: loaderData, params: params });
    return (_jsx(RouterContext, { value: router, children: _jsx(Root, { children: page }) }));
}
/** The meta tags of a route (its `meta`), and the links of the root and the route. */
export function headOf({ root, module, params, loaderData, error, location }) {
    const meta = error === undefined ? (module?.meta?.({ data: loaderData, loaderData, params, location }) ?? []) : [];
    const links = [...(root.links?.() ?? []), ...(error === undefined ? (module?.links?.() ?? []) : [])];
    return { meta, links };
}
