# v1.5.2 supplemental patch — Artist sidebar billing order

## Install

Stop the local content editor, extract the patch at the repository root, and restart `npm run editor`. Refresh the editor tab after saving any existing changes. No dependency or version changes are required. The website development server may remain running. Merge if you have locally customized the affected editor files.

## Usage

1. Save/discard any pending artist edits, then click **Reorder artists** in the sidebar.
2. Drag each row by its grip (drop above/below another row), or use its up/down buttons. The list is scrollable during reorder mode. The full active-edition roster is shown (including draft and unlisted artists); search and status filters are reset and temporarily disabled.
3. Click **Save order** (or Ctrl+S / Cmd+S), or **Cancel** to discard the pending order. Save is enabled only when the relative order changes.

The server assigns consecutive `billingOrder` values from 1 through N. It writes the existing annual JSON once using the current backup, validation and revision-check mechanism. No changes are made to artist identities, publication status, associated performances, news, or past editions. The artist array's physical JSON order is unchanged; templates sort by billingOrder. Selected artist billing field updates after a successful save. No changes are deployed automatically.

The order controls are disabled in historical editions, while saving, or when fewer than two artists exist. Unsaved profile edits must be saved/discarded before entering reorder mode. A stale revision rejects a save rather than overwriting changes on disk; cancel and reload files before reordering again. Browser reload after restarting the local service is still required for a fresh authorization token.

## Verification

- 10/10 editor store/HTTP tests passed (3 new reorder tests).
- 52/52 dependency-free unit tests passed, including existing content/news/SVG-model tests.
- JavaScript syntax checks passed.
- Added a Playwright browser scenario for drag/drop, arrow controls, filtering, cancel, save and unsaved form protection. Browser test not executed here; run locally if desired. Full dependency-driven regression suite not run here.

Files: `tools/editor/editor.js`, `tools/editor/index.html`, `tools/editor/editor.css`, `tools/editor/store.js`, `test/unit/editor.test.js`, `test/browser/editor.spec.js`, this document. No content, public template, stylesheet or deployment files are included.
