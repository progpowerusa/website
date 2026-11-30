# v1.2.0 → v1.3.0 migration

Use the **incremental patch ZIP** if you have the working v1.2.0 and footer patch. This release does not change SCSS, JS bundle source, asset helpers, Cloudinary configuration, `site.js`, `settings.js`, Netlify config or the footer. The footer automatically reports 1.3.0 from package.json. The separate complete starter ZIP includes all v1.2 files and the footer for a new installation.

1. Stop the server with Ctrl+C. Commit your working v1.2 files using GitHub Desktop, preferably on `develop`. No CLI Git or tag needed.
2. Extract the patch directly into your repository root (where package.json is). Allow replacement of the affected files. **Do not delete any existing directory or node_modules.** Review the file list and GitHub Desktop diff first if you customized any of the affected templates. No deletions required; previous Markdown fixtures remain for backwards regression testing. The new `content/` files are initially empty.
3. Keep package-lock.json. `npm install` updates root package version; dependency versions are unchanged. No new browser download needed.
4. Run `npm test` (26 expected), `npm run build`, `npm run dev`. Browse `/dev/content/` and inspect 2027/2028 profiles, schedules, tickets, FAQs, sponsors and news. Footer reports 1.3.0. Confirm noindex stays enabled.
5. Stop server, run `npm run test:all`. Existing browser suite plus 2 added scenarios per browser: expect 39 passed and 3 optional live Cloudinary skips if unconfigured. The isolated published-content test uses a disposable directory and node_modules junction on Windows. It never changes your original settings.
6. Run `npm run build` again. Verify `public/` contains no dev, content, generated, fictional 2028 or sample/draft profile/news directories. Default production content is empty, so no actual artist pages are emitted. Open reports/performance.html and compare to v1.2 baseline (1.98 KB estimated homepage, 39.21 KB raw / 12.02 KB estimated Brotli entire output). These are estimates, not real network benchmarks.
7. Review diff and commit to develop, enable Netlify branch deploy if not enabled. Confirm deployed noindex, no fixture data and fingerprint headers. Do not change DNS or enable production indexing.

Data edits are watched through Eleventy `addWatchTarget`; verify a JSON edit refreshes the rendered lineup on your machine. If live data invalidation does not refresh, restart the server and report the behavior. Do not edit test fixtures to supply real content. See content-model.md.
