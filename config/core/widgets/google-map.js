// Google Maps share embed or address-based embed URL. No API key or runtime library needed.
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
}

export function googleMapEmbedUrl(value) {
  const error = 'googleMap requires the HTTPS src URL from Google Maps > Share > Embed a map (www.google.com/maps/embed?pb=…) or an address embed (www.google.com/maps?q=…&output=embed).';
  if (typeof value !== 'string' || !value.trim()) throw new Error(error);
  let url;
  try { url = new URL(value.trim()); } catch { throw new Error(error); }
  if (url.protocol !== 'https:' || !['www.google.com','google.com','maps.google.com'].includes(url.hostname) ||
      url.username || url.password || url.port) throw new Error(error);
  const pb = url.searchParams.get('pb')?.trim();
  const q = url.searchParams.get('q')?.trim();
  const shareEmbed = url.pathname === '/maps/embed' && pb && pb !== '...';
  const addressEmbed = ['/maps', '/maps/'].includes(url.pathname) && q && q !== '...' &&
      url.searchParams.getAll('q').length === 1 &&
      url.searchParams.getAll('output').length === 1 && url.searchParams.get('output') === 'embed';
  if (!shareEmbed && !addressEmbed) throw new Error(error);
  return url.href;
}

export function googleMapHtml(embedUrl, title, options = {}) {
  const src = googleMapEmbedUrl(embedUrl);
  if (typeof title !== 'string' || !title.trim()) throw new Error('googleMap requires a descriptive iframe title.');
  if (!options || typeof options !== 'object' || Array.isArray(options)) throw new Error('googleMap options must be an object.');
  const {height = 360, query = '', className = '', eager = false} = options;
  if (!Number.isInteger(height) || height < 200 || height > 4000) throw new Error('googleMap height must be an integer between 200 and 4000 pixels.');
  if (typeof query !== 'string' || typeof className !== 'string' || typeof eager !== 'boolean') throw new Error('Invalid googleMap options.');
  const classes = ['google-map', className.trim()].filter(Boolean).join(' ');
  let link = '';
  if (query.trim()) {
    const maps = new URL('https://www.google.com/maps/search/');
    maps.searchParams.set('api','1');
    maps.searchParams.set('query',query.trim());
    link = `\n  <p class="google-map__actions"><a class="google-map__link" href="${escapeHtml(maps.href)}">Open ${escapeHtml(title.trim())} in Google Maps</a></p>`;
  }
  // Keep the small structural sizing self-contained; the wrapper and iframe
  // classes are available for styling in the site's existing Sass theme.
  return `<div class="${escapeHtml(classes)}">\n  <iframe class="google-map__iframe" src="${escapeHtml(src)}" title="${escapeHtml(title.trim())}" width="600" height="${height}" style="display:block;width:100%;max-width:100%;border:0" loading="${eager?'eager':'lazy'}" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>${link}\n</div>`;
}
