const assert = require('node:assert/strict');
async function main() {
  const { default: build } = await import('../src/_data/alumniIndex.js');
  const data = build();
  const archive = require('../src/_data/alumni.json');
  const relationships = require('../src/_data/artist-relationships.json');
  const entries = archive.editions.flatMap(e => e.groups.flatMap(g => g.artists));
  assert.equal(data.stats.performanceCount, entries.length);
  assert.equal(data.stats.specialCount, entries.filter(p => p.special).length);
  assert.equal(data.stats.editionCount, archive.editions.length);
  assert.equal(data.artists.reduce((total, a) => total + a.performanceCount, 0), entries.length);
  assert.equal(new Set(data.artists.flatMap(a => a.performances.map(p => p.id))).size, entries.length);
  assert.equal(data.byId.voyager.performances.filter(p => p.year === 2015).length, 2);
  assert.equal(data.byId['orphaned-land'].performances.filter(p => p.year === 2005).length, 2);
  assert.equal(data.editions.filter(e => e.year === 2001).length, 2);
  assert.strictEqual(data.byId['weapons-of-mass-destruction'], data.byId.savatage);
  assert.match(data.byId.savatage.performances[0].billedAs, /weapons of mass destruction/i);
  assert(data.byId.refuge.related.some(g => g.artists.some(a => a.id === 'rage')));
  assert(!data.byId['battle-beast'].related.some(g => g.artists.some(a => a.id === 'beast-in-black')));
  for (const artist of data.artists) {
    assert.equal(artist.editionCount, new Set(artist.performances.map(p => p.editionId)).size);
    for (const group of artist.related) assert.notEqual(relationships.groups.find(g => g.id === group.id).verification, 'review-needed');
  }
  assert(!data.byId.nevermore);
  console.log('Alumni index checks passed:', data.stats);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
