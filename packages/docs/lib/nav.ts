// the docs pages in reading order: the sidebar's groups, and the previous and next links; a page left out is still built, but only linked from others
export const groups = [
  {
    label: "Documentation",
    pages: [
      "index",
      "basics",
      "api",
      "error-customization",
      "error-formatting",
      "metadata",
      "json-schema",
      "serialization",
      "codecs",
      "compile",
      "ecosystem",
      "library-authors",
    ],
  },
  { label: "Packages", pages: ["packages/zod", "packages/mini", "packages/core"] },
];

export type NavItem = { title: string; href: string };

export type Nav = { groups: { label: string; items: NavItem[] }[]; posts: NavItem[] };
