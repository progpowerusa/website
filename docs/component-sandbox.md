# Component sandbox in ordinary development

After applying the Google Maps widget and its test-page patch, run `npm run dev` as usual. The main navigation has a **Components** link to `/dev/components/` (including the Google Maps venue example).

To hide the link, restart `npm run editor` after applying this patch, open the Navigation tab and turn off **Components (local only)**, then save. The same setting is stored as `"components": false` in `content/navigation.json`. Existing navigation settings are preserved; absent `components` defaults to true. The URL remains accessible in local development when the link is hidden, just like other navigation switches.

The sandbox remains dev-only, noindex and excluded from collections. Neither the link nor the page is generated in production or hosted preview builds, even when the switch is enabled. The other `/dev/` pages and fictional records still require `npm run dev -- --lab`. The sandbox's full-lab backlink appears only in lab mode. A clean `npm run dev` or `npm run build` removes stale output before generating the site.

No SCSS, Google Maps helper, saved navigation JSON, artist data or npm dependencies are changed. The patch assumes the existing single CSS bundle, navigation editor, and Google Maps test-page patches have been applied.

Tests: `node --test test/unit/component-sandbox.test.js test/unit/google-map.test.js test/unit/editions.test.js test/unit/dev-preview.test.js` and `node --test --test-name-pattern=navigation test/unit/editor.test.js`.
