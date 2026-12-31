import { type RootModule, type RouteModule, type RouterValue } from './context.tsx';
import type { Params } from './match.ts';
export type AppProps = {
    router: RouterValue;
    root: RootModule;
    module?: RouteModule;
    params: Params;
    loaderData?: unknown;
    error?: unknown;
};
export declare function App({ router, root, module, params, loaderData, error }: AppProps): import("react").JSX.Element;
/** The meta tags of a route (its `meta`), and the links of the root and the route. */
export declare function headOf({ root, module, params, loaderData, error, location }: Omit<AppProps, 'router'> & {
    location: RouterValue['location'];
}): {
    meta: import("./context.tsx").MetaDescriptor[];
    links: import("./context.tsx").LinkDescriptor[];
};
