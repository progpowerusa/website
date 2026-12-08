// Native loading remains responsible for every responsive image request.
export function prepareImageFade(image) {
  if (image.hasAttribute('data-image-fade') && !image.complete) {
    image.classList.add('is-image-pending');
  }
}
export function finishImageFade(image, { decoded = true } = {}) {
  if (!image.classList.contains('is-image-pending')) return;
  // Add the transition only when revealing, so initial hiding never animates.
  if (decoded) image.classList.add('is-image-ready');
  image.classList.remove('is-image-pending');
}
export async function revealLoadedImage(image) {
  if (!image.classList.contains('is-image-pending')) return;
  const source = image.currentSrc;
  try { if (typeof image.decode === 'function') await image.decode(); }
  catch { /* A decode rejection must not leave a photo permanently hidden. */ }
  // If responsive selection or fallback changed the source, let its own load
  // or error event finish the transition. Never hide a previously shown photo.
  if (image.currentSrc === source || (image.complete && image.naturalWidth > 0)) {
    finishImageFade(image);
  }
}
