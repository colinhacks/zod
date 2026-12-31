export declare function NotFound({ status, text }: {
    status?: number;
    text?: string;
}): import("react").JSX.Element;
/**
 * What a page shows in place of its route when it cannot be drawn (the root's `ErrorBoundary` unless
 * the site's `app/root.tsx` exports its own): a missing page as the 404, and any other error as its
 * status, with the error itself under the dev server.
 */
export declare function DocsErrorBoundary({ error }: {
    error: unknown;
}): import("react").JSX.Element;
