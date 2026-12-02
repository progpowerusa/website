import { readFileSync } from 'node:fs';

const read = name => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'));

export default function alumniIndex() {
  const archive = read('alumni.json');
  const relationships = read('artist-relationships.json');
  const aliases = relationships.aliases || {};
  const canonical = id => {
    const seen = new Set();
    while (Object.hasOwn(aliases, id)) {
      if (seen.has(id)) throw new Error(`Alumni alias cycle: ${id}`);
      seen.add(id);
      id = aliases[id];
    }
    return id;
  };
  const byId = Object.create(null);
  const names = Object.create(null);
  const approved = new Set(['source-checked', 'user-confirmed']);
  let specialCount = 0;
  let performanceCount = 0;
  const editions = [...archive.editions].sort((a,b) => b.edition - a.edition).map(edition => ({
    ...edition,
    groups: edition.groups.map(group => ({
      ...group,
      artists: group.artists.map((entry, index) => {
        const id = canonical(entry.artistId);
        const name = relationships.externalArtists?.[id]?.name || entry.name;
        const performance = {
          id: `${edition.id}-${group.id}-${index + 1}`,
          editionId: edition.id, edition: edition.edition,
          editionName: edition.name, year: edition.year,
          group: group.label, date: entry.date || group.date || null,
          billedAs: entry.name, special: entry.special || null,
          performanceNote: entry.performanceNote || null
        };
        if (!byId[id]) byId[id] = {id, name, performances: [], billedNames: [], related: []};
        if (entry.artistId === id) byId[id].name = entry.name;
        const artist = byId[id];
        artist.performances.push(performance);
        if (!artist.billedNames.includes(entry.name)) artist.billedNames.push(entry.name);
        performanceCount++;
        if (entry.special) specialCount++;
        return {...entry, canonicalId: id, performanceId: performance.id};
      })
    }))
  }));
  for (const artist of Object.values(byId)) {
    names[artist.id] = artist.name;
    artist.performanceCount = artist.performances.length;
    artist.editionCount = new Set(artist.performances.map(p => p.editionId)).size;
    artist.years = [...new Set(artist.performances.map(p => p.year))].sort((a,b) => b-a);
  }
  for (const [id, artist] of Object.entries(relationships.externalArtists || {})) {
    if (!names[id]) names[id] = artist.name;
  }
  // Direct membership only. Draft relationships stay in the source JSON, not public output.
  const relatedById = Object.create(null);
  for (const group of relationships.groups || []) {
    if (!approved.has(group.verification)) continue;
    const ids = [...new Set(group.artists.map(canonical))];
    for (const id of ids) {
      const related = ids.filter(other => other !== id && byId[other]).map(other => ({id: other, name: names[other]}));
      if (!related.length) continue;
      (relatedById[id] ||= []).push({id: group.id, name: group.name, type: group.type, description: group.description, artists: related});
    }
  }
  for (const artist of Object.values(byId)) artist.related = relatedById[artist.id] || [];
  const artists = Object.values(byId).sort((a,b) => a.name.localeCompare(b.name, 'en', {sensitivity:'base'}));
  // Alias lookups work for current artist registry IDs too.
  for (const alias of Object.keys(aliases)) {
    const id = canonical(alias);
    if (byId[id]) byId[alias] = byId[id];
    if (relatedById[id]) relatedById[alias] = relatedById[id];
  }
  return { artists, editions, byId, relatedById, stats: {
    editionCount: editions.length, artistCount: artists.length, performanceCount, specialCount,
    firstYear: Math.min(...editions.map(e => e.year)), lastYear: Math.max(...editions.map(e => e.year))
  }};
};
