import test from 'node:test';
import assert from 'node:assert/strict';
import { editionUrl, editionPermalink } from '../../config/core/urls.js';
import { labEnabled, shouldPublish } from '../../config/core/environment.js';
import { loadEditions, resolveCurrent } from '../../config/festival/editions.js';
import { navigationFor, redirectsFor, editionBreadcrumbs } from '../../config/festival/navigation.js';
import { visibleFor } from '../../config/festival/collections.js';
import { pageSeo, launchAllowed } from '../../config/core/seo.js';
test('permanent edition routes and nested routes',()=>{
  assert.equal(editionPermalink('/editions/2027/index',2027),'/2027/');
  assert.equal(editionPermalink('/editions/2027/lineup/index',2027),'/2027/lineup/');
  assert.equal(editionPermalink('/editions/2027/bands/a',2027),'/2027/bands/a/');
  for(const p of ['//evil','/../a','/2028/a/','/a?x','/a%2F','/a\\b']) assert.throws(()=>editionUrl(p,2027));
  assert.throws(()=>editionUrl('/a/',undefined));
});
test('fixture cannot become current in normal or hosted build',()=>{
  const publicEditions=loadEditions([2027,2028],{});
  assert.deepEqual(publicEditions.map(x=>x.year),[2027]);
  assert.throws(()=>resolveCurrent(2028,publicEditions,{}));
  const env={FRAMEWORK_MODE:'test',FRAMEWORK_TEST_YEAR:'2028'};
  assert.equal(resolveCurrent(2027,loadEditions([2027,2028],env),env),2028);
  assert.equal(resolveCurrent(2027,publicEditions,{...env,NETLIFY:'true'}),2027);
  assert.throws(()=>loadEditions([2027,2027],{}));
});
test('historical navigation remains anchored to historical year',()=>{
  assert.equal(navigationFor(2027,2028).find(x=>x.label==='Lineup').url,'/2027/lineup/');
  assert.equal(navigationFor(undefined,2028).find(x=>x.label==='Lineup').url,'/2028/lineup/');
  assert.equal(redirectsFor(2028).find(x=>x[0]==='/lineup/')[1],'/2028/lineup/');
  assert.equal(editionBreadcrumbs('/2027/bands/a/',2027,'A')[1].url,'/2027/lineup/');
});
test('publishing guards fail closed for hosted previews',()=>{
  for(const data of [{draft:true},{starterSample:true},{devOnly:true},{fixture:true},{edition:{fixture:true}}]) {
    assert.equal(shouldPublish(data,{}),false);
    assert.equal(shouldPublish(data,{FRAMEWORK_MODE:'local'}),true);
    assert.equal(shouldPublish(data,{FRAMEWORK_MODE:'local',CONTEXT:'branch-deploy'}),false);
  }
  assert.equal(labEnabled({FRAMEWORK_MODE:'local',NETLIFY:'true'}),false);
  assert.equal(shouldPublish({},{}),true);
  assert.equal(launchAllowed({launchReady:true},{SITE_INDEXABLE:'true',ELEVENTY_RUN_MODE:'build'}),false);
});
test('edition collections and year-specific SEO',()=>{
  const items=[{data:{edition:{year:2027}}},{data:{edition:{year:2028}}},{data:{edition:{year:2027},unlisted:true}},{data:{edition:{year:2027},starterSample:true}}];
  assert.deepEqual(visibleFor(items,2027),[items[0]]);
  const seo=pageSeo({name:'Festival',url:'https://example.com',indexable:true},{url:'/2027/lineup/',title:'Lineup',editionYear:2027});
  assert.equal(seo.canonical,'https://example.com/2027/lineup/');
  assert.equal(seo.title,'Lineup (2027) | Festival');
});
