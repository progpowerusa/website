import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spotifyPlaylistHtml, spotifyPlaylistId } from '../../config/core/widgets/spotify-playlist.js';
import shortcodes from '../../config/core/shortcodes.js';
const id = '2mzpIgz085Xe69JQbcOLoz';
const share = `https://open.spotify.com/playlist/${id}?si=191acb3aee06433c`;
test('normalizes supported playlist inputs and strips tracking', () => {
  for (const input of [share,id,`spotify:playlist:${id}`,`https://open.spotify.com/embed/playlist/${id}?utm_source=generator`,`https://open.spotify.com/intl-de/playlist/${id}`]) assert.equal(spotifyPlaylistId(input),id);
});
test('rejects other resources and unsafe URLs', () => {
  for (const input of [null,'','x','javascript:alert(1)',`https://evil.test/playlist/${id}`,`https://open.spotify.com.evil.test/playlist/${id}`,`http://open.spotify.com/playlist/${id}`,`https://user@open.spotify.com/playlist/${id}`,`https://open.spotify.com:444/playlist/${id}`,`https://open.spotify.com/track/${id}`,`https://open.spotify.com/playlist/${id}/other`,`<iframe src="${share}"></iframe>`]) assert.throws(()=>spotifyPlaylistId(input),/spotifyPlaylist requires/);
});
test('default player matches Spotify iframe permissions and sizing', () => {
  const html = spotifyPlaylistHtml(share,'The Hits');
  assert.ok(html.includes(`src="https://open.spotify.com/embed/playlist/${id}"`));
  assert.match(html,/title="Spotify playlist: The Hits"/);
  assert.match(html,/height="352"/);
  assert.match(html,/width:100%/);
  assert.match(html,/loading="lazy"/);
  assert.match(html,/allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" allowfullscreen/);
  assert.ok(html.includes(`href="https://open.spotify.com/playlist/${id}"`));
  assert.doesNotMatch(html,/<script|si=|utm_source/);
});
test('custom options and escaping', () => {
  const html = spotifyPlaylistHtml(id,'A & "B" <script>',{height:450,eager:true,showLink:false,className:'x" onclick="bad'});
  assert.match(html,/height="450"/);
  assert.match(html,/loading="eager"/);
  assert.match(html,/title="Spotify playlist: A &amp; &quot;B&quot; &lt;script&gt;"/);
  assert.doesNotMatch(html,/<script| onclick="|spotify-playlist__link/);
  for (const opts of [null,[],{height:'352'},{height:151},{height:2001},{height:350.5},{showLink:'false'},{eager:1},{className:3}]) assert.throws(()=>spotifyPlaylistHtml(id,'Title',opts));
  assert.throws(()=>spotifyPlaylistHtml(id,' '),/title/);
});
test('sandbox uses the supplied playlist and retains map and dev-only flags', () => {
  const codes = new Map();
  shortcodes({addShortcode:(k,v)=>codes.set(k,v),addFilter:()=>{}},()=>'/fallback.svg');
  const page = readFileSync(new URL('../../src/dev/components/index.njk',import.meta.url),'utf8');
  const call = page.match(/\{% spotifyPlaylist "([^"]+)", "([^"]+)" %\}/);
  assert.ok(call);
  assert.equal(call[1],share);
  assert.match(codes.get('spotifyPlaylist')(call[1],call[2]),/title="Spotify playlist: The Hits"/);
  assert.equal(typeof codes.get('googleMap'),'function');
  assert.equal(typeof codes.get('cloudinaryImage'),'function');
  assert.match(page,/\{% googleMap /);
  assert.match(page,/^componentSandbox: true$/m);
  assert.match(page,/^devOnly: true$/m);
  assert.match(page,/^noindex: true$/m);
});
