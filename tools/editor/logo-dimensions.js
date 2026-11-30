// Read only the SVG root attributes; never insert uploaded SVG markup into the editor DOM.
export function svgDimensions(root) {
  if (!root || root.localName !== 'svg' || root.namespaceURI !== 'http://www.w3.org/2000/svg') throw new Error('Not a valid SVG document.');
  const length = name => {
    const raw = (root.getAttribute(name) || '').trim();
    if (!/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?(?:px)?$/i.test(raw)) return NaN;
    return Number(raw.replace(/px$/i, ''));
  };
  const valid = n => Number.isFinite(n) && n > 0;
  let width = length('width'), height = length('height');
  if (!valid(width) || !valid(height)) {
    const parts = (root.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
    if (parts.length !== 4 || !parts.every(Number.isFinite) || !valid(parts[2]) || !valid(parts[3])) throw new Error('No usable SVG width/height or viewBox. Enter dimensions manually.');
    if (valid(width)) height = width * parts[3] / parts[2];
    else if (valid(height)) width = height * parts[2] / parts[3];
    else [width,height] = parts.slice(2);
  }
  const scale = Math.max(1, 1 / Math.min(width,height));
  width = Math.round(width * scale); height = Math.round(height * scale);
  if (![width,height].every(n => Number.isSafeInteger(n) && n > 0)) throw new Error('SVG dimensions are out of range. Enter dimensions manually.');
  return {width,height};
}

// Use the permanent URL slug, not the artist display name or ID.
export function matchingLogoPath(year,slug) {
  if (!Number.isInteger(year) || year < 1000 || year > 9999 || typeof slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return '';
  return `editions/${year}/logos/${slug}.svg`;
}
