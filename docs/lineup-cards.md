# 2027 lineup cards — V4 CSS frame

Install after the v1.5.3 lineup cards patch. Only `/2027/lineup/` uses the cards. The homepage, artist links, Cloudinary images, crop, footer, grid and inline artist logos are unchanged.

- `src/assets/editions/2027/artist-frame.svg`: original V4 white SVG, geometry reference only; not rendered by cards.
- `src/_includes/components/photo-frame-masks.svg`: original V4 white mask definitions, included once per page before the artist loop. Do not pass through the SVG namespacing helper: CSS depends on the fixed `pp4-*` IDs. If another card collection is added to the same page, move the mask include to a shared parent so there is still only one set of definitions.
- `src/_includes/components/photo-frame-overlay.njk`: the supplied 15-layer decorative overlay, with the existing BEM class added. No pointer events; the whole card stays a native anchor.
- `src/assets/scss/components/_photo-frame.scss`: supplied V4 stylesheet, imported by `_lineup.scss` through the existing Sass pipeline. All paint (including the bracket fade) is CSS. Edit `--pp-frame-*` properties here, or override them on `.lineup__card.pp-photo-frame` in a later cascade layer. Example: `--pp-frame-glow-opacity: 0;` hides glow visually; `display: none` on the four halo layers skips painting them. No additional stylesheet request or JS.

Aspect ratio 960:1045, inset 4.3062% 7.1875% 2.5837% 7.5%, provisional 70:30 photo/footer remain unchanged. The masks have fixed fragment references shared once per page. They require browsers supporting CSS SVG fragment masks and the supplied gradient syntax. Verify mask appearance in target browsers (especially Safari), including the lower bracket composite. The 15 layers per card still have painting costs; no performance measurements are claimed.

Tests: `node --test test/unit/lineup-frame.test.js`; `npx playwright test test/browser/lineup-cards.spec.js`. Restart `npm run dev` if new include/SCSS files are not detected. Full browser visual and Eleventy build verification remain local tasks.
