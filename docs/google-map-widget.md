# Google Maps widget

Use Google Maps > Share > Embed a map > Copy HTML. Copy only the value of the iframe's `src` attribute. Paste the full URL in a Nunjucks template, not the illustrative ellipsis below. This uses the Google Maps consumer share embed, not the Maps Embed API `/maps/embed/v1/` endpoints, Google Maps short links or My Maps embeds. No API key is required for the share embed workflow.

```njk
{% googleMap "https://www.google.com/maps/embed?pb=...", "Center Stage Atlanta" %}
```

```njk
{% googleMap "https://www.google.com/maps/embed?pb=...", "Center Stage Atlanta", {
  height: 450,
  query: "Center Stage Atlanta",
  className: "venue-map"
} %}
```

- `title`: required accessible location label.
- `height`: pixels, default 360; integer 200–4000.
- `query`: optional location/address for a direct Google Maps link (use a complete address if there is ambiguity).
- `className`: optional extra wrapper class.
- `eager`: false by default (native iframe lazy loading); true if a map must load immediately.

The `.google-map`, `.google-map__iframe`, `.google-map__actions`, and `.google-map__link` hooks are available in your existing SCSS. Base sizing is self-contained in the iframe's inline style (responsive full width, block display, no border); height is an HTML attribute and may be overridden by CSS. Set the wrapper's width or max-width in your stylesheet as needed. No changes to the existing stylesheet or CSS bundle are required.

Native lazy loading is a browser hint, not a click-to-consent mechanism. Google receives a request when the iframe loads, potentially before it becomes visible. Use a separate click-to-load consent facade if needed later. No Google scripts are added to the parent page. The optional direct link works if the iframe is blocked. Use a container at least 200px wide where possible.

No current pages are changed. Use this component in Nunjucks templates (or Nunjucks-processed Markdown source). It is not executed inside JSON news or biography Markdown, which intentionally uses a separate safe renderer.

After extracting into the project root, restart `npm run dev`. Run the focused unit tests with `node --test test/unit/google-map.test.js`. The test URL is synthetic; test a real copied embed URL on your local dev server. The existing npm test script is not changed.
