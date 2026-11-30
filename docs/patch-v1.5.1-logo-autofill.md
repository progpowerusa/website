# v1.5.1 — Automatic artist logo assignment

This patch includes the preceding SVG dimension hotfix. Apply over v1.5.1 (with or without that hotfix). Stop `npm run editor`, extract the ZIP in the repository root, restart `npm run editor`, and refresh the browser. No dependency installation or content migration is needed.

- Store SVGs at `src/assets/editions/{year}/logos/{artist-slug}.svg`. The slug is the permanent URL slug, not the display name or artist ID.
- The editor checks this path when creating a profile, changing a new profile's slug, choosing a registered artist, or opening an active-edition profile with no assigned logo. The lookup is debounced while typing.
- A matching file populates its relative path, dimensions and preview. Save writes the normal annual JSON logo record. A final lookup at save time covers quick saves before the debounce has completed.
- A missing file is optional. Export the SVG later and click **Find matching logo**, or enter a custom path. Existing assigned paths and dimensions are preserved. Clear the path before choosing Find matching logo to replace an assignment. Clearing the path intentionally suppresses lookup until retry or reopening the profile. Historical editions are not changed.
- Invalid/missing dimensions still need manual values; existing schema requires positive integer dimensions. SVGs are parsed for dimensions only, not inserted as inline markup.

Checks: `node --test test/unit/logo-lookup.test.js` (three tests pass); `npx playwright test test/browser/editor.spec.js` (updated, requires installed dependencies and local browsers). Chromium navigation to loopback is blocked in the authoring environment; full local UI regression remains unverified.
