import { absoluteUrl, isoDate, safeJson, pageSeo, structuredData } from './seo.js';
import { editionUrl } from './urls.js';
export default function(config) {
  for (const [name,fn] of Object.entries({ absoluteUrl, isoDate, safeJson, pageSeo, structuredData, editionUrl })) config.addFilter(name,fn);
}
