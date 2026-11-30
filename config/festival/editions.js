import { editionYear, editionPermalink } from '../core/urls.js';
import { labEnabled, testMode } from '../core/environment.js';
import { readFileSync } from 'node:fs';
const read = year => JSON.parse(readFileSync(new URL(`../../src/editions/${year}/edition.json`, import.meta.url), 'utf8'));
export function loadEditions(years, env = process.env) {
  const values = years.map(y => { const year = editionYear(y); const e = read(year); if (e.year !== year) throw new Error(`Edition mismatch: ${year}`); return e; });
  if (new Set(values.map(e => e.year)).size !== values.length) throw new Error('Duplicate edition years');
  return values.filter(e => !e.fixture || labEnabled(env)).sort((a,b) => a.year-b.year);
}
export function resolveCurrent(defaultYear, editions, env = process.env) {
  const year = editionYear(testMode(env) && env.FRAMEWORK_TEST_YEAR ? env.FRAMEWORK_TEST_YEAR : defaultYear);
  if (!editions.some(e => e.year === year)) throw new Error(`Current edition ${year} not registered or not public`);
  return year;
}
export function editionData(year) {
  const edition = read(editionYear(year));
  return { edition, fixture: !!edition.fixture, eleventyComputed: { permalink: data => editionPermalink(data.page.filePathStem, edition.year) } };
}
