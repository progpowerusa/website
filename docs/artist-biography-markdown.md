# Artist biography Markdown — v1.5.3 incremental patch

Apply after the v1.5.3 Markdown Toolbar patch (News). Stop the local editor and dev processes, extract into the repository root, restart `npm run editor` and `npm run dev`, then refresh the Artists editor. No JSON files or dependencies are included.

The existing biography textarea now has the shared formatting toolbar, debounced live preview and manual render button. Legacy plain-text biographies remain plain by default. Applying a toolbar command opts into Markdown; the format selector also permits manual Markdown entry. New profiles default to Markdown. Selecting plain text explicitly treats the current textarea content as plain text; Markdown symbols are not stripped automatically. The preview uses the editor stylesheet, not the public CSS. Historical profiles are still read-only.

On save, Markdown biographies use `biographyMarkdown` in the annual artist record in place of the legacy `biography` paragraph array. Existing plain records remain compatible and unchanged when the biography text has not been edited. The usual backup and revision checks apply. SEO descriptions and permanent artist IDs are unchanged. The public artist template retains the existing `.band__description` wrapper and renders Markdown with the same safe filter used by news (HTML and inline images disabled; heading levels shifted below the artist H1).

Existing `npm test` includes the new store tests; `npm run test:browser -- test/browser/artist-biography.spec.js` runs the browser regression using disposable data. The authoring environment ran the editor, content, toolbar, news and alumni unit suites but did not run a browser or full Eleventy build. 
