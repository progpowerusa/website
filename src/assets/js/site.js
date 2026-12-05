import { observeFrameMotion } from "./frame-motion.js";

// Progressive enhancement: only request a local fallback after an image fails.
function recoverImage(image) {
  if (!(image instanceof HTMLImageElement)) return;
  const fallback = image.dataset.imageFallback;
  if (!fallback) return;
  delete image.dataset.imageFallback; // prevent retry loops if fallback itself fails
  image.removeAttribute('srcset');
  image.removeAttribute('sizes');
  image.src = fallback;
}
document.addEventListener('error', event => recoverImage(event.target), true);
// A cached failure may have occurred before this deferred module executed.
for (const image of document.querySelectorAll('img[data-image-fallback]')) {
  if (image.complete && !image.naturalWidth) recoverImage(image);
}

observeFrameMotion();
