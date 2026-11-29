import collections from "./config/collections.js";
import filters from "./config/filters.js";
import shortcodes from "./config/shortcodes.js";
import drafts from "./config/drafts.js";

export default function (eleventyConfig) {
  collections(eleventyConfig);
  filters(eleventyConfig);
  shortcodes(eleventyConfig);
  drafts(eleventyConfig);
  eleventyConfig.setNunjucksEnvironmentOptions({ autoescape: true });
  eleventyConfig.addPassthroughCopy("src/assets");
  eleventyConfig.addPassthroughCopy("src/_redirects");
  eleventyConfig.addWatchTarget("./src/assets/");
  return {
    dir: { input: "src", output: "public", includes: "_includes", data: "_data" },
    templateFormats: ["md", "njk", "html"],
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk"
  };
}
