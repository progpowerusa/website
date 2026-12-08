# Stored photo placeholder colours (v1.5.3)

This replaces the previous network-loaded 1×1 (or enlarged solid-colour) Cloudinary background with a stored hexadecimal colour. The shared shortcode emits `--image-placeholder:#rrggbb` on the existing fade wrapper. No placeholder image URL is emitted, even if a legacy template still passes `pixelPlaceholder` or `sourceWidth`/`sourceHeight`. The responsive photo, native lazy loading and existing 350ms fade-in are unchanged.

## Populate the current edition

1. Install the patch and restart `npm run editor` and `npm run dev`.
2. Open Artists in the local editor. Missing colours for the active edition are detected and saved automatically before editing is enabled. Reload retries missing colours; historical editions and existing colours are untouched. There is no separate backfill button. The editor requests a lossless 1×1 PNG for each missing colour, decodes it locally, then saves successful colours together using the normal revision check and backup mechanism. Individual failures are shown in the sidebar; they do not prevent editing.
3. Commit the updated annual JSON with the other content files. No colour extraction occurs during a production build or in a visitor's browser.

The artist photo form also has a **Placeholder colour (optional hex)** field and **Detect dimensions & colour** button. Assigning a new public ID/version clears the previous colour; the metadata workflow retrieves a fresh sample. Opening or previewing a photo with missing metadata also attempts detection. Save the artist to persist newly assigned or manually edited metadata. Enter a six-digit hex colour manually if preferred. The bulk operation skips any saved colour. Re-detecting explicitly can replace it; clearing the field and saving attempts detection again.

```json
"image": {
  "id": "2027/bands/nevermore/promo",
  "alt": "Nevermore promotional photograph",
  "width": 2000,
  "height": 1333,
  "fit": "preserve",
  "placeholder": "#343b52"
}
```

The hex above is an example, not an extracted colour. The source sample uses `w_1,h_1,e_blur:1400/f_png`; forcing a lossless PNG enables a small dependency-free Node decoder to read the sample. A single downsampled pixel is a representative blended colour, not necessarily the most frequent RGB value. Missing, invalid or unavailable samples fall back to `#171923` (a provisional dark neutral). A failed colour request never prevents saving a valid photo.

The dedicated lineup card and non-card lineup templates pass `placeholder: artist.image.placeholder` into `cloudinaryImage`. If your local template has already been styled, retain your markup and copy just this option; remove the now-unused `sourceWidth`/`sourceHeight` options if present. Other lazy photo shortcodes default to the dark fallback unless they pass a stored colour. The News editor is unchanged. The legacy `cloudinaryPixelUrl()` helper remains exported for compatibility, but the public image renderer no longer uses it.

Tests: `node --test test/unit/helpers.test.js test/unit/editor.test.js`. Live Cloudinary sample generation and browser rendering need local verification.
