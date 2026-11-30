# v1.3 architecture

## Goals
Fast static site; $0 recurring infrastructure target excluding domain; accessible, SEO-friendly, year-aware, portable and maintainable by a single volunteer. Figma presentation remains independent of framework. No runtime libraries added. Build-time Sass, esbuild and SVGO plus a tiny vanilla JS error handler are included. Core / festival / implementation separation stays in one repository until proven reusable.

## Layers
Core provides SEO, publishing, URL safety, image delivery and native CSS transitions. Festival provides edition registry, navigation, collections, breadcrumbs and permanent URL handling. PPUSA provides site configuration, edition content, and later branding. Edition files live under `src/editions/<year>` but emit `/<year>/...` via directory data computed permalinks. Explicit front matter breadcrumbs can override automatically generated ones; edition links should use the year helper. Global routes retain global context. Temporary convenience redirects point to current year; canonical historical addresses do not change.

## Boundaries
No final layouts, colors, brand type, DB, Netlify Blobs, CMS or analytics yet. v1.2 adds Sass, fingerprinting, caching, image presets, placeholders/fallbacks and local performance reporting; v1.3 implements a validated annual JSON content model, generated permanent artist/news pages, shared edition templates, and conditional structured data. See content-model.md. See sass.md and performance.md. Native transitions use progressive enhancement, default 200ms, no JS; real document loads continue. Reduced motion disables transition animation. Test lab and fixture images are local-only, not publicly deployed. Publishing flags do not protect secrets.

## Release gates
Local unit tests, clean build validation, isolated rollover integration tests, browser smoke tests, manual image/transition verification, then develop branch deployment. Review Git diff before merge. Never change production indexing until launch.

## Content layer
`content/` is source-only. Stable artist IDs link to year-scoped profiles and separately scheduled performances. Each edition stores its own names, biographies and image references. Eleventy pagination emits canonical per-year artist/news URLs; a separate generated sitemap list avoids collection-order coupling. Existing Markdown pages remain supported (different slugs only). Model code never writes public source JSON or fetches Cloudinary at build time. Fixture data is loaded exclusively in the local lab; published content is validated before generation. Future editorial UI can export the same record shape.
