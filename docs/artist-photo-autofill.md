# Artist photo autofill — v1.5.2 supplemental patch

Stop the local editor, extract the patch into the repository root, restart `npm run editor`, and refresh the browser tab. No package installation is required. Merge any independent local changes to affected files. The patch does not replace `src/_data/cloudinary.js`, content JSON, public templates, or SCSS.

## Workflow

- Configure your Cloudinary cloud name using the existing `src/_data/cloudinary.js` or `CLOUDINARY_CLOUD_NAME` environment variable.
- Upload the primary public image with Public ID `{year}/bands/{permanent-artist-slug}/promo` (no filename extension).
- Create or open an active-edition artist without an assigned photo. The editor suggests the expected ID, looks it up after a short debounce, and assigns it only if Cloudinary returns valid original dimensions. The preview uses a width-limited image. Existing assigned images and custom alt text are preserved.
- Default alt text is `{artist name} promotional photograph`. Review and edit it to describe the image when appropriate.
- Override the Public ID within the same year if necessary. Changing it clears the previous dimensions and version; leaving the field triggers metadata detection. You can still enter dimensions manually and choose fit and version.
- Detect dimensions explicitly refreshes the dimension fields. Preview photo retains manual dimensions and fit for the preview. Find matching photo retries the default path when the ID is empty. Clearing the ID and saving removes the photo from the record; reopening a profile without a photo will again attempt discovery, so clear it again if it should remain without a photo.
- Missing automatic matches or a failed automatic lookup do not prevent saving the rest of a profile. Explicitly assigned IDs must have valid dimensions and alt text before saving. Metadata requests do not themselves write data. Save artist commits the photo reference with the other profile fields.

## Implementation

The local authenticated POST `/api/photo-info` uses the configured Cloudinary account and the public delivery `fl_getinfo` flag. It reads `input.width` and `input.height`, not transformed dimensions. The request is limited to the configured host, uses an eight-second timeout, rejects redirects and requires a year-scoped ID. No API keys or secrets, extra dependencies, or public runtime scripts are required. Metadata requests and previews may use Cloudinary credits. Optional asset versions remain manual; the editor does not infer a version from metadata.

Cloudinary documentation: https://cloudinary.com/documentation/ts_how_can_i_get_the_size_or_dimensions_of_an_image_by_its_public_id

## Verification

58 dependency-free tests passed, including mocked Cloudinary metadata success, missing assets, invalid metadata, URL scoping and local endpoint authorization. An additional Playwright workflow test is included but not run in the packaging environment. Live Cloudinary lookup could not be verified there (DNS unavailable). Test with Nevermore locally; confirm actual ID, alt text, original dimensions, preview and saved JSON. Existing editor features remain in the reconstructed patch baseline.
