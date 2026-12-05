# Clean development preview

The original `npm run dev` launched the content lab by default. The demo artists
(e.g. Demo Horizon and Demo Aurora) originate in `test/fixtures/festival/` and
are merged into the edition data only when the lab is enabled. The production
build already excludes them.

After this patch, stop the old Eleventy dev process with Ctrl+C, then run:

```powershell
npm run dev
```

The predev clean removes the previous generated output, including any old fixture
pages. The server continues to watch real content and assets. Ordinary dev uses
`FRAMEWORK_MODE=preview`; the existing publishing, fixture and noindex guards
remain in effect. Draft profiles/news, `/dev/` test pages, and the fictional
2028 edition are intentionally not generated in this mode. The separate local
editor (`npm run editor`, port 8090) is unaffected.

To restore the former test-lab behavior, stop dev and run:

```powershell
npm run dev -- --lab
```

This restores fixture content, draft previews and `/dev/`. Playwright explicitly
uses this opt-in mode, so its existing fixture-dependent tests still start the
correct server. The rollover build mode and production runner are unchanged.
Do not deploy the dev output directly.

No content JSON, fixtures, SVG assets, templates, or styling are replaced by
this patch. If a demo artist was manually copied into real content with a
published status, that is a separate record and must be unpublished in the
editor; the patch does not delete or filter real records by their name or slug.

## Verification

```powershell
node --test test/unit/dev-preview.test.js test/unit/content.test.js test/unit/editions.test.js
```

The runner tests use a harmless stub CLI; the content tests exercise the actual
fixture loader and publishing rules. Browser and full Eleventy build verification
require the installed project dependencies. The new test file can be run with
the command above without replacing the project's package.json.
