// A Spotify-hosted playlist player: no API credentials or parent-page JS.
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
}

export function spotifyPlaylistId(value) {
  const error = 'spotifyPlaylist requires an HTTPS open.spotify.com playlist or embed URL, a Spotify playlist URI, or a 22-character playlist ID.';
  if (typeof value !== 'string') throw new Error(error);
  const input = value.trim();
  const idPattern = /^[A-Za-z0-9]{22}$/;
  if (idPattern.test(input)) return input;
  if (input.startsWith('spotify:playlist:') && idPattern.test(input.slice(17))) return input.slice(17);
  let url;
  try { url = new URL(input); } catch { throw new Error(error); }
  if (url.protocol !== 'https:' || url.hostname !== 'open.spotify.com' || url.username || url.password || url.port) throw new Error(error);
  const match = url.pathname.match(/^\/(?:intl-[a-zA-Z]{2}(?:-[a-zA-Z]{2})?\/)?(?:embed\/)?playlist\/([A-Za-z0-9]{22})\/?$/);
  if (!match) throw new Error(error);
  return match[1];
}

export function spotifyPlaylistHtml(value, title, options = {}) {
  const id = spotifyPlaylistId(value);
  if (typeof title !== 'string' || !title.trim()) throw new Error('spotifyPlaylist requires a descriptive playlist title.');
  if (!options || typeof options !== 'object' || Array.isArray(options)) throw new Error('spotifyPlaylist options must be an object.');
  const {height = 352, className = '', eager = false, showLink = true} = options;
  if (!Number.isInteger(height) || height < 152 || height > 2000) throw new Error('spotifyPlaylist height must be an integer between 152 and 2000 pixels.');
  if (typeof className !== 'string' || typeof eager !== 'boolean' || typeof showLink !== 'boolean') throw new Error('Invalid spotifyPlaylist options.');
  const classes = ['spotify-playlist',className.trim()].filter(Boolean).join(' ');
  const label = escapeHtml(title.trim());
  const link = showLink ? `\n  <p class="spotify-playlist__actions"><a class="spotify-playlist__link" href="https://open.spotify.com/playlist/${id}">Open ${label} on Spotify</a></p>` : '';
  return `<div class="${escapeHtml(classes)}">\n  <iframe class="spotify-playlist__iframe" src="https://open.spotify.com/embed/playlist/${id}" title="Spotify playlist: ${label}" width="600" height="${height}" style="display:block;width:100%;max-width:100%;border:0" loading="${eager?'eager':'lazy'}" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>${link}\n</div>`;
}
