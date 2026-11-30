# Image delivery

The existing Cloudinary integration is preserved and extends the shortcode with configurable presets (`config/core/image-presets.js`). Default `artist`/`hero` are eager; `thumbnail` and `news` are lazy. Use eager only for the primary visible image; choose `eager: false` for below-fold artist images. Dimensions/crops and `sizes` are provisional and must be matched to the final Figma layout and actual image aspect ratio. Keep width candidates standardized to reduce unique transformations.

```njk
{% cloudinaryImage "2027/bands/example/promo", "Example band promotional photograph", { preset: "artist" } %}
{% cloudinaryImage "2027/bands/example/promo", "Example band", { preset: "artist", width: 1200, height: 800, fit: "preserve", quality: "auto:eco", version: "v1234567890", eager: false } %}
```

`fit: "crop"` (default) uses `c_fill,g_auto,w_...,h_...`. `fit: "preserve"` uses `c_limit,w_...`, requires width/height to represent the **actual source aspect ratio** and maximum source width; don't declare width candidates larger than the original. `quality` accepts `auto`, `auto:best`, `auto:good`, `auto:eco`, `auto:low`, or an integer 1–100. `version` is optional (Cloudinary version string e.g. `v1234567890`); preserve historical media by using distinct year-specific public IDs and never overwrite old source assets. A version URL alone is not a permanent backup.

Native `srcset`/`sizes` chooses the resource using rendered layout and DPR; the `src` fallback is a modest candidate for legacy browsers. The placeholder is an inline CSS custom property (default neutral gray; choose a hex color per image or `placeholder: false`); it costs no separate image download. This is a solid-color placeholder, not a blurred LQIP. The default fallback is a small hashed local SVG loaded only if the browser fails to load the image. `fallback: false` disables fallback, or pass a valid local `/assets/...` URL. JavaScript removes `srcset` and `sizes`, then switches `src` once; it preserves alt text and the declared aspect ratio. If JS is unavailable, normal browser broken-image/alt behavior remains. Do not hide meaningful photos without alternative text. Set `decorative: true` for decorative images. The shortcode needs only the public cloud name, never an API secret.

Test locally in CMD (not PowerShell syntax):

```cmd
set CLOUDINARY_CLOUD_NAME=your-cloud-name
set CLOUDINARY_TEST_PUBLIC_ID=2027/test/photo
npm run dev
```

Visit `/dev/images/`. Chrome DevTools Network → Img, disable cache and reload at different viewports. The optional live fixture is included only when both variables are set. Use an uploaded photo at the given ID; the local fixture does not require Cloudinary. Test fallback deliberately, native lazy loading after scroll, image candidate choice and actual transfer. `npm run test:browser` uses local fixtures and mock Cloudinary responses even without credentials; optional live fixture smoke test runs only when both environment variables are present. To unset in CMD: `set CLOUDINARY_CLOUD_NAME=` and `set CLOUDINARY_TEST_PUBLIC_ID=`. On Netlify configure only the actual cloud name when real content needs it; do not enable test variables or commit secrets.
