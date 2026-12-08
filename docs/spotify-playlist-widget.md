# Spotify playlist widget

Use a playlist sharing link from Spotify, an embed URL, a playlist URI, or the 22-character playlist ID. No Spotify API account or credentials are needed. The shortcode emits Spotify's own responsive, lazy-loaded iframe and a direct playlist link.

```njk
{% spotifyPlaylist "https://open.spotify.com/playlist/2mzpIgz085Xe69JQbcOLoz", "The Hits" %}
```

```njk
{% spotifyPlaylist "PLAYLIST_URL", "Festival playlist", { height: 450, className: "festival-playlist", eager: false, showLink: true } %}
```

Replace `PLAYLIST_URL` with the real share URL. Default height: 352px; keep the container at least 280px wide. `eager` defaults to false; `showLink` defaults to true. Classes: `spotify-playlist`, `spotify-playlist__iframe`, `spotify-playlist__actions`, `spotify-playlist__link`. Internal player styles are controlled by Spotify, not the site's CSS. The URL is normalized and share-tracking parameters removed. Playback and preview availability depend on Spotify, the listener, and track rights.

## Local testing

Run `npm run dev` and open `/dev/components/` from the Components navigation link. The supplied playlist is The Hits. Change a track in Spotify, reload the component page, and check that the embedded list reflects it (Spotify may cache updates). No site rebuild is needed for changes to an existing playlist; a different playlist ID requires editing the shortcode and rebuilding. Ensure the playlist is accessible to ordinary visitors; test logged out or in an incognito window. The sandbox remains local-only under the existing navigation patch.

Test the helper with `node --test test/unit/spotify-playlist.test.js test/unit/google-map.test.js`.

Official documentation: https://developer.spotify.com/documentation/embeds/tutorials/creating-an-embed
