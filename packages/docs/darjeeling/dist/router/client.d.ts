import { type RootModule, type RouteModule } from './context.tsx';
import { type RouteEntry } from './match.ts';
export type ClientSite = {
    routes: RouteEntry<RouteModule>[];
    root: RootModule;
    base: string;
    dev: boolean;
    /** Under the dev server: the files of the root and the routes, whose edits draw the page again. */
    files?: string[];
};
export declare function start(site: ClientSite): Promise<void>;
