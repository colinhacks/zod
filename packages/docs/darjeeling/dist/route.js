// What a route module of a site names, in place of React Router's generated `./+types/…`: its
// loader's arguments, and its meta and component's props with the loader's data inferred from the
// loader itself (`Route.ComponentProps<typeof loader>`); and the hooks a component reads the router by
// (`useLocation`, `useNavigate`, `useSearchParams`).
//
//   import type { Route } from 'darjeeling/route';
//
//   export async function loader(args: Route.LoaderArgs) { return pageLoader(args); }
//   export function meta(args: Route.MetaArgs<typeof loader>): Route.MetaDescriptors { return pageMeta(args); }
//   export default function Page({ loaderData }: Route.ComponentProps<typeof loader>) { … }
export { ErrorResponse, isRouteErrorResponse, useLocation, useNavigate, useSearchParams } from "./router/context.js";
