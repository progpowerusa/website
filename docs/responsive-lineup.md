# Static responsive lineup — v1.5.3 supplemental patch

Stage 1 only. No JavaScript, animation, effects, or changes to existing artwork.

Put the static poster in `src/assets/editions/2027/lineup.svg`. Other years can use the same convention; without a poster the regular artist list remains visible. The asset pipeline generates the fingerprinted URL as usual.

At 768px and wider, a native picture shows the static full poster; the same artist list becomes a compact text-link grid below it. The poster is not interactive. On narrower screens the picture uses a tiny embedded transparent GIF fallback (no poster network request) and is hidden by CSS; individual artist SVGs display in a single column using the existing artistLogo macro. The breakpoint occurs in both the template and SCSS; keep them synchronized if changing it. CSS hiding the individual SVGs on desktop does not guarantee that the browser will skip the artist sprite request there.

The poster discovery data also attempts to read its intrinsic dimensions using the existing SVG parser, to reserve space on desktop. If dimensions cannot be read, the static image uses its natural sizing.

Four source files are in this patch. If you have customized `src/assets/scss/main.scss`, keep your changes and add only `@layer festival { @include meta.load-css("components/lineup"); }` (or add the include inside your existing festival layer). If you have changed the lineup template locally, merge the poster wrapper and class changes instead of overwriting your work. No dependencies or version change.

Verification: run `npm run dev`, open `/2027/lineup/` at widths above and below 768px. Check the full poster, mobile single-column logos, and artist links. A year without a poster should still show its list. Run `npm run build` before committing. No live browser/build verification was possible in the authoring environment.
