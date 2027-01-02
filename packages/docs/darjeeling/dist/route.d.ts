import type { LinkDescriptor, Location, MetaDescriptor } from './router/context.tsx';
import type { Params } from './router/match.ts';
export { ErrorResponse, isRouteErrorResponse, useLocation, useNavigate, useSearchParams } from './router/context.tsx';
export type { LinkDescriptor, Location, MetaDescriptor, SearchParamsInit } from './router/context.tsx';
export type { Params } from './router/match.ts';
/** What a loader gives, once awaited: the data its route's component and meta get. */
type DataOf<L> = L extends (...args: never[]) => infer R ? Awaited<R> : unknown;
export declare namespace Route {
    /** A loader's argument: the address's request (at build time, or the dev server's) and its params. */
    type LoaderArgs = {
        request: Request;
        params: Params;
    };
    type MetaArgs<L = unknown> = {
        data: DataOf<L>;
        loaderData: DataOf<L>;
        params: Params;
        location: Location;
    };
    type MetaDescriptors = MetaDescriptor[];
    type MetaFunction<L = unknown> = (args: MetaArgs<L>) => MetaDescriptors;
    /** A route's or the root's `links`: the `<link>`s its pages carry in the head. */
    type LinksFunction = () => LinkDescriptor[];
    type ComponentProps<L = unknown> = {
        loaderData: DataOf<L>;
        params: Params;
    };
    type ErrorBoundaryProps = {
        error: unknown;
    };
}
