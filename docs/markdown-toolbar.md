# Local news Markdown toolbar

Incremental v1.5.3 patch, based on the Alumni Manager and previous News editor patches. No new dependencies, no changes to public templates or production CSS.

## Usage

Open the News editor at http://127.0.0.1:8090/news/. Select text and click a formatting button (or use Ctrl/Cmd+B, I, K). Inserting formatting with no selection uses a selected placeholder. Bold, italic, strikethrough, headings, bullet and numbered lists, quotes, code, links and horizontal rules are supported. The native textarea is the source of truth; this is a Markdown source editor with visual preview, not a contenteditable rich-text editor. Headings are shifted down by one level by the existing renderer, preserving the public page H1. Existing plain-text body mode hides the toolbar; switching modes is explicit. The editor attempts to preserve native undo with insertText where supported; undo fallback behavior varies by browser.

The live preview uses the existing authenticated `/api/news-preview` route after a 250ms debounce. Turn off Live preview to use the Render preview button instead. Preview links are not navigable. Existing HTML/image restrictions and URL validation remain in place. Toolbar accepts HTTPS links, single-slash relative URLs and fragment anchors; URL spaces/parentheses must be percent encoded. Ctrl+S, revision checks, backups, permissions and unsaved-change handling are unchanged.

## Summary vs SEO

The old `description` property is still plain text for SEO and social metadata. The optional Formatted summary section stores Markdown separately as `summaryMarkdown` (up to 10,000 characters). Empty summary removes that optional property. Existing JSON requires no migration, and the patch contains no content files. `summaryMarkdown` is exposed on the existing news data model for future templates, but does not automatically appear on public pages yet. No public markup was changed: the news list currently only renders headline/date, and the article renders its body. Artist biography and SEO fields remain plain text.

## Install and verify

Extract into the root of the existing v1.5.3 repository. Restart `npm run editor` (the static asset route and store changed); refresh the editor browser. Restart `npm run dev` if it was running, because the shared content model changed. No npm install is required if existing dependencies are installed.

`node --test test/unit/markdown-toolbar.test.js test/unit/news-editor.test.js test/unit/editor.test.js test/unit/alumni-manager.test.js` runs the pure formatting and save/regression tests. `npx playwright test test/browser/news-editor.spec.js --project=chromium` exercises real selection, live preview, legacy mode and Ctrl+S (use your existing Playwright config and installed browsers). The new unit test is registered in `npm test`.

Authoring verification: 35 unit/HTTP tests passed in reconstructed source. No full build or browser verification here because project dependencies are not installed in this environment.
