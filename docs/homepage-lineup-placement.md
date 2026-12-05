# Homepage lineup placement (v1.5.3)

Extract this incremental patch at the repository root, after the linked lineup patch. It changes only three Nunjucks templates and adds this note and a browser regression test. No source SVG, JSON, SCSS, navigation, editor or generated assets are replaced.

- `/` selects `settings.currentEdition` and opts into the linked poster.
- `/{year}/` selects its own edition and opts into the poster (if that year's SVG exists).
- `/{year}/lineup/` includes the same component without opting in, so the full artist logo list is used at every viewport width. No poster markup appears on that page.
- Home pages retain the existing desktop HTML list, mobile logo list, static fallback and SVG accessibility/link assignment. News, dates, page URLs and metadata are unchanged.
- On mobile the existing inline SVG is hidden via CSS, not removed from the HTML response. This patch does not change that performance trade-off.

To restore the former placement, remove `showLineupPoster` from the home includes and explicitly set `showLineupPoster = true` before the include in the desired edition lineup template. The component defaults to list-only. `lineupYear` defaults to `edition.year` when not supplied; the root homepage supplies its current edition explicitly.

Run `npm run dev` and check `/`, `/2027/`, `/2027/lineup/` at desktop and mobile widths. The server should rebuild on template changes without a restart. Optional regression test (stop the dev server first if Playwright starts its own): `npx playwright test test/browser/lineup-placement.spec.js --project=chromium`. It checks list-only rendering, responsive poster visibility and matching artist URLs. The full local build/browser test was not run in the authoring environment.
