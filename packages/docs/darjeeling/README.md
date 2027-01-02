# Darjeeling

Darjeeling is a docs site in one Vite plugin. You write MDX, and it builds the site to static files:

- pages with the table of contents on the left
- code blocks with Twoslash types and errors
- copy buttons that give a section or a page as Markdown
- `/llms.txt`, and each page at its own `.md` address
- a link preview for each page
- a sitemap, a web app manifest, `robots.txt` and a 404 page
- search, on a site with several pages

## Setup

Install Darjeeling with its peers:

```sh
npm install darjeeling react react-dom vite tailwindcss @tailwindcss/vite
npm install -D typescript @types/node @types/react @types/react-dom
```

The site is an ES module, built by Vite:

```json title="package.json"
{
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  }
}
```

Add the plugin:

```ts title="vite.config.ts"
import { defineConfig } from 'vite';
import { darjeeling } from 'darjeeling/vite';

export default defineConfig({
  plugins: darjeeling(),
});
```

Describe the site in `docs.config.ts`:

```ts title="docs.config.ts"
import { defineSite } from 'darjeeling/site';

export default defineSite({
  name: 'Acme',
  url: 'https://acme.dev',
  repo: 'https://github.com/acme/acme',
  title: 'Acme — Widgets for TypeScript',
});
```

TypeScript needs `@` for the site's root:

```json title="tsconfig.json"
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "esnext"],
    "module": "esnext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noEmit": true,
    "skipLibCheck": true,
    "types": ["node", "vite/client"],
    "paths": { "@/*": ["./*"] }
  },
  "include": ["**/*.ts", "**/*.tsx"],
  "exclude": ["node_modules"]
}
```

Your stylesheet imports Darjeeling's, then sets your fonts and colours:

```css title="global.css"
@import 'darjeeling/style.css';

:root {
  --font-text: 'Geist';
  --font-code: 'Geist Mono';
  --dk-accent: hsl(150 60% 35%);
}

.dark {
  --dk-accent: hsl(150 60% 55%);
}
```

Each page is an MDX file in `content/docs`, the first one `index.mdx`:

````mdx title="content/docs/index.mdx"
---
title: Acme
description: Widgets for TypeScript.
---

Acme makes widgets.

## Usage

Make one:

```ts twoslash
const widget = { name: 'sprocket', teeth: 12 };
//    ^?
```
````

That's the whole site. With nothing to customise, it has no `app/` folder:

```
acme/
├── content/docs/index.mdx
├── docs.config.ts
├── global.css
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Build

Serve the site with hot reload, build it to `build/client`, or serve the build:

```sh
npm run dev
npm run build
npm run preview
```

## Customising

Darjeeling draws the document and the page route until you name your own.

### The root

Name your root in `vite.config.ts`, from the site's root:

```ts
darjeeling({ root: 'app/root.tsx' });
```

It draws the document around every page:

```tsx title="app/root.tsx"
import '@/global.css';
import type { ReactNode } from 'react';
import { DocsDocument } from 'darjeeling/document';

export default function Root({ children }: { children: ReactNode }) {
  return <DocsDocument theme={{ defaultTheme: 'dark' }}>{children}</DocsDocument>;
}
```

### The page route

Name your page route, from `app/`:

```ts
import { docsRoutes } from 'darjeeling/routes';

darjeeling({ routes: docsRoutes({ page: 'routes/page.tsx' }) });
```

It takes your brand and MDX components, and lists the pages of a site with several:

```tsx title="app/routes/page.tsx"
import { docsMdxComponents, Link } from 'darjeeling/components';
import { DocsPage, pageList, pageMeta } from 'darjeeling/page';
import { pageLoader } from 'darjeeling/page.server';
import type { Route } from 'darjeeling/route';

const components = docsMdxComponents({
  Widget: ({ name }: { name: string }) => <strong>{name}</strong>,
});

export async function loader(args: Route.LoaderArgs) {
  return pageLoader(args);
}

export function meta(args: Route.MetaArgs<typeof loader>): Route.MetaDescriptors {
  return pageMeta(args);
}

export default function Page({ loaderData }: Route.ComponentProps<typeof loader>) {
  return <DocsPage data={loaderData} brand={<Link href="/">Acme</Link>} components={components} pages={pageList(loaderData)} />;
}
```

Its `loader` runs at build time and in the dev server, never in the browser.

### Your own routes

Add a route beside Darjeeling's:

```ts
import { docsRoutes, route } from 'darjeeling/routes';

darjeeling({ routes: [...docsRoutes(), route('search.json', 'routes/search.ts')] });
```

A route with no component writes what its loader returns. This one is the search index:

```ts title="app/routes/search.ts"
import { docs } from 'collections/server';
import { searchIndex } from 'darjeeling/search';

export async function loader() {
  const pages = await Promise.all(
    docs.docs.map(async (page) => ({
      url: `/${page.info.path.replace(/(index)?\.mdx$/, '')}`,
      title: page.title,
      description: page.description,
      source: await page.getText('raw'),
      toc: page.toc,
    })),
  );
  return Response.json(searchIndex(pages));
}
```

Name the index in your root to turn search on:

```tsx
<DocsDocument search={{ index: '/search.json' }}>{children}</DocsDocument>
```

## Collections

A folder of MDX beside `content/docs` is a collection, with any Standard Schema for its frontmatter. Export them from `vite.config.ts`, so their types follow:

```ts title="vite.config.ts"
import { defineConfig } from 'vite';
import { z } from 'zod';
import { docsRoutes, route } from 'darjeeling/routes';
import { darjeeling } from 'darjeeling/vite';

export const collections = {
  blog: { dir: 'content/blog', schema: z.object({ title: z.string(), date: z.iso.date() }) },
};

export default defineConfig({
  plugins: darjeeling({ collections, routes: [...docsRoutes(), route('blog.json', 'routes/blog.ts')] }),
});
```

A file whose frontmatter fails the schema fails the build:

````mdx title="content/blog/launch.mdx"
---
title: Launch
date: 2026-12-01
---

Acme 1.0 is out.
````

Each entry carries its schema's fields:

```ts title="app/routes/blog.ts"
import { blog } from 'collections/server';

export function loader() {
  return blog.map((post) => ({ title: post.title, date: post.date }));
}
```

A collection named `sections` continues the first page, one file per section, in name order:

```ts
export const collections = { sections: 'content/sections' };
```

## Routes

Every route is written to a file at build time:

| Address | Option | Serves |
| --- | --- | --- |
| `/`, `/<slug>` | `page` | each page |
| `/<slug>.md`, `/index.md` | `markdown` | each page as Markdown, on a site of several pages |
| `/llms.txt` | `llms` | every page as Markdown |
| `/og/<slug>.png`, `/og/index.png` | `og` | each page's link preview |
| `/sitemap.xml` | `sitemap` | every page's address |
| `/robots.txt` | `robots` | every page open to crawlers, and the sitemap |
| `/manifest.webmanifest` | `manifest` | the name, description and colour |
| `/404` | `notFound` | the page for a missing address, also written to `404.html` |

Pass your own file in place of a route, or `false` to drop it:

```ts
docsRoutes({ llms: 'routes/llms.ts', manifest: false });
```

## Base path

Serve the docs under a path with Vite's `base`:

```ts
export default defineConfig({
  base: '/docs/',
  // ...
});
```

The site's `url` takes the same path:

```ts
defineSite({ url: 'https://acme.dev/docs' /* ... */ });
```

The build goes to `build/client/docs`, with `404.html` left at `build/client`. Every `Link` and the search index take the base.

## Checks

Three commands check the built site:

```sh
# every link reaches a page and a heading, in the pages and their Markdown
npx darjeeling-check-links build/client --site https://acme.dev

# no lone subsection, and no page without an opening sentence
npx darjeeling-check-headings build/client

# every address the site has served still answers
npx darjeeling-check-routes build/client --lock routes.lock
```

## License

MIT © [Colin McDonnell](https://github.com/colinhacks)
