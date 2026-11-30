# v1.1 → v1.2 migration

This is a full source replacement of the original v1.1 starter, with the two locally verified fixes carried forward. It is not a live repository export. Preserve `.git` and any changes/configuration you added since v1.1 (including Cloudinary cloud name, actual content, environment files, and any custom Netlify settings). Commit working v1.1 via GitHub Desktop if you want a recovery point; no CLI Git or tag required. Extract ZIP into a separate location first. Replace the old source tree, not the repository itself. If retaining your lockfile, `npm install` will update it; commit the resulting lockfile, then use `npm ci` for reproducible installs. No lockfile is supplied because the npm registry was not reachable in the generation environment.

Old `src/assets/css/` is obsolete: styles were moved into `src/assets/scss/` and converted to SCSS partials. Delete the old directory rather than retaining both. Do not copy `public/`, `node_modules/`, reports, or test results between releases. If you have modified `main.css` or components, port them into the corresponding SCSS partials. Update any hardcoded old stylesheet/JS/SVG links to `assetUrl` or explicit stable static paths. Core/festival structure and edition content paths remain the same. The two compatibility fixes are already in `package.json` (`22.x || 24.x`) and `src/_data/settings.js` (default-only export). Netlify remains Node 24.

From Windows CMD in your repository:

```cmd
npm install
npm test
npm run build
npm run dev
```

Check `/`, `/2027/`, `/2027/lineup/`, `/2028/` (local fixture), `/dev/images/`, `/dev/svg/`, `/dev/transitions/`. Edit `src/assets/scss/core/_tokens.scss` temporarily (e.g. background color), save while server is running, confirm updated styles and new `main.<hash>.css` URL in browser, then restore the change. Verify no extra raw SCSS/JS requests. Stop server with Ctrl+C. Run `npm run test:all` (Playwright browsers already installed on the user's machine; reinstall only if needed). Then `npm run build` again, open `reports/performance.html`, inspect `public/assets/build/`, `public/_headers`, and confirm `public/dev/` and `public/2028/` are absent. In GitHub Desktop review changes, push development branch, and verify remote CSS/JS load and actual Cache-Control on hashed assets, noindex headers, no fixture pages and redirects. The source build and automated tests run without paid deployment. No DNS changes or launch flags yet.

Known limitations: full dependency installation, Sass/Eleventy rendering, esbuild/SVGO execution and browser tests could not be run in the generation environment (registry DNS blocked). Unit tests and synthetic report/validator tests were run where possible; local end-to-end build is the acceptance gate. Real Cloudinary behavior still requires a configured cloud and test photo. No final design or real user SCSS was supplied. Historical snapshots, complete content models and Netlify Blobs remain future work.
