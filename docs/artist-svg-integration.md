# v1.5.3 — Artist detail SVG integration

Apply over the v1.5.2 framework, including the supplemental editor, navigation and photo autofill patches. This overlay does not replace any of those features or change content, Cloudinary configuration, SCSS, or the lineup template.

`src/generated/artist.njk` is the actual annual artist page template. It now imports `artistLogo` from `components/svg.njk` and uses:

```njk
{% if entry.logo %}{{ artistLogo(entry, { className: "band__logo", decorative: true }) }}{% endif %}
```

The macro renders an inline SVG element referencing the same fingerprinted annual sprite used by the lineup. The vector paths themselves live in the external cacheable sprite. The existing visible H1 provides the artist name; the logo is decorative to avoid duplicate announcements. No logo means no duplicate text; unsupported sprite artwork uses the existing standalone image fallback. The legacy sample band layout is unchanged.

The Cloudinary photo shortcode, biography, links, appearances, page metadata and URLs are unchanged. No automatic sprite preload is introduced. A direct visit to a band page will fetch the annual sprite if it is not cached (rather than just the individual logo); normal navigation can reuse the cached sprite. CSS can style `.band__logo`; rules targeting `img` specifically will need to account for `svg` as well.

## Install and verify

1. Stop the development server. Extract the overlay into the repository root. Merge changes if you have customized any of the four files in this archive.
2. Run `npm install --package-lock-only --ignore-scripts` to synchronize the lockfile with the version bump (or `npm install` if dependencies are not already installed).
3. Run `npm run build` and `npm run dev`. Visit an artist detail page and check that the logo and Cloudinary photo render. The footer should report 1.5.3.
4. Optional: run `npm run test:integration` for the updated disposable production-build regression test. It adds temporary SVG and image references, then checks the lineup and detail page share a sprite/symbol, the heading remains visible, and the Cloudinary photo markup remains intact. No Cloudinary network call is needed by this test.

58 dependency-free unit tests passed during patch creation. Full dependency-driven build/integration/browser tests have not been executed in the patch environment.
