export function absoluteUrl(path, base) {
  const url = new URL(path, base);
  if (!['https:', 'http:'].includes(url.protocol)) throw new Error(`Unsupported URL: ${path}`);
  return url.href;
}
export function isoDate(value) {
  if (!value) return "";
  const d = new Date(value);
  if (!Number.isFinite(d.getTime())) throw new Error(`Invalid date: ${value}`);
  return d.toISOString().slice(0, 10);
}
export function safeJson(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
}
export function eligible(item) {
  const d = item.data || {};
  return typeof item.url === "string" && /(?:\/|\.html)$/.test(item.url) &&
    !d.devOnly && !d.fixture && !d.edition?.fixture && !d.draft && !d.noindex && !d.starterSample && !d.sitemapExclude &&
    !d.canonicalUrl && item.url !== "/404.html";
}
export function launchAllowed(settings, env = process.env) {
  return !env.FRAMEWORK_MODE && settings.launchReady === true && env.SITE_INDEXABLE === "true" &&
    env.ELEVENTY_RUN_MODE === "build" && env.CONTEXT === "production";
}
export function pageSeo(site, data) {
  const canonical = absoluteUrl(data.canonicalUrl || data.url, site.url);
  const title = data.seoTitle || (data.url === "/" ? site.title : `${data.title || site.name}${data.editionYear ? ` (${data.editionYear})` : ""} | ${site.name}`);
  const description = data.description || site.description;
  const noindex = !site.indexable || !!(data.noindex || data.draft || data.starterSample || data.devOnly || data.fixture);
  const image = data.socialImage || site.socialImage;
  return { title, description, canonical, noindex,
    image: image ? absoluteUrl(image, site.url) : "",
    imageAlt: data.socialImageAlt || (!data.socialImage ? site.socialImageAlt : "") || "",
    ogType: data.ogType || "website" };
}
export function structuredData(site, seo, data = {}, breadcrumbs = []) {
  const organizationId = `${site.url}/#organization`;
  const graph = [
    { "@type": "Organization", "@id": organizationId, name: site.name, url: site.url + "/",
      ...(site.logo ? { logo: absoluteUrl(site.logo, site.url) } : {}),
      ...(site.sameAs?.length ? { sameAs: site.sameAs } : {}) },
    { "@type": "WebSite", "@id": `${site.url}/#website`, name: site.name, url: site.url + "/",
      publisher: { "@id": organizationId } },
    { "@type": "WebPage", "@id": `${seo.canonical}#webpage`, url: seo.canonical, name: seo.title,
      description: seo.description, isPartOf: { "@id": `${site.url}/#website` } }
  ];
  if (breadcrumbs.length > 1) graph.push({ "@type": "BreadcrumbList", itemListElement: breadcrumbs.map((b, i) => ({
    "@type": "ListItem", position: i + 1, name: b.label, item: absoluteUrl(b.url, site.url)
  })) });
  // Extra page-specific schema is opt-in, sourced from verified front matter only.
  if (data && data["@type"]) graph.push({ ...data, "@id": data["@id"] || `${seo.canonical}#entity`, url: data.url || seo.canonical });
  return { "@context": "https://schema.org", "@graph": graph };
}
