# Alumni Manager — incremental local tools patch

## Install

Extract at the existing v1.5.3 repository root (the directory containing `package.json`). Stop and restart both `npm run editor` and `npm run dev` because the local server and Eleventy configuration have changed. Open http://127.0.0.1:8090/alumni/ or use Alumni Manager in the existing editor navigation. No dependency installation is required beyond the existing project dependencies.

This patch replaces the previous editor server/store and its three navigation-bearing HTML shells using the accumulated navigation/photo-autofill patches. It adds two explicit watch targets to the previous `eleventy.config.js` from the navigation-editor patch. If your local config has other changes, merge just the two `addWatchTarget` lines instead of overwriting it. It adds `test:alumni` and one entry to the existing unit test command. Public templates, SCSS, public assets and both source JSON files are NOT included or overwritten.

## Data sources and editing rules

- `src/_data/alumni.json`: preserve `editions`, `groups`, performance records, `cancellations`, `reviewNotes`, `source`, `artistLinks` and unknown fields. Optional `artistNames` maps permanent IDs to display-name overrides. Original performance `name` is still the historical billing name.
- `src/_data/artist-relationships.json`: preserve `groups`, `aliases`, `aliasNotes`, `externalArtists`, rules and unknown fields. Only explicit alias mappings resolve an identity. Connections never traverse overlapping groups or merge direct counts. The combine-history flag is editorial metadata; existing public behavior remains unchanged.
- `src/_data/alumniIndex.js`: small wrapper around `config/festival/alumni-index-model.js`, which is the original index logic extracted into a shared pure function with optional display-name overrides. The public data shape is unchanged. Existing approved-only public relationships are retained; the local editor displays provisional groups too.
- Editions and group IDs are immutable in the UI. Both 2001 editions remain distinct. Every performance is a separate record, even identical artists within a group. Reordering moves entire objects, not just artist IDs. Cancellations are edited separately and never counted as performances.
- Returning artist = more than one distinct edition ID, not more than one set in a single edition. Coverage = historical canonical artists with valid URL fields divided by total historical canonical artists; non-applicable cases are included in the denominator and remain visible in missing-link filters. Cancelled-only and external-only identities are selectable in relationship/edition pickers but not counted in the alumni artist dashboard. Metal Archives status uses existing `status`; Bandcamp uses `bandcampStatus`. `profile-located` and `release-located` indicate discovery, not manual verification. Explicit `verified`, `source-checked` and `user-confirmed` statuses count as verified in the Unverified links filter. Searches open external websites; no scraping or API requests.
- The supplied `alumni(2).json` contains no `artistLinks`. If your working copy is the enriched version, the manager reads it directly. If it is the older version, use the optional file input in Overview to import only absent `artistLinks` properties from `alumni-with-metal-archives-and-bandcamp.json`. Existing keys (even intentionally null values) are not replaced; no historical records are imported. The import is a draft operation and requires Save. No enrichment dataset is bundled.

## Saving

The manager edits a cloned draft of both documents in memory. Switching artist/edition/group or modes does not discard edits. Save or Ctrl+S writes only changed documents. Both originals are backed up in `.editor-backups/<timestamp>-<uuid>-alumni/` before writes. Each file uses the same temporary-file rename pattern as other editors. If a later file write fails the earlier file is restored; this is not a database transaction, and an abrupt process/power failure between files can still require backup recovery. File revisions include both exact source files; a stale tab cannot overwrite another save. A restarted local server refreshes the auth token but retains the original revision check. Destructive actions prompt for confirmation. Potential duplicate identities are warnings, not a deduplication operation.

JSON parsing, unique edition/group IDs, required fields, dates, day numbers, link URL schemes, relationship and cancellation references, alias cycles, and duplicate canonical members are checked before writes. An identity can be introduced explicitly via New artist; it is recorded under `artistNames` and attached to a performance or relationship. Some unknown custom metadata is deliberately not schema-validated; the manager retains it rather than rewriting it.

## Tests

Run `npm run test:alumni` for the focused Node unit/HTTP tests. They also run under `npm test`. For the browser test after installing the existing Playwright browsers: `npx playwright test test/browser/alumni-manager.spec.js --project=chromium`. The project's standard browser config starts Eleventy as usual. The test creates isolated temporary JSON files and does not edit your archive.

Manual smoke test: keep the local Eleventy dev process running, edit a display name or a verified link, save with Ctrl+S, confirm the backup folder and observe the rebuild; revert the change in the manager if it was only a test. Test drag-and-drop and the Move up/down buttons on a historical group. Check public `/alumni/` and `/alumni/lineups/` without styling changes.

Production isolation: UI files live only in `tools/editor/`, outside Eleventy's `src` input and passthrough paths. The existing loopback-only editor process serves them, not Netlify. No public artist pages are added.

## Verification at packaging

Node 22: nine new tests and sixteen existing editor regression tests passed in a reconstructed boilerplate. The exact uploaded archive and relationship data passed validation; the extracted index is checked against the original data shape. Full Eleventy build/watch validation requires the project's installed dependencies, which are unavailable in the authoring environment. Chromium navigation was blocked by environment policy, so the included browser test remains for local execution.
