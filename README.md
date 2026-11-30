# ProgPower USA — Eleventy festival starter v1.3.0

Eleventy 3.1.8 (pinned) · Node.js 22 or 24 LTS · Nunjucks · Netlify · Cloudinary. Static-first, design-neutral architecture. This is the festival content architecture release, built on locally verified v1.2.0 plus the diagnostics footer. No confirmed festival dates, artists, prices or announcements are supplied.

## Start here (Windows CMD)

See [v1.3 migration guide](docs/migration-v1.2-to-v1.3.md). Use the incremental patch over v1.2.0 with the footer update, or use the complete starter for a fresh checkout. Do not delete your existing files when applying the patch. Preserve `.git`, environment configuration and project changes. Keep the existing lockfile initially; `npm install` updates it. Never copy secrets into the repository.

```cmd
node -v
npm install
npm test
npm run build
npm run dev
```

Open http://localhost:8080/ and http://localhost:8080/dev/. Stop with Ctrl+C before running other commands that use port 8080 or overwrite `public/`.

```cmd
npm run test:integration
npm run test:browser:install
npm run test:browser
# or run all three suites after installing browser binaries:
npm run test:all
```

`npm run build` cleans `public/`, compiles and fingerprints assets, validates deployable files, and generates local performance reports. `npm run dev` also cleans `public/`, then includes local fixtures and drafts. Never manually upload `public/` from the dev server. The Netlify build command always runs the clean production build. Integration tests write separate `.test-output/` directories; browser tests start a local dev server and use `public/` (clean it with a production build afterward). No test deployment is needed. Playwright installs browsers only on request. Browser binaries, output, reports and `node_modules` are ignored by Git.

## Where to work

- `config/core/`: SEO, image shortcode, URL validation, publishing controls.
- `config/festival/`: edition registration, navigation, breadcrumbs, collections, content validation and data-driven views.
- `content/artists.json`: stable artist IDs and permanent slugs. `content/editions/<year>.json`: annual profiles, performance records, venue/stage/day data, tickets, sponsors, FAQ and news. Read [content model](docs/content-model.md).
- `src/generated/`: Eleventy pagination templates for permanent artist/news pages; `src/_includes/festival/`: shared semantic views.
- `test/fixtures/festival/`: fictional data merged only for local/test builds; `/dev/content/` exercises the content framework.
- `src/_data/site.js`: festival identity, canonical hostname, launch readiness and social metadata.
- `src/_data/settings.js`: current year, registered years, feature toggles, transition duration.
- `src/editions/2027/`: year-specific templates and content; `edition.json` is edition metadata; `2027.11tydata.js` supplies edition context and calculated permalinks.
- `src/editions/2028/`: explicitly fictional local-only rollover fixture. Do not publish it as real content.
- `src/pages/`, `src/archive/`: global pages and past edition directory.
- `src/dev/`: test lab; not deployed. `test/fixtures/images/`: synthetic image variants copied only in local/test mode.
- `src/assets/scss/`: Dart Sass partials, native CSS layers and BEM shell; no final branding. See [Sass workflow](docs/sass.md).
- `src/redirects.njk`: generates Netlify `_redirects` including temporary current-edition aliases. Local Eleventy server does not emulate Netlify redirects; use permanent year paths locally.
- `docs/`: architecture, migration, decision records, deployment and test instructions.

## Routes

`/` = current festival landing; `/2027/`, `/2027/lineup/`, `/2027/schedule/`, `/2027/tickets/`, `/2027/information/`, `/2027/news/` = permanent edition routes. `/about/` and `/archive/` are global. `/lineup/`, `/bands/`, `/schedule/`, `/tickets/`, `/festival/`, `/information/`, `/news/` are Netlify 302 aliases. Permanent artist pages follow `/2027/bands/<slug>/`.

Edition-aware links: `{{ "/lineup/" | editionUrl(edition.year) }}`. On global pages use `settings.currentEdition`. Add new year directories, `content/editions/<year>.json`, and register in settings. Changing the current year changes convenience routes and global navigation only. See [architecture](docs/architecture.md) and [annual archives](docs/annual-archives.md).

## SEO and publishing

Existing v1.0 title/description/canonical/Open Graph/Twitter and page-specific JSON-LD support remains. Edition titles include the year. Automatic edition breadcrumbs apply when explicit breadcrumbs are absent. A canonical override still excludes a page from sitemap. Flags `draft`, `starterSample`, `devOnly`, `fixture` are **local-only**; `unlisted` excludes listing collections; `noindex` excludes indexing and sitemap; `sitemapExclude` excludes only sitemap. `unlisted` alone does not make a page private. Use real ISO dates for `lastModified` and `publishedAt`; see [structured data](docs/structured-data.md).

All builds are non-indexable until `launchReady: true` in `site.js` AND `SITE_INDEXABLE=true` scoped to Netlify's production context. The context must be `production`; local builds and previews always noindex. Before launch the sitemap is deliberately empty and robots.txt does not advertise it. Robots allows crawling so noindex can be discovered. This is not access control: never push embargoed information to a public preview. At launch verify the official hostname, remove placeholder content, add legacy redirects and check deployed headers.

## Cloudinary

Windows CMD (current terminal session):

```cmd
set CLOUDINARY_CLOUD_NAME=your-cloud-name
set CLOUDINARY_TEST_PUBLIC_ID=2027/test/photo
```

Set `CLOUDINARY_CLOUD_NAME` in Netlify when real photos are used. Public ID is only needed for optional local live smoke tests. No API secret is required for image delivery. Original shortcode is preserved:

```njk
{% cloudinaryImage "2027/bands/example/promo", "Band photo", { width: 1600, height: 900, sizes: "(min-width: 900px) 800px, 100vw", eager: true } %}
```

Band layouts support the existing `image` object (`id`, `alt`, `width`, `height`). Images are cropped to requested aspect ratio via `c_fill,g_auto`; standard width candidates, automatic quality and format, dimensions, lazy default and eager hero priority are included. v1.2 adds presets, a zero-request color placeholder, optional version and preserve-fit settings, and a local fallback on image error. See [images](docs/images.md). For decorative images use `decorative: true` with empty alt. Live Cloudinary tests are optional, local only and use real credits. Synthetic local test images require none.

## Deployment

Keep main as production; create develop from the working baseline; enable branch deploys for develop in Netlify. No DNS changes. See [deployment](docs/deployment.md). Commit the updated package-lock.json after a successful install. `npm ci` thereafter. Do not turn on launch flags now.

## Asset pipeline and reports

Dart Sass compiles `main.scss` and `transitions.scss` on each build and watch rebuild. esbuild bundles `site.js`; SVGO conservatively optimizes opt-in standalone SVGs. Files are content-addressed and cached immutably under `/assets/build/`. Read [Sass workflow](docs/sass.md) and [performance](docs/performance.md) before porting existing work CSS. Open `reports/performance.html` after `npm run build`. This report estimates local asset sizes; it does not measure actual network, Cloudinary or Core Web Vitals. The only added runtime code is a small vanilla JS image error handler.

## Verification status

v1.2 was locally verified by the project owner (33 browser tests passed, 3 optional Cloudinary tests skipped). v1.3 adds 12 unit tests, generated-content integration tests, a disposable launch simulation and two browser scenarios per engine. All 26 unit tests and JS syntax checks passed in the generation environment (Node 22.16); registry DNS still blocked dependency installation and full Eleventy/browser execution. No fabricated lockfile or generated site included. No actual Figma or work SCSS supplied; patch preserves existing SCSS. Automated immutable snapshots, analytics, dynamic news and final IA/visual design remain deferred. Build validation is a lightweight scan, not a comprehensive HTML/SEO/accessibility auditor. Native transition animation needs manual visual verification.
