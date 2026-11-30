import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createFestivalContent, loadFestivalContent, emptyEditionContent } from '../../config/festival/content.js';
import { loadEditions } from '../../config/festival/editions.js';
import { pageSeo, structuredData } from '../../config/core/seo.js';
import generatedPage from '../../config/festival/generated-page.js';
const read = file => JSON.parse(readFileSync(new URL(`../fixtures/festival/${file}`,import.meta.url),'utf8'));
const env={FRAMEWORK_MODE:'local'};
const fixtures = () => ({editions:loadEditions([2027,2028],env),registry:read('artists.json'),records:{2027:read('2027.json'),2028:read('2028.json')},lab:true});
const publicInput=()=>{
  const input=fixtures();input.lab=false;input.editions=input.editions.filter(e=>e.year===2027);
  const r=input.records[2027];
  for(const items of Object.values(r).filter(Array.isArray)) for(const record of items) if(record.status==='fixture') record.status='published';
  r.artists.find(a=>a.artistId==='demo-hidden').noindex=true;
  r.event.status='published';r.venues[0].address={street:'Fixture Street',city:'Fixture City',region:'GA',postalCode:'00000',country:'US'};
  return input;
};
test('one annual artist produces profile, lineup and schedule links',()=>{
  const c=createFestivalContent(fixtures()), v=c.byYear[2027];
  assert.deepEqual(v.listedArtists.map(a=>a.id),['demo-aurora','demo-horizon']);
  const profile=c.profiles.find(a=>a.url==='/2027/bands/demo-aurora/');
  assert.equal(v.days[0].performances[0].artist.url,profile.url);
  assert.equal(profile.performances[0].startLabel,'20:00');
  assert.equal(v.unscheduled[0].artistId,'demo-horizon');
  assert.equal(c.byYear[2028].listedArtists.length,1);
  assert.notDeepEqual(c.profiles.find(a=>a.url==='/2028/bands/demo-aurora/').biography,profile.biography);
  assert.equal(c.sitemap.length,0);
});
test('production data never loads local fixtures, including hosted preview contexts',()=>{
  for (const e of [{},{NETLIFY:'true',FRAMEWORK_MODE:'local'},{CONTEXT:'branch-deploy',FRAMEWORK_MODE:'test'}]) {
    const settings={editions:loadEditions([2027,2028],e),features:{cloudinary:true}};
    const c=loadFestivalContent(settings,e);
    assert.ok(!c.profiles.some(a=>a.id.startsWith('demo-')));assert.ok(!c.articles.some(a=>a.id.startsWith('demo-')));
    assert.deepEqual(Object.keys(c.byYear),['2027']);
  }
});
test('published, unlisted and noindex are independent from draft exclusion',()=>{
  const input=publicInput(), c=createFestivalContent(input);
  assert.deepEqual(c.byYear[2027].listedArtists.map(a=>a.id),['demo-aurora','demo-horizon']);
  assert.ok(c.profiles.some(a=>a.id==='demo-hidden'&&a.noindex));
  assert.ok(!c.profiles.some(a=>a.id==='demo-draft'));
  assert.ok(c.excludedUrls.includes('/2027/bands/demo-draft/'));
  assert.ok(c.excludedUrls.includes('/2027/news/demo-draft-news/'));
  assert.ok(c.sitemap.some(x=>x.url==='/2027/bands/demo-aurora/'));
  assert.ok(!c.sitemap.some(x=>x.url.includes('demo-hidden')||x.url.includes('draft')));
  assert.deepEqual(c.byYear[2027].news.map(x=>x.id),['demo-announcement']);
});
test('stable artist IDs do not require duplicating shared identity when years roll over',()=>{
  const c=createFestivalContent(fixtures());
  const returns=c.profiles.filter(p=>p.id==='demo-aurora');
  assert.deepEqual(returns.map(p=>p.url),['/2027/bands/demo-aurora/','/2028/bands/demo-aurora/']);
  assert.notEqual(returns[0].edition.year,returns[1].edition.year);
});
test('rejects duplicate IDs, missing artist, and unknown stage',()=>{
  const a=fixtures();a.registry.push(a.registry[0]);assert.throws(()=>createFestivalContent(a),/duplicate id/);
  const b=fixtures();b.records[2027].artists[0].artistId='unknown';assert.throws(()=>createFestivalContent(b),/unknown artist ID/);
  const c=fixtures();c.records[2027].performances[0].stageId='unknown';assert.throws(()=>createFestivalContent(c),/unknown stage/);
  const d=fixtures();d.records[2027].artists.push(d.records[2027].artists[0]);assert.throws(()=>createFestivalContent(d),/duplicate id/);
  const e=fixtures();e.registry.push({id:'another',slug:'demo-aurora'});assert.throws(()=>createFestivalContent(e),/duplicate slug/);
});
test('timed performances require correct local day, explicit timezone and increasing timestamps',()=>{
  const a=fixtures();a.records[2027].performances[0].start='2027-09-10T20:00:00';assert.throws(()=>createFestivalContent(a),/timezone offset/);
  const b=fixtures();b.records[2027].performances[0].end='2027-09-10T19:00:00-04:00';assert.throws(()=>createFestivalContent(b),/ordered start\/end/);
  const c=fixtures();c.records[2027].days[0].date='2027-02-30';assert.throws(()=>createFestivalContent(c),/valid YYYY-MM-DD/);
  const d=fixtures();d.records[2027].performances[0].dayId='day-two';assert.throws(()=>createFestivalContent(d),/matching day/);
});
test('cannot publish a performance referring to a private artist or venue',()=>{
  const a=publicInput();a.records[2027].artists[0].status='draft';assert.throws(()=>createFestivalContent(a),/references nonpublished/);
  const b=publicInput();b.records[2027].venues[0].status='draft';assert.throws(()=>createFestivalContent(b),/references nonpublished/);
});
test('ticket price and external URL validation',()=>{
  const a=fixtures();assert.equal(createFestivalContent(a).byYear[2027].tickets[0].price.formatted,'$123.45');
  a.records[2027].tickets[0].price.minorUnits=12.3;assert.throws(()=>createFestivalContent(a),/integer minorUnits/);
  const b=fixtures();b.records[2027].artists[0].links=[{label:'bad',url:'javascript:alert(1)'}];assert.throws(()=>createFestivalContent(b),/HTTPS URL/);
});
test('image data and SVG paths are edition-scoped and use existing Cloudinary helper',()=>{
  const a=publicInput();a.cloudName='sample';a.records[2027].artists[0].image={id:'2027/bands/demo/photo',alt:'Test image',width:1200,height:800,version:'v123'};a.records[2027].artists[0].logo={path:'editions/2027/logos/demo.svg',width:400,height:100};
  const p=createFestivalContent(a).profiles[0];assert.match(p.socialImage,/v123\/2027\/bands\/demo\/photo/);assert.equal(p.image.fit,'preserve');
  a.records[2027].artists[0].image.id='2028/bands/demo/photo';assert.throws(()=>createFestivalContent(a),/archive safety/);
  a.records[2027].artists[0].image.id='2027/bands/demo/photo';a.cloudName='';assert.throws(()=>createFestivalContent(a),/CLOUDINARY_CLOUD_NAME/);
  a.cloudName='sample';a.records[2027].artists[0].logo={path:'editions/2027/../test.svg',width:400,height:100};assert.throws(()=>createFestivalContent(a),/SVG path/);
});
test('schema only describes explicitly published records, with stable canonical URLs',()=>{
  assert.equal(createFestivalContent(fixtures()).byYear[2027].eventSchema,null);
  const c=createFestivalContent(publicInput());const schema=c.byYear[2027].eventSchema;
  assert.equal(schema['@type'],'MusicEvent');assert.equal(schema.performer.length,2);assert.equal(schema.location['@type'],'Place');
  const a=c.profiles[0], site={name:'Test festival',url:'https://example.com',indexable:true};
  const seo=pageSeo(site,{url:a.url,title:a.title,description:a.description,editionYear:a.edition.year});
  const graph=structuredData(site,seo,a.schema)['@graph'];assert.equal(graph.at(-1)['@type'],'MusicGroup');assert.equal(graph.at(-1).url,'https://example.com/2027/bands/demo-aurora/');
  const news=c.articles[0];assert.equal(news.schema['@type'],'NewsArticle');assert.equal(news.schema.datePublished,'2027-01-15');
});
test('computed pagination data carries title, edition and boolean noindex without string coercion',()=>{
  const a=createFestivalContent(fixtures()).profiles[0], d=generatedPage().eleventyComputed;
  assert.equal(d.title({entry:a}),a.name);assert.equal(d.edition({entry:a}).year,2027);assert.equal(d.noindex({entry:a}),true);
  assert.equal(d.noindex({entry:createFestivalContent(publicInput()).profiles[0]}),false);
});
test('empty published edition is valid, with no generated pages',()=>{
  const c=createFestivalContent({editions:[{year:2027}],registry:[],records:{2027:emptyEditionContent(2027)}});
  assert.deepEqual(c.profiles,[]);assert.deepEqual(c.articles,[]);assert.deepEqual(c.byYear[2027].listedArtists,[]);
});
