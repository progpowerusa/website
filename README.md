# ProgPower USA — Eleventy SEO starter

Version 1.0.0 | Eleventy 3.1.8 (pinned) | Node.js 24 LTS | Nunjucks | Netlify | Cloudinary

A flat-file, framework-free foundation for the festival redesign. This is source code, not a finished website or a migration of the existing WordPress content. Navigation and page types are initial placeholders. No real lineup, dates, ticket details or social IDs have been invented.

## 1. Local setup

Install Node.js 24 LTS (https://nodejs.org/). From this directory in PowerShell, Terminal or a VS Code terminal:

```sh
npm install
npm run dev
```

Open http://localhost:8080. Eleventy serves `public/` and watches source files. Stop with Ctrl+C. `npm install` creates `package-lock.json`; commit that file to GitHub along with the source. Later, use `npm ci` for repeatable installs.

```sh
npm test          # Dependency-free Node helper tests
npm run build     # Clears public/, runs Eleventy, validates output
npm run validate  # Recheck generated public/ without rebuilding
npm run clean     # Deletes public/ only
```

`public/` is generated and excluded from Git. Never edit it directly. Restart the dev server after removing or renaming files if stale pages remain.

## 2. Where to work

| Path | Purpose |
| --- | --- |
| `eleventy.config.js` | Main configuration and passthrough assets |
| `config/seo.js` | URL, metadata, JSON-LD, launch and sitemap rules |
| `config/cloudinary.js` | Responsive image HTML and delivery URLs |
| `config/collections.js` | Band, festival, news and sitemap collections |
| `config/drafts.js` | Exclude drafts from full builds |
| `src/_data/site.js` | Site title, description, canonical origin, social image, launch switch |
| `src/_data/navigation.json` | Initial navigation |
| `src/_data/festival.json` | Placeholder central festival data, not yet wired into pages |
| `src/_includes/layouts/` | Base, generic page, band, festival, news |
| `src/_includes/partials/` | Head, SEO, structured data, header, navigation, footer |
| `src/assets/css/main.css` | Minimal accessible CSS and BEM hooks |
| `src/assets/js/site.js` | Empty vanilla JS entry point |
| `src/bands/`, `src/festival/`, `src/news/` | Content and collection index pages |
| `src/pages/about.md` | Generic Markdown page example |
| `src/archive/` | Reserved for future archive content |
| `src/_redirects` | WordPress migration redirects |
| `src/headers.njk` | Generated Netlify headers |
| `src/sitemap.xml.njk`, `src/robots.txt.njk` | Search engine discovery |
| `scripts/validate-build.js` | Lightweight post-build smoke checks |
| `test/helpers.test.js` | Unit tests |
| `docs/structured-data.md` | Page-specific schema examples |

## 3. Page metadata and publishing controls

Example front matter (Markdown page body follows the second `---`):

```yaml
---
layout: layouts/page.njk
title: Venue information
description: A useful, unique description of the venue page.
permalink: /venue/
lastModified: '2026-11-28'
breadcrumbs:
  - { label: Home, url: / }
  - { label: Venue, url: /venue/ }
---
```

Optional fields:

- `seoTitle`: overrides the generated HTML title. Otherwise inner pages use `Title | ProgPower USA`; the homepage uses the site title.
- `description`: defaults to the site description. Always supply unique copy for real pages.
- `canonicalUrl`: explicitly overrides the canonical URL. A page with this override is omitted from the sitemap (even if self-canonical). Use only when necessary.
- `socialImage`: an absolute public URL or root-relative path; `socialImageAlt` supplies its description. Otherwise site-level settings apply. No placeholder image is emitted.
- `ogType`: `website` by default; set `article` for news. `publishedAt` / `lastModified` can supply article dates (quote ISO dates/timestamps in YAML). Set actual meaningful modification dates, not build timestamps.
- `noindex: true`: page is still built and accessible, but omitted from the sitemap and carries a robots noindex tag. It may still be linked from collection listings.
- `unlisted: true`: removes a page from the visible band/news/festival collections only. Combine with `noindex: true` if you want a shareable page excluded from indexing and listings.
- `sitemapExclude: true`: removes the page from the sitemap without preventing indexing.
- `draft: true`: visible via a direct URL in local serve mode; excluded from visible collections, sitemap and full builds. Do not use drafts as a security boundary.
- `starterSample: true`: sample page is built but kept out of visible collections, sitemap and search indexing. Remove the sample files before launch or replace with approved content and remove the flag.
- `schema`: optional page-specific JSON-LD object; see `docs/structured-data.md`.

All preview HTML pages have noindex. The Netlify `_headers` file additionally applies `X-Robots-Tag: noindex, follow` to preview responses. Preview robots.txt intentionally allows crawling so crawlers can see noindex. This is not password protection. Do not put confidential material on public preview deployments.

The preview sitemap is generated with proposed production URLs for inspection, but is not advertised in preview robots.txt. It excludes drafts, sample pages, noindex pages and canonical overrides.

## 4. Cloudinary

Set the public cloud name in `src/_data/cloudinary.js` or set the environment variable `CLOUDINARY_CLOUD_NAME` in your terminal and Netlify. No Cloudinary SDK, API secret, account access or upload pipeline is needed to deliver public assets. The starter works without a Cloudinary account until you use an image shortcode.

PowerShell (current terminal session):

```powershell
$env:CLOUDINARY_CLOUD_NAME = 'your-cloud-name'
```

Nunjucks or Markdown with Nunjucks processing:

```njk
{% cloudinaryImage "bands/band-name/promo", "Band promotional photograph", { width: 1600, height: 900, sizes: "(min-width: 900px) 800px, 100vw", eager: true } %}
```

The helper produces `srcset`, `sizes`, dimensions, automatic format/quality, lazy loading by default, and high fetch priority for explicitly eager images. It uses `c_fill,g_auto` for the requested aspect ratio; supply dimensions appropriate to your source to avoid unwanted cropping or enlargement. Use public IDs without file extensions unless the extension is literally part of the public ID. Use `{ decorative: true, width: 800, height: 450 }` with an empty alt for decorative images only. Use eager images sparingly for primary above-the-fold imagery.

The `band.njk` layout accepts a front matter `image` object with `id`, `alt`, `width`, `height`. Remove the object if no photo is available. Set a separate page `socialImage` URL when available. For a 1200×630 JPEG sharing URL in Nunjucks: `{{ "bands/band-name/promo" | cloudinarySocial }}`. You can put the resulting URL directly into front matter.

## 5. GitHub and Netlify

Initialize a new Git repository in this folder (or copy the files into your existing new repository). After `npm install`, commit the generated lockfile. Push to a GitHub repository and connect it to a new Netlify site. The included `netlify.toml` sets the build command to `npm run build`, output to `public`, and Node version to 24. Do not point the live festival domain at this development site yet.

### Before launch

- Replace all sample and placeholder content, remove sample pages, finalize navigation and archive structure.
- Confirm the official canonical hostname in `src/_data/site.js` (initial assumption: `https://progpowerusa.com`, without `www`). All production absolute URLs use this origin, not the preview host.
- Add approved social preview images, official logo and official `sameAs` URLs. Configure Cloudinary as needed.
- Inventory existing WordPress URLs and map changed URLs individually in `src/_redirects`. Avoid redirecting all missing pages to the homepage. Retain genuine 404s.
- Check all internal links, keyboard navigation, mobile behavior, WCAG accessibility, metadata, structured data and performance. Run Google's Rich Results Test with verified event pages. These checks are not fully automated by the starter.
- Set `launchReady: true` in `src/_data/site.js` **and** `SITE_INDEXABLE=true` in the Netlify production environment. Both are required; deploy previews remain noindex. Never set the variable on preview sites intended to be private. Check actual deployed response headers and HTML after launch.
- Verify live sitemap and robots.txt, confirm the preferred domain redirects, and submit the sitemap through Google Search Console. Enable analytics only after deciding the actual GA4 measurement ID and consent approach.

To test indexable output locally after editing `launchReady`, use PowerShell `$env:SITE_INDEXABLE = 'true'; npm run build`, then remove the variable (`Remove-Item Env:SITE_INDEXABLE`). Local `npm run dev` remains noindex. Set `launchReady` back to false if the site is not approved for launch.

## 6. What is intentionally not here

No CSS framework, JS framework, database, CMS, analytics script, SCSS compiler, bundler, minifier, RSS feed, SVG poster integration, content migration, fake event markup, or WordPress URL mappings. Add these only as requirements become clear. The central festival data file is a starting point; deriving event schema, lineup pages, and schedule data from it is the next phase once the content model is agreed.

## 7. Verification and limitations

Eleventy 3.1.8 was verified against the npm listing and official release history (Nov 28, 2026). The source code was generated from scratch, not copied from another starter. Six Node helper tests passed in the generation environment (Node 22.16); JS syntax checks also run there. Registry access was unavailable, so `npm install`, the Eleventy render, browser testing and Netlify deployment could not be completed here. No fabricated lockfile or prebuilt output is included. First install on Node 24 and run `npm run build` to verify template rendering and the smoke validator before relying on the project.

The validator checks expected output files, metadata, duplicate titles/canonicals (warnings), H1 count (warning), JSON-LD syntax, image alt attributes and preview controls. It is not a full HTML parser, SEO crawler, accessibility audit or Google rich-result validation.

References: https://www.11ty.dev/docs/versions/ · https://www.11ty.dev/docs/ · https://www.11ty.dev/docs/config-preprocessors/ · https://docs.netlify.com/ · https://cloudinary.com/documentation/image_transformations
