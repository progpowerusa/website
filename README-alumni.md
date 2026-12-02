# ProgPower USA — Alumni preview integration

An additive patch, not a replacement starter. Includes the two latest data files byte-for-byte, one build-time index, two static Nunjucks pages and scoped preview styling. No dependencies or Eleventy configuration changes are intended.

## Install

1. Extract this ZIP into a temporary folder and copy its `src/` and `tests/` contents into the existing repository, preserving folders. Review any filename conflicts before copying. Both JSON files are placed under `src/_data/` for Eleventy's global data loading. If the project already has copies elsewhere, keep one authoritative pair and adjust the two file paths in `src/_data/alumniIndex.js` accordingly.
2. The two page templates assume `layout: layouts/base.njk`. If the existing page uses another layout or requires additional front matter for publication/SEO, copy that front matter from an existing public information page, preserving each alumni template's title, description and permalink. The latest starter source was not available to verify this.
3. Add an **Alumni** link to the existing navigation: `/alumni/`. Past Lineups is linked within Alumni at `/alumni/lineups/`. No individual alumni pages are generated.
4. Run `node tests/alumni-index.test.cjs` and `npm run build`. Preview both URLs locally. If the project has an output budget or link checker, review its output. Run the dev server, then verify JSON edits trigger index updates; restart the server if the project's watcher does not invalidate JS global data on JSON edits.
5. Optional current artist indicator: in the existing artist template, set `alumniArtistId` to the actual registry ID and include the partial:

```njk
{% set alumniArtistId = artist.id %}
{% include "alumni/artist-indicator.njk" %}
```

Use the actual registry variable if different. The current artist registry was not available to verify IDs or the template insertion point. This partial assumes the current festival is after the historical archive; it is not intended for historical profiles.

## Behavior

- Every source listing counts as a performance. Edition counts use edition IDs, not calendar years. Cancellations are not read into the index.
- Aliases resolve to canonical IDs; original billing remains visible. Separate projects remain separate. Only source-checked or user-confirmed relationships appear in the public UI. No combined counts yet and no relationship traversal.
- Native details/summary provides expandable entries even without JS. The directory is rendered entirely at build time; a small inline script enhances search, sorting, repeat filtering and hash links. No client-side JSON fetch or library is required. Styles inherit the current site colors and are scoped to `.alumni`; migrate to the SCSS pipeline when finalizing the design.
- Counts reflect the supplied archive, not a new historical audit. Missing years/sets and uncertain identities remain subject to editorial review. The current lineup is not automatically added to the archive.

## Validation

Node index tests passed in isolation against the supplied JSON. Full Eleventy build, layout integration, navigation, CSS/theme behavior, browser/Playwright tests and actual current artist IDs remain unverified because the current source tree is not available.
