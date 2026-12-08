import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { componentSandboxDirectories, componentSandboxEnabled, shouldPublish, labEnabled } from '../../config/core/environment.js';
import { eligible } from '../../config/core/seo.js';
import directoryData from '../../src/dev/dev.11tydata.js';
const read = path => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const preview = { FRAMEWORK_MODE: 'preview' };
const hosted = [{}, { NETLIFY:'true', FRAMEWORK_MODE:'preview' }, { CONTEXT:'deploy-preview', FRAMEWORK_MODE:'local' }];
const hub = read('src/dev/components/index.njk');
test('all visual and diagnostic test beds are linked, local-only, and preserve legacy routes', () => {
  for (const dir of componentSandboxDirectories) {
    const path = `/dev/${dir}/`;
    const template = read(`src${path}index.njk`);
    assert.match(template, /^componentSandbox: true$/m);
    if (dir !== 'components') {
      assert.ok(hub.includes(`href="${path}"`), path);
      assert.match(template, /href="\/dev\/components\/"/);
    }
    const data = {...directoryData, componentSandbox:true};
    assert.equal(shouldPublish(data, preview), true);
    assert.equal(eligible({url:path,data}), false);
    for (const env of hosted) assert.equal(shouldPublish(data,env),false);
  }
  const next = read('src/dev/transitions/next/index.njk');
  assert.match(next, /^componentSandbox: true$/m);
  assert.match(next, /href="\/dev\/transitions\/"/);
  assert.match(read('src/dev/transitions/index.njk'), /href="\/dev\/transitions\/next\/"/);
});
test('visual fixtures are enabled in normal dev without enabling fictional festival fixtures', () => {
  assert.equal(componentSandboxEnabled(preview),true);
  assert.equal(labEnabled(preview),false);
  assert.equal(shouldPublish(directoryData,preview),false);
  const config = read('eleventy.config.js');
  assert.match(config,/registerAssets\(config, sandboxEnabled,/);
  assert.match(config,/componentSandboxDirectories\.includes\(entry\.name\)/);
  assert.match(config,/if \(sandboxEnabled\) \{\s*config\.addPassthroughCopy\(\{'test\/fixtures\/images':'dev\/fixtures'\}\)/);
  assert.match(config,/if \(registered\.labEnabled\) config\.addWatchTarget\('\.\/test\/fixtures\/festival\/'\)/);
  for (const file of ['320.png','640.png','1280.png','lazy.png','logo.svg','optimized-mark.svg','sprite-fixture.svg']) {
    assert.ok(existsSync(new URL(`../../test/fixtures/images/${file}`,import.meta.url)),file);
  }
});
test('hub keeps both widgets and the focus test, and edition diagnostics avoid demo links in normal dev', () => {
  assert.match(hub, /\{% googleMap /);
  assert.match(hub, /\{% spotifyPlaylist "https:\/\/open\.spotify\.com\/playlist\/2mzpIgz085Xe69JQbcOLoz/);
  assert.match(hub, /<button type="button">Focus test<\/button>/);
  const editions = read('src/dev/editions/index.njk');
  assert.match(editions, /festival\.listedArtists\[0\]\.url/);
  assert.match(editions, /\{% if settings\.labEnabled %\}[^\n]*example-band[^\n]*\{% endif %\}/);
  assert.match(read('src/dev/content/index.njk'), /Fictional fixtures are disabled/);
});
