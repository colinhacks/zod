'use client';
import { jsx as _jsx } from "react/jsx-runtime";
import { useState, useSyncExternalStore } from 'react';
const never = () => () => { };
/**
 * A script of the page's HTML, which the browser runs (or a crawler reads) as it parses the page. It is
 * in the HTML and stays once the page hydrates, but a page the router goes to leaves it out: the
 * browser never runs a script React makes, and React logs an error for one under the dev server.
 */
export function ParseScript({ html, type }) {
    const parsed = useSyncExternalStore(never, () => false, () => true);
    const [inHtml] = useState(parsed);
    return inHtml ? _jsx("script", { type: type, dangerouslySetInnerHTML: { __html: html } }) : null;
}
