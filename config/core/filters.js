import { absoluteUrl, isoDate, safeJson, pageSeo, structuredData } from './seo.js';
import { renderNewsMarkdown } from './news-markdown.js';
import { editionUrl } from './urls.js';
export default function(config) {
  for (const [name,fn] of Object.entries({ absoluteUrl, isoDate, safeJson, pageSeo, structuredData, editionUrl, renderNewsMarkdown })) config.addFilter(name,fn);
}
