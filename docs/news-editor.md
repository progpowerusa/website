# v1.5.1 — Local news editor

## Upgrade from the working v1.5.0

Stop both servers. Extract this incremental ZIP into the existing repository root. No files need deleting. Keep `.git`, your actual `content/`, `src/assets/scss/`, `package-lock.json`, and Cloudinary settings. Review the patch manifest; if you customized an affected file, merge instead of overwriting it.

Run `npm install` to install the pinned build-only Markdown parser (`markdown-it` 14.3.3, maintained v14 release). Then `npm test` (42 expected). Run `npm run dev` and, in a second terminal, `npm run editor`. Browse to http://127.0.0.1:8090/ and click News, or open http://127.0.0.1:8090/news/. The same local server handles both editors; do not expose it to a network.

## News workflow

1. Select the active festival edition. Real past editions are read-only; fictional fixtures aren't loaded by the editor.
2. Add article. Enter headline, suggested/edited permanent slug, publication date, SEO description, and body. New articles default to Markdown and draft.
3. Render preview to inspect body formatting before saving. The preview is not the full public page; click Preview saved page after saving for the site's layout.
4. Optionally reference an existing Cloudinary featured image with an edition-scoped public ID, dimensions, alt text, fit and optional version. No upload or automatic dimension detection is included. Preview requires Cloudinary configuration and uses bandwidth.
5. Save or Ctrl+S. The annual JSON changes, Eleventy should rebuild. The slug remains locked. Date of last modification is recorded on edits when it is on or after the publication date (UTC dates).
6. Draft pages can be viewed locally, but not in normal news lists or production. Published records are eligible for the next deployment; the date is metadata, not a publishing scheduler. Pin moves listed announcements ahead of other articles on news and homepage lists. Unlisted/noindex are independent, not access restrictions. Keep embargoed content off public GitHub/preview deployments. Change disposable test content to draft or remove it before deployment.
7. Delete requires confirmation and creates a backup. Run a clean build after removing a published page; redirect old public URLs manually if appropriate.

Markdown accepts headings, lists, blockquotes, emphasis, links, tables, and fenced code. Headings are shifted one level to preserve the article title as the only H1. Raw HTML and inline image rendering are disabled; use the featured-image field. Links may be HTTPS, root-relative paths, or fragments. Build validation may reject local broken links. Old articles with `body: ["Paragraph..."]` still render escaped text; edit as plain text or explicitly switch formats. New Markdown articles store `markdown` rather than `body`. Pin defaults to false. Markdown is generated at build time using the same parser as the local body preview; no Markdown parser is shipped to public visitors.

## Artist editor changes

Official links now use label/URL rows; clicking Add link opens a row. Paste a URL and the label suggests Spotify, Facebook, Bandcamp, YouTube, Instagram and other common platforms, or Official website. Labels remain editable. Existing JSON links load unchanged. Both editors have sticky save actions and shared navigation. No billing order changes, media uploads or schedule editing in this release.

## Data safety

The existing localhost host/origin/token checks and revision conflict safeguards apply to news. Saves validate the annual data before an atomic write. News backups store only the annual file in `.editor-backups/<timestamp>-<uuid>/<year>.json`; artist backups also include the registry. Stop both servers before restoring files. No remote access, automatic deployment, authentication provider, database or Netlify Blobs included. No changes to your actual data or SCSS are shipped in the patch.

## Local verification

- `npm test`: 42 expected; 40 dependency-free tests passed in author environment; 2 Markdown tests require the pinned dependency.
- `npm run build`: check validation and performance report; no editor files should appear in public output.
- Create `Local News Check` as draft with Markdown `# Heading` and `**Important** news.` and verify body preview. Save, open `/2027/news/local-news-check/`, verify formatted body and no listing. Mark published temporarily to verify annual and home listings, then revert or delete. Test Ctrl+S and stable slug after headline edits.
- `npm run test:all`: expected 45 passed and 3 skipped in Playwright if live Cloudinary variables remain unset. Tests create temporary content and don't edit your real files. Integration tests exercise published Markdown and sitemap, plus production editor exclusion.
- Run `npm run build` again after tests. No new runtime JS or CSS shipped to public pages, only HTML for actual news content.

Author environment: npm registry DNS blocked (`EAI_AGAIN`), so Markdown rendering tests, full Eleventy compilation and browser tests were not executed. Node 22.16.0 dependency-free suite and JS syntax checks passed. This release is based on the original v1.3 + v1.5.0 archives, not your modified local files. Review any conflicts in the patch manifest.
