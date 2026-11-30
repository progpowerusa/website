# Migration from v1.0 to v1.1

**This archive is a complete replacement source tree based on the original ZIP, not an overlay update.** Your working repository may contain changes unknown to us. Keep `.git`, existing `.env`/local credentials, and current lockfile (npm install will update it). Back up or commit your current code first. Do not delete repository history or blindly replace custom files.

1. GitHub Desktop: ensure v1.0 changes are committed; create a `develop` branch from the working `main`. Optionally tag baseline `v1.0.0`. Work on develop.
2. Extract the ZIP outside your repo. Diff `progpower-usa-starter-v1.1/` with your project. Copy source files into existing repo root, not into a nested folder. Preserve any custom changes, especially `src/_data/site.js`, Cloudinary settings, redirect rules, package.json custom scripts, netlify.toml, and README notes. Reconcile them into the new equivalents. Remove the obsolete v1.0 paths below only after reviewing. If copying as a clean replacement, remove only the old tracked `config`, `src`, `scripts`, `test`, `docs` trees after backup and copy their new equivalents; never delete `.git`, env files or unrelated work.
3. `npm install` to refresh lockfile and add Playwright. Commit the lockfile. `npm test`, then `npm run build`. If build fails, stop and retain the exact terminal output rather than pushing.
4. `npm run dev`: test `/`, `/2027/`, `/2027/lineup/`, `/2027/bands/example-band/`, `/archive/`, `/dev/`. `2028` is a local-only fictional edition. Root aliases are Netlify redirects (not served by plain Eleventy locally).
5. Stop server. `npm run test:integration`; `npm run test:browser:install`; `npm run test:browser`. Run `npm run build` again afterward. Review the Git diff.
6. Enable develop branch deploys in Netlify if not already enabled, push develop and inspect the deployed preview. Verify `/lineup/` redirects temporarily to `/2027/lineup/`, `X-Robots-Tag: noindex, follow` and no `/dev/` or fixture paths. Do not merge to main or change DNS/indexing until ready.

## Obsolete v1.0 paths

- `config/{seo,cloudinary,filters,shortcodes,drafts,collections}.js` → `config/core/` or `config/festival/` (drafts renamed publishing).
- `src/bands/`, `src/festival/`, `src/news/` → `src/editions/2027/` (annual pages and local fixtures).
- `src/_data/festival.json`, `src/_data/navigation.json` → edition registry and navigation utility.
- `src/_redirects` → `src/redirects.njk`; manually merge real redirect rules into the generated template; do not leave both writing the same output.
- `test/helpers.test.js` → `test/unit/helpers.test.js`.
- `src/archive/.gitkeep` → actual archive index.

`public/` and `node_modules/` are not in the ZIP; they are generated locally. No lockfile generated in this environment because npm registry access failed. See CHANGELOG and testing docs for scope and limitations.
