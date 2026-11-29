import { absoluteUrl, isoDate, safeJson, pageSeo, structuredData } from "./seo.js";
export default function (config) {
  config.addFilter("absoluteUrl", absoluteUrl);
  config.addFilter("isoDate", isoDate);
  config.addFilter("safeJson", safeJson);
  config.addFilter("pageSeo", pageSeo);
  config.addFilter("structuredData", structuredData);
}
