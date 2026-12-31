# zod.dev

Pages are in `content`, posts in `content/blog`, and the sidebar's order is in `lib/nav.ts`.

```sh
nub run dev    # http://127.0.0.1:3000
nub run build  # the site, in build/client
nub run start  # serve the build
```

`darjeeling` is a copy of the docs framework the site is built with. The build fails if a file in it is edited.
