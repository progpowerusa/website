export function editionYear(value) {
  if (!/^20\d{2}$/.test(String(value))) throw new Error(`Invalid edition year: ${value}`);
  return Number(value);
}
export function editionUrl(path, year) {
  const y = editionYear(year);
  if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//') || /[\\?#%\s]/.test(path) || path.split('/').some(s => s === '.' || s === '..') || /^\/20\d{2}(?:\/|$)/.test(path)) throw new Error(`Invalid edition-relative path: ${path}`);
  return `/${y}${path}`;
}
export function editionPermalink(stem, year) {
  const prefix = `/editions/${editionYear(year)}/`;
  if (!stem.startsWith(prefix)) throw new Error(`Edition path mismatch: ${stem}`);
  const relative = stem.slice(prefix.length).replace(/(?:^|\/)index$/, '').replace(/\/$/, '');
  return editionUrl(relative ? `/${relative}/` : '/', year);
}
