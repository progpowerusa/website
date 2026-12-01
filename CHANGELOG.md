# Changelog

## 1.5.3 — artist detail SVG integration

- Generated artist pages use the same annual sprite and artistLogo macro as the lineup, preserving the existing band__logo class and visible heading.
- Missing logos are omitted; unsupported static artwork retains the shared standalone image fallback. Cloudinary photos, SEO and artist content are unchanged.
- Regression coverage checks a shared sprite URL and symbol, decorative accessibility, missing logos and preserved Cloudinary markup in a disposable production build.
- Rolls up the v1.5.2 supplemental lineup, artist reordering, navigation visibility and Cloudinary photo autofill patches into the documented baseline. No new dependencies or runtime JavaScript.

## 1.5.2 — shared SVG library

- Automatic fingerprinted general and annual artist sprites; source SVGs remain available independently.
- Reusable SVG macros, viewBox detection, internal reference namespacing, static-art validation and standalone fallback.
- Explicit trusted inline mode for complex single-instance artwork; no new runtime JavaScript or dependencies.
- Local SVG catalogue, performance dependency accounting and symbol-target validation.
- Preserves artist logo auto-assignment and dimension detection; existing public templates intentionally untouched.

## 1.5.1 — local news editor

- News editor on the same local server: create/edit/delete, immutable slugs, annual selection, search/filter, pin, draft/unlisted/noindex and featured image references.
- Markdown body preview and static rendering using pinned markdown-it; raw HTML and inline images disabled. Legacy paragraph arrays remain supported.
- Shared navigation, sticky save actions, structured artist link rows and automatic platform label suggestions.
- Seven dependency-free news tests, two renderer tests and an additional Playwright scenario per browser. No new public runtime JavaScript.
- Local-only news JSON storage; no scheduled publishing, database or uploads.

## 1.5.0 — local artist editor (front-end v1.4 deferred)

- Local-only Node content editor for creating and editing annual artist profiles; search, billing order, publishing controls, media references and previews.
- Stable identities and slugs, historical read-only views, performance-reference deletion safeguards, revision conflicts and pre-save backups.
- Reuses v1.3 content validation; no new dependencies or public runtime assets.
- Seven new Node tests and one additional browser scenario per browser. Full local browser/Eleventy verification pending.
- News and media-page editors intentionally deferred.

## 1.3.0 — festival content architecture

- Stable artist identities with year-scoped public profiles and independent performance records; recurring artists preserve their previous annual biography and media.
- Validated edition JSON for artists, dates, venues/stages, performances, tickets, sponsors, FAQ and static news. Empty production data, separate fictional local fixtures.
- Shared semantic edition views and paginated artist/news pages, year-aware SEO metadata, generated sitemap entries and conditional event/artist/news JSON-LD.
- Retained v1.2 Sass, fingerprinting, image helpers, browser tests and optional build-info footer. No new dependencies.
- Local content test lab, 12 new unit tests, extra integration checks, disposable indexable build simulation and 2 browser scenarios per browser.
- Incremental overlay release; no deletions required. Full dependency-driven execution remains to be verified locally.

## 1.2.0 — performance and Sass

- Carried forward Node 22/24 engine compatibility and Eleventy default-only settings export.
- Dart Sass SCSS modules, BEM partials, automatic watch compilation and production compression.
- esbuild ESM bundle; conservative opt-in SVGO; content-addressed CSS, JS, SVG and fonts.
- Immutable cache rules for generated paths; fingerprint and source exclusion checks.
- Cloudinary presets, color placeholders, optional quality/fit/version, one-shot fallback.
- Local estimated gzip/Brotli report with budgets, additional unit/integration/browser checks.
- Full dependency-driven build and browser verification remains local; static snapshot export deferred.

## 1.1.0 — architectural foundation

- Reorganized v1.0 helpers into core and festival layers; retained Eleventy 3.1.8 and public output.
- Registered annual edition data and calculated permanent paths, year-filtered listings, navigation and breadcrumbs; temporary current-edition Netlify aliases and archive index.
- Central settings and working feature toggles for basic native CSS View Transitions and Cloudinary band photos. CSS layers and modular BEM shell.
- Hardened publishing: drafts, samples, test fixtures and dev pages excluded from all deployable builds; noindex until production launch opt-in; preview sitemap empty.
- Local test lab and generated synthetic image fixtures, optional live Cloudinary smoke test; 11 unit tests, integration and Playwright suites; expanded build validator.
- Added deployment, migration, testing, architecture, archive and ADR documentation.
- Deferred immutable snapshot generation, final design, richer content models, asset optimization and reporting, advanced Cloudinary placeholders/fallbacks, dynamic news.
- Unit tests passed in generation environment; Eleventy and browser test execution pending local install.

## 1.0.0

Initial Eleventy SEO starter with Cloudinary helper, Nunjucks, publishing controls and Netlify deployment.
