/**
 * A script of the page's HTML, which the browser runs (or a crawler reads) as it parses the page. It is
 * in the HTML and stays once the page hydrates, but a page the router goes to leaves it out: the
 * browser never runs a script React makes, and React logs an error for one under the dev server.
 */
export declare function ParseScript({ html, type }: {
    html: string;
    type?: string;
}): import("react").JSX.Element | null;
