import test from 'node:test';
import assert from 'node:assert/strict';
import { absoluteUrl, isoDate, safeJson, eligible, launchAllowed, pageSeo, structuredData } from '../../config/core/seo.js';
import { cloudinaryUrl, cloudinaryPixelUrl, imageHtml } from '../../config/core/cloudinary.js';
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

test('Cloudinary placeholder matches the working Amplified Exposure chain and restores numeric dimensions',()=>{
  assert.equal(cloudinaryPixelUrl('amplified-exposure','shows/arch-enemy/20261021/3M7A4093.png',{width:1400,height:933}),
    'https://res.cloudinary.com/amplified-exposure/image/upload/w_1,h_1,e_blur:1400/q_auto:low/w_1400,h_933/shows/arch-enemy/20261021/3M7A4093.png');
  assert.equal(cloudinaryPixelUrl('demo','2027/bands/a photo/promo',{width:1400,height:933,version:'v123'}),
    'https://res.cloudinary.com/demo/image/upload/w_1,h_1,e_blur:1400/q_auto:low/w_1400,h_933/v123/2027/bands/a%20photo/promo');
  assert.equal(cloudinaryPixelUrl('demo','photo',{width:1400,height:933}),
    'https://res.cloudinary.com/demo/image/upload/w_1,h_1,e_blur:1400/q_auto:low/w_1400,h_933/photo');
  assert.throws(()=>cloudinaryPixelUrl('demo','../photo',{width:1400,height:933}));
  assert.throws(()=>cloudinaryPixelUrl('demo','photo',{width:1400,height:933,version:'invalid'}));
  assert.throws(()=>cloudinaryPixelUrl('demo','photo',{width:0,height:933}));
});
test('stored colour is embedded immediately without a placeholder image request',()=>{
  const html=imageHtml('demo','bands/a','A',{preset:'thumbnail',fit:'preserve',version:'v123',placeholder:'#343b52',fallback:'/assets/svg/image-fallback.svg'});
  assert.match(html,/src="https:\/\/res.cloudinary.com\/demo\/image\/upload\/c_limit,w_640,f_auto,q_auto:eco\/v123\/bands\/a"/);
  assert.match(html,/srcset="[^"]+160w[^"]+640w"/);
  assert.match(html,/loading="lazy" decoding="async"/);
  assert.match(html,/width="640" height="360" alt="A"/);
  assert.match(html,/--image-placeholder:#343b52/);
  assert.match(html,/data-image-fallback="\/assets\/svg\/image-fallback.svg"/);
  assert.doesNotMatch(html,/fetchpriority|data-src|--image-placeholder-pixel|e_blur:1400/);
});
test('missing colour uses dark fallback and explicit false disables background',()=>{
  const render=options=>imageHtml('demo','a','A',{width:640,height:360,...options});
  assert.match(render({}),/--image-placeholder:#171923/);
  assert.match(render({placeholder:false}),/--image-placeholder:transparent/);
  assert.match(render({eager:true}),/loading="eager" decoding="async" fetchpriority="high"/);
  assert.doesNotMatch(render({pixelPlaceholder:true}),/--image-placeholder-pixel|e_blur:1400/);
  assert.throws(()=>render({placeholder:'red;display:none'}));
});
test('fade wraps lazy photos, keeps colour on shell, and leaves eager photos unwrapped',()=>{
  const render=options=>imageHtml('demo','photo','A',{preset:'thumbnail',className:'lineup__photo',placeholder:'#abcdef',...options});
  const html=render({});
  assert.match(html,/^<span class="media-image-shell" style="[^"\n]+--image-width:640px"><img /);
  assert.match(html,/--image-placeholder:#abcdef/);
  assert.match(html,/<img [^>]*class="media-image lineup__photo" data-image-fade[^>]*><\/span>$/);
  assert.doesNotMatch(html.match(/<img [^>]+>/)[0],/style=|--image-placeholder/);
  assert.match(render({fadeIn:false}),/^<img /);
  assert.doesNotMatch(render({fadeIn:false}),/data-image-fade/);
  assert.match(render({fadeIn:false}),/--image-placeholder:#abcdef/);
  assert.doesNotMatch(render({eager:true}),/media-image-shell|data-image-fade/);
  assert.match(render({eager:true,fadeIn:true}),/data-image-fade/);
  assert.throws(()=>render({fadeIn:'yes'}));
});

import { prepareImageFade, finishImageFade, revealLoadedImage } from '../../src/assets/js/image-fade.js';
function mockImage({complete=false,enabled=true,decode=async()=>{}}={}) {
  const classes=new Set();
  return {complete,naturalWidth:complete?100:0,currentSrc:'photo',decode,
    hasAttribute: name=>enabled&&name==='data-image-fade',
    classList:{add:name=>classes.add(name),remove:name=>classes.delete(name),contains:name=>classes.has(name)},classes};
}
test('unfinished opted-in images fade only after decode; cached and opted-out images stay visible',async()=>{
  let decoded=false; let resolveDecode;
  const image=mockImage({decode:()=>new Promise(resolve=>{resolveDecode=()=>{decoded=true;resolve();};})});
  prepareImageFade(image);
  assert.ok(image.classes.has('is-image-pending'));
  const reveal=revealLoadedImage(image);
  assert.ok(image.classes.has('is-image-pending'));
  resolveDecode(); await reveal;
  assert.ok(decoded); assert.deepEqual([...image.classes],['is-image-ready']);
  for(const other of [mockImage({complete:true}),mockImage({enabled:false})]) {
    prepareImageFade(other); await revealLoadedImage(other); assert.equal(other.classes.size,0);
  }
});
test('terminal errors and rejected decodes never strand a photo in its hidden state',async()=>{
  const failed=mockImage(); prepareImageFade(failed); finishImageFade(failed,{decoded:false});
  assert.equal(failed.classes.size,0);
  const rejected=mockImage({decode:async()=>{throw new Error('decode failed');}});
  prepareImageFade(rejected); await revealLoadedImage(rejected);
  assert.deepEqual([...rejected.classes],['is-image-ready']);
});
test('changed source waits for the replacement load; reveal is not repeated',async()=>{
  let resolveDecode;
  const image=mockImage({decode:()=>new Promise(resolve=>{resolveDecode=resolve;})});
  prepareImageFade(image); const reveal=revealLoadedImage(image);
  image.currentSrc='fallback'; resolveDecode(); await reveal;
  assert.ok(image.classes.has('is-image-pending'));
  image.complete=true; image.naturalWidth=100; image.decode=async()=>{};
  await revealLoadedImage(image); await revealLoadedImage(image);
  assert.deepEqual([...image.classes],['is-image-ready']);
});

test('lineup colour does not change reduced delivery dimensions',()=>{
  const html=imageHtml('demo','2027/bands/a/promo','A',{preset:'thumbnail',width:640,height:427,placeholder:'#455667'});
  assert.match(html,/--image-placeholder:#455667/);
  assert.match(html,/width="640" height="427"/);
  assert.match(html,/c_fill,g_auto,w_640,h_427/);
  assert.doesNotMatch(html,/e_blur:1400|--image-placeholder-pixel/);
});
