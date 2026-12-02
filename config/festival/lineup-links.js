// Build-time only. Figma layer names identify artists; URLs come exclusively from
// festivalContent.listedArtists, the same records used by the HTML artist list.
export function normalizeArtistName(value) {
  return String(value ?? '').normalize('NFKD').replace(/\p{M}/gu, '')
    .toLowerCase().replace(/&/g, ' and ').replace(/[^\p{L}\p{N}]+/gu, '');
}
const element = (name, attributes = {}, children = []) => ({type: 'element', name, attributes, children});
const descendants = (node) => (node.children ?? []).flatMap(child => child.type === 'element' ? [child, ...descendants(child)] : []);

export function linkLineupTree(root, artists, year, {warn = console.warn} = {}) {
  const svg = root.children.find(child => child.type === 'element' && child.name === 'svg');
  if (!svg) throw new Error('Expected SVG root');
  const nodes = descendants(svg);
  // The raw Figma source must be static and unlinked; do not carry old links or
  // executable poster experiments into the website. The inlineSvg preflight
  // also checks unsafe elements and event attributes before this plugin runs.
  if (nodes.some(n => ['a', 'animate', 'animateMotion', 'animateTransform', 'set', 'style'].includes(n.name))) {
    throw new Error('Use the static, unlinked Figma export with presentation attributes (no embedded stylesheet)');
  }
  const layouts = nodes.filter(n => n.name === 'g' && n.attributes.id === 'Band Layout');
  if (layouts.length !== 1) throw new Error('Expected exactly one Figma group named Band Layout');
  const layout = layouts[0];
  const groups = layout.children.filter(n => n.type === 'element' && n.name === 'g' && n.attributes.id?.startsWith('Logo - '));
  if (!groups.length) throw new Error('No direct Logo - Band Name groups found in Band Layout');
  const byKey = new Map();
  for (const artist of artists) {
    // No URL synthesis; match either the name, stable ID or existing slug.
    for (const value of [artist.name, artist.id, artist.slug]) {
      const key = normalizeArtistName(value);
      if (!key) continue;
      if (!byKey.has(key)) byKey.set(key, new Set());
      byKey.get(key).add(artist);
    }
  }
  const matched = new Set();
  const ids = new Set();
  for (const node of [svg, ...nodes]) {
    const id = node.attributes.id;
    if (id !== undefined) {
      if (ids.has(id)) throw new Error(`Duplicate SVG ID: ${id}`);
      ids.add(id);
    }
    // Remove authored focus stops from artwork. Only new links are interactive.
    delete node.attributes.tabindex;
    delete node.attributes.focusable;
  }
  for (const group of groups) {
    const label = group.attributes.id.slice('Logo - '.length).trim();
    const matches = byKey.get(normalizeArtistName(label));
    if (matches?.size !== 1) {
      warn(`Lineup ${year}: ${matches?.size ? 'ambiguous' : 'unmatched'} logo "${label}"; left unlinked`);
      continue;
    }
    const [artist] = matches;
    if (!artist.url || !artist.url.startsWith(`/${year}/bands/`) || !/^\/\d{4}\/bands\/[a-z0-9-]+\/$/.test(artist.url)) {
      throw new Error(`Unexpected generated artist URL for ${artist.name}: ${artist.url}`);
    }
    if (matched.has(artist.id)) {
      warn(`Lineup ${year}: duplicate logo for ${artist.name}; left unlinked`);
      continue;
    }
    matched.add(artist.id);
    // Preserve Figma artwork, transforms, masks and paint order. The anchor
    // replaces the group at the same position; the group remains intact inside.
    group.attributes['aria-hidden'] = 'true';
    const link = element('a', {
      href: artist.url,
      class: 'lineup__poster-link',
      'aria-label': artist.name,
      'data-artist-id': artist.id,
      tabindex: '0',
    }, [element('title', {}, [{type: 'text', value: artist.name}]), group]);
    layout.children[layout.children.indexOf(group)] = link;
  }
  if (!matched.size) throw new Error('No poster logos matched the public artist records');
  for (const artist of artists) if (!matched.has(artist.id)) warn(`Lineup ${year}: ${artist.name} has no linked poster logo; HTML artist list remains available`);
  // An image role would hide its interactive descendants from assistive tech.
  svg.attributes.role = 'group';
  svg.attributes['aria-label'] = `${year} festival lineup — select an artist`;
  for (const key of ['aria-hidden','aria-labelledby','aria-describedby']) delete svg.attributes[key];
  delete layout.attributes['aria-hidden'];
  delete layout.attributes.role;
  // Remove hidden/image roles from any ancestor of the band layout as well.
  function revealAncestors(node) {
    if (node === layout) return true;
    const found = (node.children ?? []).some(child => child.type === 'element' && revealAncestors(child));
    if (found) {
      delete node.attributes['aria-hidden'];
      if (node !== svg && node.attributes.role === 'img') delete node.attributes.role;
    }
    return found;
  }
  revealAncestors(svg);
  return matched.size;
}
