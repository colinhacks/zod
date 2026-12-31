import type { Route } from '../route';
export declare function loader(args: Route.LoaderArgs): Promise<import("../page").PageData>;
export declare function meta(args: Route.MetaArgs<typeof loader>): Route.MetaDescriptors;
export default function Page({ loaderData }: Route.ComponentProps<typeof loader>): import("react").JSX.Element;
