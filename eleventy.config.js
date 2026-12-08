import registerAssets from './config/core/assets.js';
import collections from './config/festival/collections.js';
import filters from './config/core/filters.js';
import shortcodes from './config/core/shortcodes.js';
import publishing from './config/core/publishing.js';
import { navigationFor, redirectsFor, editionBreadcrumbs } from './config/festival/navigation.js';
import { loadNavigation, navigationEnabled } from './config/festival/navigation-visibility.js';
import { readdirSync } from 'node:fs';
import { componentSandboxDirectories, componentSandboxEnabled } from './config/core/environment.js';
import settings from './src/_data/settings.js';
export default function (config) {
  const registered = settings(); // fail early on invalid configuration
  const sandboxEnabled = componentSandboxEnabled();
  // Visual fixture assets are safe in ordinary dev; festival fixtures remain lab-only.
  const assetUrl = registerAssets(config, sandboxEnabled, { enabled: registered.features.viewTransitions, duration: registered.transitions.duration });
  collections(config); filters(config); shortcodes(config, assetUrl);
  publishing(config, data => {
    if (data.edition && !registered.editions.some(e => e.year === data.edition.year)) throw new Error(`Unregistered edition: ${data.edition.year}`);
  });
  if (!registered.labEnabled) {
    if (!sandboxEnabled) config.ignores.add('src/dev/**');
    else {
      // Keep the explicitly allowed component test beds and inherited directory data.
      for (const entry of readdirSync(new URL('./src/dev/', import.meta.url), {withFileTypes:true})) {
        if ((entry.isDirectory() && componentSandboxDirectories.includes(entry.name)) || entry.name === 'dev.11tydata.js') continue;
        config.ignores.add(`src/dev/${entry.name}${entry.isDirectory() ? '/**' : ''}`);
      }
    }
    for (const year of registered.editionYears) if (!registered.editions.some(e=>e.year===year)) config.ignores.add(`src/editions/${year}/**`);
  }
  // Read at render time so local content saves are picked up by the existing content watcher.
  config.addFilter('navigationFor', (year,currentYear)=>navigationFor(year,currentYear,loadNavigation()));
  config.addFilter('navigationEnabled', key=>navigationEnabled(key,loadNavigation()));
  config.addFilter('redirectsFor', redirectsFor);
  config.addFilter('editionBreadcrumbs', editionBreadcrumbs);
  config.addWatchTarget('./content/');
  // Local Alumni Manager saves these global data sources via atomic replacement.
  config.addWatchTarget('./src/_data/alumni.json');
  config.addWatchTarget('./src/_data/artist-relationships.json');
  if (registered.labEnabled) config.addWatchTarget('./test/fixtures/festival/');
  config.setNunjucksEnvironmentOptions({ autoescape:true });
  // SCSS, JS source and fingerprinted SVGs are compiled, not copied wholesale.
  config.addPassthroughCopy({'src/assets/static':'assets/static','src/assets/fonts':'assets/fonts'});
  if (sandboxEnabled) {
    config.addPassthroughCopy({'test/fixtures/images':'dev/fixtures'});
    config.addWatchTarget('./test/fixtures/images/');
  }
  return { dir:{input:'src',output:'public',includes:'_includes',data:'_data'},templateFormats:['md','njk','html'],markdownTemplateEngine:'njk',htmlTemplateEngine:'njk' };
}
