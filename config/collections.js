import { eligible } from "./seo.js";
export default function (config) {
  config.addCollection("sitemap", api => api.getAll().filter(eligible).sort((a,b) => a.url.localeCompare(b.url)));
  for (const tag of ["bands", "news", "festivals"]) {
    config.addCollection(`${tag}Visible`, api => api.getFilteredByTag(tag)
      .filter(item => !item.data.draft && !item.data.unlisted && !item.data.starterSample)
      .sort((a,b) => tag === "bands" ? String(a.data.title).localeCompare(String(b.data.title)) : b.date - a.date));
  }
}
