# V4 lineup frame gradient motion

Apply after the v1.5.3 V4 frame patch. The patch uses the unchanged original color stops and masks, rotating the direction of ten paint gradients through one full revolution in 48 seconds. Directional transparency for the separator and bracket fade stays static. At 0deg the original V4 appearance is retained.

`src/assets/js/frame-motion.js` uses IntersectionObserver to activate only lineup cards that enter the viewport and pause offscreen cards without resetting their phase. The existing site entry point imports this module; the asset pipeline bundles it as usual. The CSS animates a registered angle; no JavaScript frame loop or timers. Unsupported browsers and reduced-motion preferences remain static. Gradient repaint/masking cost can still be significant; measure on the target devices before finalizing.

To adjust timing, set `--pp-frame-animation-duration: 60s` on `.pp-photo-frame` in `_photo-frame.scss`. To disable entirely, set `animation: none` on `.lineup--cards .pp-photo-frame--animated` after the animation rule. No changes to photos, logos, markup, masks, layout, or the homepage. The patch replaces `_photo-frame.scss` and `site.js` based on the latest supplied patches, so merge any subsequent local changes rather than overwriting them.

Run `node --test test/unit/frame-motion.test.js test/unit/lineup-frame.test.js`. Check the lineup in a browser: colors rotate smoothly, scrolling offscreen pauses the card, reduced motion prevents animation, and photos and labels retain their colors. Full Sass/Eleventy/browser verification not performed in the authoring environment.
