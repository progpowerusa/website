# Local content editor — v1.5.1

The public site remains static. The editor lives under `tools/editor/`, outside Eleventy's input and output. It uses Node's built-in HTTP server and filesystem APIs; no additional public runtime assets. v1.5.1 adds news editing with build-time Markdown; media pages, uploads, drag/drop ordering, schedule editing and online publishing remain future work. See [news editor](news-editor.md) for the new workflow.

## Install and start (Windows CMD or PowerShell)

For v1.5.1, use the incremental update instructions in [news-editor.md](news-editor.md). The following describes the original v1.5.0 installation and verification.

1. Stop the existing dev server. Extract the v1.5.0 patch over v1.3.0. No files are removed. Keep `.git`, `node_modules`, `package-lock.json`, `content/`, `src/` and custom configuration. If you edited `package.json` or `.gitignore`, merge the patch changes rather than overwriting your additions. The only existing files replaced are `package.json`, `.gitignore` and `CHANGELOG.md`.
2. `npm install` (updates the lockfile version; dependency versions are unchanged).
3. `npm test` (33 tests expected with the original test suite and valid real content).
4. `npm run dev` in one terminal (website preview: http://localhost:8080/).
5. `npm run editor` in a second terminal in the same repository (editor: http://127.0.0.1:8090/ — use this exact address, not localhost).

No Git CLI required. Ctrl+C in each terminal stops its service. The editor does not start Eleventy, commit, upload, or deploy. If 8090 is occupied, stop the conflicting process before starting the editor. Restart the editor when you change framework settings or Cloudinary configuration. The real artist list starts empty if `content/` is empty; the demo fixture records intentionally do not appear.

## Daily workflow

- Choose the active year. Real historical editions are visible but read-only; fictional 2028 is excluded. Creating editions or switching the active edition still uses the existing framework settings and annual templates.
- Add an artist. The name suggests a lowercase ID and URL slug, editable before the first save. To add a returning artist, select an existing identity. Once saved, identity and slug are locked to avoid breaking public URLs or schedule references.
- Required: name, country, SEO description, biography, nonnegative integer billing order. Genres are comma-separated, biography is plain text (blank line separates paragraphs), official links use individual label and HTTPS URL fields. The lower the billing order, the earlier the artist appears in the lineup.
- Optional logo: put an SVG in `src/assets/editions/<year>/...` manually, enter its relative asset path and actual width/height. Click Preview SVG. The editor does not modify or upload artwork.
- Optional photo: use an existing Cloudinary public ID beginning with `<year>/`, alternative text, actual dimensions, fit and optional version `v123...`. Preview uses a maximum 640px variant with `auto:eco`; this consumes Cloudinary resources. A draft image reference can be saved without the account configured. The existing validator blocks publishing a photo when image delivery is enabled but Cloudinary is not configured.
- New records default to draft. Save or Ctrl+S writes source JSON; the editor provides a link to the generated local artist page. Draft pages are accessible locally but are not normally listed. To test lineup integration, mark a *disposable* draft published locally, then return it to draft or delete before committing. Publication is not a deployment. Unlisted and noindex are independent flags, not authentication. Never deploy or commit confidential content; managed asset files are not protected by draft status.
- Search/filter existing artists, edit fields and save. Unsaved changes prompt before switching records, year or leaving. External changes to content cause a conflict; copy any unsaved text you want to retain, then use Reload files and reapply the change. Reload reads actual files rather than resetting them to sample content.
- Associated performances are read-only. Deletion is blocked while any performance refers to the profile. Deleting a profile retains its stable registry identity, other years and media files. Run a clean production build after removing published records to remove stale generated routes. A local watch server may retain previously emitted files until restarted.

## Safety and storage

The HTTP server binds only to `127.0.0.1:8090`. Host/origin checks, a per-process mutation token, no CORS, a restrictive CSP and allowlisted routes limit unintended cross-site requests. This is a single-user local development tool, not a hardened hosted CMS or authentication system. Never expose it on a LAN, proxy it to the internet, or run on an untrusted shared computer. It reads actual content, including draft records. It never serves arbitrary repository files. Logo previews are limited to the selected edition's SVG paths.

The store uses the v1.3 `createFestivalContent()` validator across registered real years. It additionally checks local fixture identity collisions, logo file existence, stable IDs and stale revisions. Unknown top-level artist fields and all unrelated annual data are preserved. It does not validate live Cloudinary image availability on save; use the preview. Artist records retain the existing schema. News adds optional markdown and pinned fields. Two-file operations are not a database transaction: writes are individually atomic, registry additions precede annual saves, and failed annual writes attempt a registry rollback. An external editor racing the final write cannot be completely excluded; don't edit the same files concurrently. The revision token detects changes since load and rechecks before backup/write.

Every successful artist save/delete creates a timestamped backup of both affected source files; news saves back up only the annual file in `.editor-backups/` (ignored by Git). Backups may contain draft data; keep them private. No automatic retention policy yet. To recover, stop both servers, preserve current files, copy `artists.json` and the applicable year JSON from the chosen backup to `content/` and `content/editions/` respectively, then restart. A registry backup may predate later artists; inspect it before restoring both files. Backups are not an off-machine disaster recovery plan.

## Verification

- `npm test` includes seven editor tests using disposable directories and a loopback HTTP server.
- `npm run test:all` runs existing integration/browser tests plus one new artist editor UI test per browser. Expected on the unmodified starter: 42 passed / 3 optional live Cloudinary tests skipped in Playwright. The editor test uses disposable files and an ephemeral port; never modifies your real content.
- Manual test: create `Local Editor Check` as a draft; use country `Finland`, genre `Progressive metal`, an SEO description and two paragraphs. Save. Confirm `content/artists.json` and `content/editions/2027.json` update and `http://localhost:8080/2027/bands/local-editor-check/` renders. Edit the name and Ctrl+S; URL remains unchanged. For a brief local lineup check mark published, save, then delete the disposable profile or restore draft. Deletion leaves its identity in the registry; if desired remove that unused test identity manually after confirming no year references it.
- Stop dev, `npm run build`. Check that `public/` contains no `tools/`, `editor/` or `.editor-backups/`, and draft pages are excluded. Public performance should be unaffected except real published content and the framework version string.

## Release verification in author environment

Node 22.16.0: all 33 native tests passed, including loopback HTTP checks. JavaScript syntax checked. Chromium exists but browser navigation to the local server was blocked by the container's administrator policy (`ERR_BLOCKED_BY_ADMINISTRATOR`); the new browser test is provided for local execution. Full Eleventy build and Playwright suite not executed here. This patch uses the original v1.3 release, not your local working tree. No source content or SCSS is overwritten.
