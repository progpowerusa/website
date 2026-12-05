// Progressive enhancement: animate only on-screen lineup cards.
// The CSS owns timing, palette and interpolation; no per-frame JS is needed.
export function observeFrameMotion(root = document, {
  Observer = globalThis.IntersectionObserver,
  supportsTypedProperties = typeof globalThis.CSS?.registerProperty === 'function',
} = {}) {
  if (!supportsTypedProperties || typeof Observer !== 'function') return null;
  const cards = root.querySelectorAll('.lineup--cards .pp-photo-frame');
  if (!cards.length) return null;
  const observer = new Observer(entries => {
    for (const { target, isIntersecting, intersectionRatio } of entries) {
      const visible = isIntersecting && intersectionRatio > 0;
      // Activate on first exposure, then pause/resume without resetting phase.
      if (visible) target.classList.add('pp-photo-frame--animated');
      target.classList.toggle('pp-photo-frame--visible', visible);
    }
  });
  for (const card of cards) observer.observe(card);
  return observer;
}
