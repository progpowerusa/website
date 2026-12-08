import { observeFrameMotion } from "./frame-motion.js";
import { prepareImageFade, finishImageFade, revealLoadedImage } from "./image-fade.js";

// Progressive enhancement: only request a local fallback after an image fails.
function recoverImage(image) {
  if (!(image instanceof HTMLImageElement)) return false;
  const fallback = image.dataset.imageFallback;
  if (!fallback) return false;
  delete image.dataset.imageFallback; // prevent retry loops if fallback itself fails
  image.removeAttribute('srcset');
  image.removeAttribute('sizes');
  image.src = fallback;
  return true;
}
document.addEventListener('error', event => {
  const image = event.target;
  if (image instanceof HTMLImageElement && !recoverImage(image)) {
    // Even a terminal failure must reveal the image alt text.
    finishImageFade(image, { decoded: false });
  }
}, true);
document.addEventListener('load', event => {
  if (event.target instanceof HTMLImageElement) void revealLoadedImage(event.target);
}, true);
// A cached failure may have occurred before this deferred module executed.
for (const image of document.querySelectorAll('img[data-image-fallback]')) {
  if (image.complete && !image.naturalWidth) recoverImage(image);
}

for (const image of document.querySelectorAll('img[data-image-fade]')) {
  prepareImageFade(image);
}

observeFrameMotion();
