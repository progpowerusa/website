# Inline SVG default (v1.5.3 incremental patch)

Apply on top of the lineup promo photo patch. Normal public artwork now renders actual `<svg>` markup with its own paths, groups and definitions rather than referencing an external sprite. Existing template calls need no changes:

```njk
{% from "components/svg.njk" import artistLogo, svg, svgAsset %}
{{ artistLogo(artist, {className: "lineup__logo", decorative: true}) }}
{{ svg("branding/progpower-usa", {className: "header__logo", label: "ProgPower USA"}) }}
{{ svgAsset("editions/2027/logos/nevermore.svg", {label: "Nevermore"}) }}
```

The same behavior applies to the homepage mobile list and artist detail pages. Existing HTML artist names and hrefs, reduced Cloudinary promo photos, ordering, source SVG locations, BEM classes and CSS are unchanged. The already-linked homepage poster remains inline and interactive; if link assignment fails, the fallback is a static inline poster plus the HTML list, or just the list if the source cannot safely be rendered inline.

## Rules for future artwork

- Use the normal helpers above for SVG logos, icons and branding. Source vectors retain viewBox and presentation attributes; basic Illustrator class styles are converted to presentation attributes with the existing SVGO plugins. Each render has its own ID namespace, including local gradients, masks, clip paths, fragment hrefs and ARIA ID references. Root dimensions and classes remain configurable; paths and groups are accessible to page CSS. Original fill colors remain unchanged; no automatic conversion to `currentColor`.
- Reusable artwork must use the static supported subset. Remaining stylesheets, unsafe elements/handlers, unsupported or unresolved references are rejected rather than silently emitted as external SVGs. An artist with unsupported art retains its HTML name (and link on lineup); the console identifies the asset. Generic helpers fail unless an explicit text fallback is supplied. Trusted complex artwork (e.g. interactive maps) uses the existing `svgInline()` helper; it preserves authored styles/IDs/links and requires manually scoped CSS and unique IDs if repeated. For reusable graphics use the default helpers instead. The linked poster has its own existing year prefix.
- Source files and legacy generated sprites are retained. The explicit `mode: 'sprite'` and `svgImage()` image mode are available for existing development diagnostics, not normal public artwork. Favicon/resource URLs, CSS backgrounds, generic image error fallback and assets that specifically require URLs are not converted by this patch. Existing raster photos are unaffected. Use inline markup for newly authored visible public SVGs rather than directly writing `<img src="...svg">` or external `<use>` tags. Embedded raster images in static SVG may still refer to allowed HTTP(S) or raster data URLs.
- Inline markup increases HTML size, particularly on the lineup and the homepage (which contains both poster and list for responsiveness). It no longer shares independently cached sprite bytes across pages. The browser can still cache HTML according to deployment rules. There is no added runtime JavaScript or dependency. Measure actual transferred/compressed HTML before making further optimization changes.

## Verification

Restart `npm run dev` after updating the helper modules. Inspect the lineup's `.lineup__logo` elements in DevTools: each should contain vector artwork, not an external sprite `<use href="/assets/build/...">`. A source SVG may legitimately contain a local `<use href="#...">`. Check a profile and homepage too.

`node --test test/unit/svg-model.test.js test/unit/lineup-links.test.js`: passed 13/13 in the authoring environment. SVGO-dependent tests (`node --test test/unit/svg-assets.test.js`), the updated published-content integration test, browser verification and full `npm run build` require local dependencies; npm registry DNS failed in the authoring environment. Actual individual artist logo files and local frontend customizations are not available here; this patch was reconstructed from the accumulated supplied patches. If you have changed `lineup.njk` locally, merge the small poster fallback section instead of overwriting your edits.
