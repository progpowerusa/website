# v1.5.2 — lineup SVG integration

Requires v1.5.2 Shared SVG Library. Overlay only `src/_includes/festival/lineup.njk` and this note. No dependency or version changes.

The lineup imports `artistLogo` from `components/svg.njk` and uses it with `className: "lineup__logo"` and `decorative: true`. The visible artist name remains the accessible link text. Missing artwork does not duplicate the name. Unsupported sprite artwork retains the helper's standalone image fallback. Billing, artist URLs, country/genre display, fixture labels, legacy links and empty state are unchanged. Individual artist profile templates are untouched.

Source baseline: v1.3 starter/patch, whose lineup template was not replaced by the v1.5 editor or SVG releases. If your local lineup includes additional design edits, merge the import and logo replacement rather than overwriting the entire template.

Verify locally: `npm run dev`, open `/2027/lineup/`, check visible artwork and link names, inspect `<svg><use href=".../sprites/artists.[hash].svg#s-...">`, and confirm a single annual sprite request for supported symbols. Run `npm run build` before pushing. Full Eleventy render was not executed in the patch authoring environment.
