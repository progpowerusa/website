import { eligible } from '../core/seo.js';
export function visibleFor(items, year) {
  return items.filter(item => item.data.edition?.year === Number(year) && !item.data.draft && !item.data.unlisted && !item.data.starterSample && !item.data.devOnly);
}
export default function (config) {
  config.addCollection('sitemap', api => api.getAll().filter(eligible).sort((a,b)=>a.url.localeCompare(b.url)));
  for (const tag of ['bands','news']) config.addCollection(`${tag}All`, api => api.getFilteredByTag(tag).sort((a,b)=>tag==='bands' ? String(a.data.title).localeCompare(String(b.data.title)) : b.date-a.date));
  config.addFilter('forEdition',visibleFor);
}
