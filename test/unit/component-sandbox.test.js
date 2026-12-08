import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { componentSandboxEnabled, labEnabled, shouldPublish } from '../../config/core/environment.js';
import { navigationFor, redirectsFor } from '../../config/festival/navigation.js';
import { normalizeNavigation, navigationItems } from '../../config/festival/navigation-visibility.js';
import { eligible, pageSeo } from '../../config/core/seo.js';
import directoryData from '../../src/dev/dev.11tydata.js';

const preview = {FRAMEWORK_MODE:'preview'};
const sandbox = {...directoryData,componentSandbox:true};
const localModes = [preview,{FRAMEWORK_MODE:'local'},{FRAMEWORK_MODE:'test'}];
const productionModes = [{},{NETLIFY:'true',FRAMEWORK_MODE:'preview'},{CONTEXT:'production',FRAMEWORK_MODE:'local'},{CONTEXT:'deploy-preview',FRAMEWORK_MODE:'test'}];

test('normal preview publishes the sandbox but does not turn on the test lab or draft content',()=>{
  assert.equal(labEnabled(preview),false);
  assert.equal(shouldPublish(sandbox,preview),true);
  for(const data of [directoryData,{draft:true},{starterSample:true},{fixture:true},{edition:{fixture:true}}]) assert.equal(shouldPublish(data,preview),false);
  for(const flags of [{draft:true},{starterSample:true},{fixture:true},{edition:{fixture:true}}]) assert.equal(shouldPublish({...sandbox,...flags},preview),false);
  assert.equal(shouldPublish(directoryData,{FRAMEWORK_MODE:'local'}),true);
});
test('the Components switch defaults on, preserves existing settings, and hides only the navigation link',()=>{
  const visibility=normalizeNavigation({news:false,alumni:false});
  assert.equal(visibility.components,true);
  assert.equal(visibility.news,false);
  assert.equal(visibility.alumni,false);
  assert.ok(navigationItems.some(item=>item.key==='components'&&item.label==='Components (local only)'));
  for(const env of localModes) for(const year of [undefined,2027,2028]) {
    const menu=navigationFor(year,2027,visibility,env);
    assert.deepEqual(menu.find(item=>item.key==='components'),{key:'components',label:'Components',url:'/dev/components/'});
    assert.deepEqual(navigationFor(year,2027,{...visibility,components:false},env),menu.filter(item=>item.key!=='components'));
    assert.equal(shouldPublish(sandbox,env),true);
  }
  assert.ok(!redirectsFor(2027).some(([path])=>path.includes('components')));
});
test('production and hosted builds never publish or link the sandbox even with the switch enabled',()=>{
  for(const env of productionModes){
    assert.equal(componentSandboxEnabled(env),false);
    assert.equal(shouldPublish(sandbox,env),false);
    assert.ok(!navigationFor(2027,2027,{components:true},env).some(item=>item.key==='components'));
  }
});
test('sandbox stays noindex, out of the sitemap, and links back to the full lab only in lab mode',()=>{
  assert.equal(eligible({url:'/dev/components/',data:sandbox}),false);
  assert.equal(pageSeo({url:'https://example.com',name:'Festival',indexable:true},{...sandbox,url:'/dev/components/'}).noindex,true);
  const template=readFileSync(new URL('../../src/dev/components/index.njk',import.meta.url),'utf8');
  assert.match(template,/^componentSandbox: true$/m);
  assert.match(template,/^devOnly: true$/m);
  assert.match(template,/^noindex: true$/m);
  assert.match(template,/^eleventyExcludeFromCollections: true$/m);
  assert.match(template,/\{% if settings.labEnabled %\}<p><a href="\/dev\/">Test lab<\/a><\/p>\{% endif %\}/);
  assert.match(template,/\{% googleMap /);
});
