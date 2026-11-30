import test from 'node:test';
import assert from 'node:assert/strict';
import { absoluteUrl, isoDate, safeJson, eligible, launchAllowed, pageSeo, structuredData } from '../../config/core/seo.js';
import { cloudinaryUrl, imageHtml } from '../../config/core/cloudinary.js';
const site = {name:'Festival', title:'Festival Home', url:'https://example.com', description:'Festival description', indexable:true};
test('absolute URLs and date formatting',()=>{
  assert.equal(absoluteUrl('/bands/a/',site.url),'https://example.com/bands/a/');
  assert.throws(()=>absoluteUrl('javascript:alert(1)',site.url));
  assert.equal(isoDate('2026-11-28'),'2026-11-28');
});
test('JSON safely embeds in script',()=>{
  const obj = {name:'</script><x>&'};
  const encoded = safeJson(obj);
  assert.ok(!encoded.includes('<')); assert.deepEqual(JSON.parse(encoded),obj);
});
test('sitemap excludes noncanonical, drafts, samples and noindex',()=>{
  assert.ok(eligible({url:'/a/',data:{}}));
  for (const data of [{draft:true},{noindex:true},{starterSample:true},{sitemapExclude:true},{canonicalUrl:'/other/'}]) assert.ok(!eligible({url:'/a/',data}));
  assert.ok(!eligible({url:'/404.html',data:{}}));
});
test('launch requires explicit opt-in and production context',()=>{
  const env = {SITE_INDEXABLE:'true',ELEVENTY_RUN_MODE:'build',CONTEXT:'production'};
  assert.ok(launchAllowed({launchReady:true},env));
  assert.ok(!launchAllowed({launchReady:false},env));
  assert.ok(!launchAllowed({launchReady:true},{...env,CONTEXT:'deploy-preview'}));
  assert.ok(!launchAllowed({launchReady:true},{...env,ELEVENTY_RUN_MODE:'serve'}));
});
test('SEO and schema generation',()=>{
  const seo = pageSeo(site,{url:'/bands/a/',title:'A',description:'A biography'});
  assert.equal(seo.title,'A | Festival'); assert.equal(seo.noindex,false);
  assert.equal(pageSeo({...site,indexable:false},{url:'/'}).noindex,true);
  assert.equal(pageSeo(site,{url:'/a/',starterSample:true}).noindex,true);
  const json = structuredData(site,seo,{'@type':'MusicGroup',name:'A'},[{label:'Home',url:'/'},{label:'A',url:'/bands/a/'}]);
  assert.ok(json['@graph'].some(x=>x['@type']==='MusicGroup'));
  assert.ok(json['@graph'].some(x=>x['@type']==='BreadcrumbList'));
});
test('Cloudinary responsive image output and escaping',()=>{
  const html = imageHtml('demo','bands/a photo','A "band"',{width:1200,height:600,eager:true});
  assert.match(html,/w_320,h_160/); assert.match(html,/a%20photo/); assert.match(html,/alt="A &quot;band&quot;"/);
  assert.match(html,/fetchpriority="high"/); assert.throws(()=>imageHtml('demo','a','',{width:100,height:100}));
  assert.match(cloudinaryUrl('demo','a',1200,630,{social:true}),/f_jpg/);
});
