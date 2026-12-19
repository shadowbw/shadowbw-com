// Route data tweaks (Starlight route middleware). The site is a notebook, not a manual:
// no docs sidebar anywhere, and a contents list only on pages long enough to need one.
import { defineRouteMiddleware } from '@astrojs/starlight/route-data';

const MIN_TOC_ITEMS = 5; // "Overview" + at least four headings

export const onRequest = defineRouteMiddleware((context) => {
  const route = context.locals.starlightRoute;
  route.hasSidebar = false;
  route.pagination = { prev: undefined, next: undefined };
  const count = (items: NonNullable<typeof route.toc>['items']): number =>
    items.reduce((n, i) => n + 1 + count(i.children), 0);
  if (route.toc && count(route.toc.items) < MIN_TOC_ITEMS) route.toc = undefined;
});
