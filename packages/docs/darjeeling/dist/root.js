import { jsx as _jsx } from "react/jsx-runtime";
// The root of a site that has none of its own (`darjeeling({ root })`): the document every page is
// drawn in, with the site's stylesheet, `global.css` beside its docs.config.ts. A missing page shows
// `DocsErrorBoundary` (./router/app.tsx).
import '@/global.css';
import { DocsDocument } from './components/document';
export default function Root({ children }) {
    return _jsx(DocsDocument, { children: children });
}
