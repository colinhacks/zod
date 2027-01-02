import type { ReactNode } from 'react';
export type Root = {
    $id?: string;
    /** The root folder's path, and its meta file's. */
    $ref?: Folder['$ref'];
    type?: 'root';
    name: ReactNode;
    description?: ReactNode;
    children: Node[];
    /** Pages no folder lists. */
    fallback?: Root;
};
export type Node = Item | Separator | Folder;
export type Item = {
    $id?: string;
    /** The page's file, from the site's folder of pages. */
    $ref?: string;
    type: 'page';
    name: ReactNode;
    url: string;
    external?: boolean;
    description?: ReactNode;
    icon?: ReactNode;
};
export type Separator = {
    $id?: string;
    type: 'separator';
    name?: ReactNode;
    icon?: ReactNode;
};
export type Folder = {
    $id?: string;
    $ref?: {
        meta?: string;
        folder: string;
    };
    type: 'folder';
    name: ReactNode;
    description?: ReactNode;
    root?: boolean;
    defaultOpen?: boolean;
    collapsible?: boolean;
    index?: Item;
    icon?: ReactNode;
    children: Node[];
};
/** The tree's page at `pathname`, or among the fallback's pages. */
export declare function findPage(tree: Root, pathname: string): Item | undefined;
