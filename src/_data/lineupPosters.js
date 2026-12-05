import { readdirSync, statSync, readFileSync } from 'node:fs';
import { optimize } from 'svgo';
import { inspectSvg, inlineSvg, renderInlineArtwork } from '../../config/core/svg-assets.js';
import { linkLineupTree } from '../../config/festival/lineup-links.js';
import festivalContent from './festivalContent.js';

export default function lineupPosters() {
  const root = new URL('../assets/editions/', import.meta.url);
  const posters = {};
  const { byYear } = festivalContent();
  let entries;
  try { entries = readdirSync(root, { withFileTypes: true }); }
  catch (error) { if (error.code === 'ENOENT') return posters; throw error; }
  for (const entry of entries) {
    if (!entry.isDirectory() || !/^\d{4}$/.test(entry.name) || !byYear[entry.name]) continue;
    const file = new URL(`${entry.name}/lineup.svg`, root);
    if (!statSync(file, { throwIfNoEntry: false })?.isFile()) continue;
    const poster = { path: `editions/${entry.name}/lineup.svg` };
    const source = readFileSync(file, 'utf8');
    try {
      const { width, height } = inspectSvg(source);
      poster.width = Math.max(1, Math.round(width));
      poster.height = Math.max(1, Math.round(height));
    } catch (error) { console.warn(`Lineup poster dimensions unavailable for ${entry.name}: ${error.message}`); }
    const artists = byYear[entry.name].listedArtists;
    if (artists.length) {
      try {
        // Reuse our trusted inline SVG validation. No artwork optimization
        // preset, geometry changes, animations or client-side scripts.
        const safeSource = inlineSvg(source, { className: 'lineup__poster-image' });
        poster.markup = optimize(safeSource, { multipass: false, plugins: [
          { name: 'link-festival-artists', fn(tree) { linkLineupTree(tree, artists, entry.name); } },
          { name: 'prefixIds', params: { prefix: `lineup-${entry.name}`, delim: '-', prefixClassNames: false } },
        ] }).data;
      } catch (error) {
        // Keep the existing static poster and HTML artist list usable if a
        // future Figma export has an unsupported structure.
        console.warn(`Lineup ${entry.name}: linked poster unavailable (${error.message}); using inline static poster and HTML links`);
      }
    }
    if (!poster.markup) {
      try {
        poster.staticMarkup = renderInlineArtwork(source, `pp-static-poster-${entry.name}`, {
          className: 'lineup__poster-image', label: `${entry.name} festival lineup poster`,
        });
      } catch (error) {
        console.warn(`Lineup ${entry.name}: inline poster unavailable (${error.message}); using HTML artist list only`);
        continue;
      }
    }
    posters[entry.name] = poster;
  }
  return posters;
}
