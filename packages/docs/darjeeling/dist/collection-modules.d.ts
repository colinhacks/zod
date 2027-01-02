// The modules `darjeeling/vite` gives a site, typed from the `collections` its vite.config.ts exports
// (`@/vite.config`): `collections/server` and `collections/browser` (darjeeling/collections). A site
// that imports `darjeeling/vite` gets them with no path of its own in its tsconfig.

declare module 'collections/server' {
  import type { ServerCollections, SiteCollections } from 'darjeeling/collections';
  const collections: ServerCollections<SiteCollections<typeof import('@/vite.config')>>;
  export = collections;
}

declare module 'collections/browser' {
  import type { BrowserCollections, SiteCollections } from 'darjeeling/collections';
  const collections: BrowserCollections<SiteCollections<typeof import('@/vite.config')>>;
  export default collections;
}
