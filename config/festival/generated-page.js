// Eleventy evaluates computed data after pagination makes `entry` available.
export default function generatedPage() {
  const computed={};
  for(const key of ['title','description','edition','fixture','draft','noindex','unlisted','schema','socialImage','socialImageAlt','publishedAt','lastModified']) computed[key]=data=>data.entry?.[key];
  return {eleventyComputed:computed};
}
