import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createStore } from '../../tools/editor/store.js';
import { createEditorServer, initializePhotoColors } from '../../tools/editor/server.js';
import { emptyEditionContent, createFestivalContent } from '../../config/festival/content.js';
const sample={name:'Test artist',country:'Finland',genres:['Metal'],description:'Sample description',biography:['Sample biography'],billingOrder:1,status:'draft',links:[]};
function setup(t){const root=mkdtempSync(join(tmpdir(),'pp-editor-'));t.after(()=>rmSync(root,{recursive:true,force:true}));const write=(p,v)=>writeFileSync(join(root,p),JSON.stringify(v,null,2));const read=p=>JSON.parse(readFileSync(join(root,p),'utf8'));mkdirSync(join(root,'content/editions'),{recursive:true});mkdirSync(join(root,'src/assets/editions/2027/logos'),{recursive:true});write('content/artists.json',[]);write('content/editions/2027.json',emptyEditionContent(2027));write('content/editions/2026.json',emptyEditionContent(2026));const settings={currentEdition:2027,editions:[{year:2026},{year:2027},{year:2028,fixture:true}],features:{cloudinary:true}};const store=createStore({root,settings});const save=(overrides={})=>store.edit({action:'save',year:2027,revision:store.state().revision,artistId:'test-artist',slug:'test-artist',create:true,record:sample,...overrides});return {root,write,read,store,save,settings};}
test('editor creates draft with a permanent identity, preserves other years, backs up both files',t=>{const {root,read,store,save,settings}=setup(t);const old=read('content/editions/2026.json');const s=save();assert.equal(s.registry[0].slug,'test-artist');assert.equal(s.records[2027].artists[0].status,'draft');assert.deepEqual(read('content/editions/2026.json'),old);assert.equal(s.editions.length,2);assert.ok(!s.records[2028]);const dirs=readdirSync(join(root,'.editor-backups'));assert.equal(dirs.length,1);assert.deepEqual(read(`.editor-backups/${dirs[0]}/artists.json`),[]);const input={editions:settings.editions,registry:s.registry,records:{2027:read('content/editions/2027.json'),2026:old}};assert.equal(createFestivalContent(input).profiles.length,0);assert.equal(createFestivalContent({...input,lab:true}).profiles[0].url,'/2027/bands/test-artist/');});
test('editor updates only intended fields and preserves unknown record metadata',t=>{const {save,read,write}=setup(t);save();const annual=read('content/editions/2027.json');annual.artists[0].custom='retain';write('content/editions/2027.json',annual);save({create:false,record:{...sample,name:'Updated'}});const a=read('content/editions/2027.json').artists[0];assert.equal(a.name,'Updated');assert.equal(a.custom,'retain');});
test('editor rejects invalid content, duplicate creation, immutable slugs and historical edits',t=>{const {save,store}=setup(t);assert.throws(()=>save({record:{...sample,description:''}}),/nonempty text/);assert.deepEqual(store.state().registry,[]);save();assert.throws(()=>save(),/already exists/);assert.throws(()=>save({create:false,slug:'changed'}),/cannot be changed/);assert.throws(()=>save({year:2026}),/read-only/);assert.throws(()=>save({create:false,record:{...sample,links:[{label:'x',url:'javascript:alert(1)'}]}}),/HTTPS/);assert.throws(()=>save({create:false,record:{...sample,logo:{path:'editions/2027/logos/missing.svg',width:10,height:10}}}),/does not exist/);});
test('external modifications trigger revision conflict and do not overwrite JSON',t=>{const {store,save,read,write}=setup(t);const old=store.state().revision;const d=read('content/editions/2027.json');d.news.push({custom:'external'});write('content/editions/2027.json',d);assert.throws(()=>save({revision:old}),/changed on disk/);assert.deepEqual(read('content/editions/2027.json'),d);});
test('deletion preserves registry and refuses associated performances',t=>{const {store,save,read,write}=setup(t);save();const d=read('content/editions/2027.json');d.performances.push({artistId:'test-artist'});write('content/editions/2027.json',d);const del=()=>store.edit({action:'delete',year:2027,artistId:'test-artist',revision:store.state().revision});assert.throws(del,/associated performances/);d.performances=[];write('content/editions/2027.json',d);const s=del();assert.equal(s.registry.length,1);assert.equal(s.records[2027].artists.length,0);save();assert.equal(store.state().registry.length,1);});
test('logo path and Cloudinary preview are scoped to real edition and no account is required for draft',t=>{const {root,store,save,settings}=setup(t);const path='editions/2027/logos/artist.svg';writeFileSync(join(root,'src/assets',path),'<svg xmlns="http://www.w3.org/2000/svg"/>');assert.equal(store.logoFile(2027,path),join(root,'src/assets',path));assert.throws(()=>store.logoFile(2027,'editions/2027/../2026/a.svg'),/Invalid/);const image={id:'2027/bands/test/photo',alt:'Photo',width:1600,height:900,fit:'preserve'};save({record:{...sample,image,logo:{path,width:10,height:10}}});assert.throws(()=>save({create:false,record:{...sample,image,status:'published'}}),/CLOUDINARY_CLOUD_NAME/);const configured=createStore({root,settings,cloudName:'example'});assert.match(configured.previewPhoto(2027,image),/^https:\/\/res.cloudinary.com\/example\/image\/upload\/c_limit,w_640/);assert.throws(()=>configured.previewPhoto(2027,{...image,id:'2026/bands/test/photo'}),/selected year/);});
test('HTTP editor exposes only local routes, requires same-origin token for mutation, and saves valid record',async t=>{const {store}=setup(t);const server=createEditorServer(store);await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));const base=`http://127.0.0.1:${server.address().port}`;const get=path=>fetch(base+path);assert.equal((await get('/')).status,200);assert.equal((await get('/editor.js')).status,200);assert.equal((await get('/content/artists.json')).status,404);assert.equal((await fetch(base+'/api/state',{headers:{Origin:'https://example.com'}})).status,403);const s=await (await get('/api/state')).json();const body={action:'save',year:2027,revision:s.revision,artistId:'test-artist',slug:'test-artist',create:true,record:sample};const post=(token,origin=base)=>fetch(base+'/api/edit',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','X-Editor-Token':token},body:JSON.stringify(body)});assert.equal((await post('bad')).status,403);assert.equal((await post(s.token,'https://example.com')).status,403);assert.equal((await post(s.token)).status,200);assert.equal(store.state().records[2027].artists.length,1);assert.equal((await post(s.token)).status,409);});

test('reorder saves all billing positions in one revision, preserving artist metadata, registry, other content and history',t=>{
  const {root,store,save,read,write}=setup(t);
  save({record:{...sample,billingOrder:50}});
  save({artistId:'second',slug:'second',record:{...sample,name:'Second',status:'published',billingOrder:10,unlisted:true}});
  save({artistId:'third',slug:'third',record:{...sample,name:'Third',billingOrder:10}});
  const annual=read('content/editions/2027.json');annual.artists[0].custom='keep';write('content/editions/2027.json',annual);
  const before=store.state(),history=read('content/editions/2026.json'),backups=readdirSync(join(root,'.editor-backups'));
  const ids=['third','test-artist','second'];
  const next=store.edit({action:'reorder',year:2027,revision:before.revision,artistIds:ids});
  assert.notEqual(next.revision,before.revision);
  assert.deepEqual(next.registry,before.registry);
  assert.deepEqual(read('content/editions/2026.json'),history);
  assert.deepEqual(read('content/editions/2027.json'),{...annual,artists:annual.artists.map(a=>({...a,billingOrder:ids.indexOf(a.artistId)+1}))});
  const created=readdirSync(join(root,'.editor-backups')).filter(d=>!backups.includes(d));assert.equal(created.length,1);
  assert.deepEqual(read(`.editor-backups/${created[0]}/2027.json`),annual);
});
test('reorder rejects duplicate, partial, unknown, stale or historical requests without modifying files',t=>{
  const {store,save,read}=setup(t);save();save({artistId:'second',slug:'second'});
  const s=store.state(),before=read('content/editions/2027.json');
  const request={action:'reorder',year:2027,revision:s.revision,artistIds:['second','test-artist']};
  for(const artistIds of [null,[],['second'],['second','second'],['second','unknown']])assert.throws(()=>store.edit({...request,artistIds}),/Reorder/);
  assert.throws(()=>store.edit({...request,revision:'stale'}),/changed on disk/);
  assert.throws(()=>store.edit({...request,year:2026}),/read-only/);
  assert.deepEqual(read('content/editions/2027.json'),before);assert.equal(store.state().revision,s.revision);
});
test('reorder HTTP uses the existing local authorization and revision checks',async t=>{
  const {store,save}=setup(t);save();save({artistId:'second',slug:'second'});
  const server=createEditorServer(store);await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));
  const base=`http://127.0.0.1:${server.address().port}`,s=await (await fetch(base+'/api/state')).json();
  const body={action:'reorder',year:2027,revision:s.revision,artistIds:['second','test-artist']};
  const post=token=>fetch(base+'/api/edit',{method:'POST',headers:{Origin:base,'Content-Type':'application/json','X-Editor-Token':token},body:JSON.stringify(body)});
  assert.equal((await post('bad')).status,403);assert.equal((await post(s.token)).status,200);assert.equal((await post(s.token)).status,409);
  assert.equal(store.state().records[2027].artists.find(a=>a.artistId==='second').billingOrder,1);
});

test('navigation defaults to visible, filters all edition menus, and leaves redirects and breadcrumbs intact',async t=>{
  const {root}=setup(t);
  const {loadNavigation,normalizeNavigation,navigationEnabled}=await import('../../config/festival/navigation-visibility.js');
  const {navigationFor,redirectsFor,editionBreadcrumbs}=await import('../../config/festival/navigation.js');
  const path=join(root,'content/navigation.json');
  const defaults=loadNavigation(path);assert.equal(Object.keys(defaults).length,10);assert.ok(Object.values(defaults).every(Boolean));
  writeFileSync(path,JSON.stringify({news:false,tickets:false}));const flags=loadNavigation(path);
  assert.equal(flags.alumni,true);assert.equal(flags.components,true);
  for(const year of [undefined,2026,2027]){
    const menu=navigationFor(year,2027,flags,{});assert.equal(menu.length,7);assert.ok(!menu.some(x=>['news','tickets'].includes(x.key)));assert.equal(menu.find(x=>x.key==='lineup').url,`/${year??2027}/lineup/`);
    assert.deepEqual(menu.find(x=>x.key==='alumni'),{key:'alumni',label:'Alumni',url:'/alumni/'});
    assert.deepEqual(navigationFor(year,2027,{...flags,alumni:false},{}),menu.filter(x=>x.key!=='alumni'));
  }
  assert.equal(navigationEnabled('alumni',flags),true);assert.equal(navigationEnabled('alumni',{...flags,alumni:false}),false);assert.ok(!redirectsFor(2027).some(([path])=>path.startsWith('/alumni/')));
  assert.equal(navigationEnabled('news',flags),false);assert.equal(redirectsFor(2027).find(([path])=>path==='/news/')[1],'/2027/news/');assert.equal(editionBreadcrumbs('/2027/news/a/',2027,'A')[1].url,'/2027/news/');
  assert.throws(()=>normalizeNavigation({news:'false'}),/boolean/);assert.throws(()=>normalizeNavigation({unknown:true}),/Unknown/);
});
test('navigation saves separately, backs up previous values, and rejects stale or malformed updates',t=>{
  const {root,read,store,save}=setup(t);save();const before=store.state();const nav=store.navigationState();const visibility={...nav.visibility,schedule:false,archive:false,alumni:false,components:false};
  const result=store.editNavigation({revision:nav.revision,visibility});assert.equal(result.visibility.schedule,false);assert.equal(result.visibility.archive,false);assert.equal(result.visibility.alumni,false);assert.equal(result.visibility.components,false);assert.deepEqual(read('content/navigation.json'),visibility);assert.deepEqual(store.state(),before);
  const backups=readdirSync(join(root,'.editor-backups')).map(dir=>join(root,'.editor-backups',dir,'navigation.json'));const prev=backups.find(path=>{try{readFileSync(path);return true;}catch{return false;}});assert.ok(prev);assert.deepEqual(JSON.parse(readFileSync(prev,'utf8')),nav.visibility);
  assert.throws(()=>store.editNavigation({revision:nav.revision,visibility}),/changed on disk/);assert.throws(()=>store.editNavigation({revision:result.revision,visibility:{schedule:true}}),/Every navigation switch/);assert.throws(()=>store.editNavigation({revision:result.revision,visibility:{...visibility,news:1}}),/boolean/);
  assert.deepEqual(read('content/navigation.json'),visibility);assert.equal(store.editNavigation({revision:result.revision,visibility}).revision,result.revision);
});
test('navigation HTTP routes enforce local token, origin and revisions',async t=>{
  const {store}=setup(t);const server=createEditorServer(store);await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));const base=`http://127.0.0.1:${server.address().port}`;
  for(const p of ['/navigation/','/navigation.js','/navigation.css'])assert.equal((await fetch(base+p)).status,200);
  const state=await (await fetch(base+'/api/navigation')).json();assert.ok(state.items.some(x=>x.key==='alumni'&&x.label==='Alumni'));assert.equal(state.visibility.alumni,true);const body={revision:state.revision,visibility:{...state.visibility,lineup:false,alumni:false}};const post=(token,origin=base)=>fetch(base+'/api/navigation',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','X-Editor-Token':token},body:JSON.stringify(body)});
  assert.equal((await post('invalid')).status,403);assert.equal((await post(state.token,'https://example.com')).status,403);const response=await post(state.token);assert.equal(response.status,200);const saved=await response.json();assert.equal(saved.visibility.lineup,false);assert.equal(saved.visibility.alumni,false);assert.equal((await post(state.token)).status,409);
});

test('photo lookup convention and metadata URL preserve public IDs, version and original dimensions',async()=>{
  const {matchingPhotoId,defaultPhotoAlt,photoInfoUrl,fetchPhotoDimensions}=await import('../../tools/editor/photo-metadata.js');
  assert.equal(matchingPhotoId(2027,'nevermore'),'2027/bands/nevermore/promo');
  assert.equal(matchingPhotoId(2027,'../nevermore'),'');
  assert.equal(defaultPhotoAlt(' Nevermore '),'Nevermore promotional photograph');
  assert.equal(defaultPhotoAlt(''),'');
  const url=photoInfoUrl('example',2027,'2027/bands/nevermore/promo 02','v1796093411');
  assert.equal(url,'https://res.cloudinary.com/example/image/upload/fl_getinfo/v1796093411/2027/bands/nevermore/promo%2002');
  for(const id of ['https://evil.test/foo','2026/bands/a/promo','2027/../promo','2027//promo','2027/\\foo','2027/a/./b'])assert.throws(()=>photoInfoUrl('example',2027,id),/valid asset path/);
  assert.throws(()=>photoInfoUrl('example/other',2027,'2027/a'),/not configured/);
  assert.throws(()=>photoInfoUrl('example',2027,'2027/a','123'),/version/);
  const result=await fetchPhotoDimensions(url,async(u,options)=>{assert.equal(u,url);assert.equal(options.redirect,'error');assert.equal(options.headers.Accept,'application/json');return Response.json({input:{width:3872,height:2592},output:{width:640,height:428}});});
  assert.deepEqual(result,{width:3872,height:2592});
  assert.equal(await fetchPhotoDimensions(url,async()=>new Response('',{status:404})),null);
  await assert.rejects(fetchPhotoDimensions(url,async()=>new Response('',{status:401})),/401/);
  await assert.rejects(fetchPhotoDimensions(url,async()=>Response.json({input:{width:0,height:100}})),/usable original dimensions/);
  await assert.rejects(fetchPhotoDimensions(url,async()=>Response.json({output:{width:100,height:100}})),/usable original dimensions/);
});
test('photo metadata lookup is optional, scoped to the configured Cloudinary account and never writes content',async t=>{
  const {root,settings}=setup(t);const calls=[];
  const store=createStore({root,settings,cloudName:'example',photoFetch:async url=>{calls.push(url);return url.endsWith('/missing')?new Response('',{status:404}):Response.json({input:{width:2400,height:1600}});}});
  const before=store.state(),id='2027/bands/test/promo';
  const found=await store.photoInfo(2027,{id});assert.deepEqual(found,{found:true,width:2400,height:1600,url:'https://res.cloudinary.com/example/image/upload/c_limit,w_640,f_auto,q_auto:eco/2027/bands/test/promo'});
  assert.deepEqual(await store.photoInfo(2027,{id:'2027/bands/test/missing'}),{found:false});
  await assert.rejects(store.photoInfo(2027,{id:'2026/bands/test/promo'}),/selected year/);
  await assert.rejects(store.photoInfo(2028,{id:'2028/bands/test/promo'}),/Unknown edition/);
  assert.equal(calls.length,2);assert.deepEqual(store.state(),before);
  await assert.rejects(createStore({root,settings}).photoInfo(2027,{id}),/not configured/);
});
test('photo-info HTTP endpoint requires the local token and returns metadata without changing revision',async t=>{
  const {root,settings}=setup(t);let calls=0;
  const store=createStore({root,settings,cloudName:'example',photoFetch:async()=>{calls++;return Response.json({input:{width:1234,height:987}});}});
  const server=createEditorServer(store);await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));
  const base=`http://127.0.0.1:${server.address().port}`,s=await(await fetch(base+'/api/state')).json();
  const post=(token,origin=base)=>fetch(base+'/api/photo-info',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','X-Editor-Token':token},body:JSON.stringify({year:2027,image:{id:'2027/bands/test/promo'}})});
  assert.equal((await post('bad')).status,403);assert.equal((await post(s.token,'https://example.com')).status,403);assert.equal(calls,0);
  assert.equal((await fetch(base+'/photo-metadata.js')).status,200);const res=await post(s.token);assert.equal(res.status,200);assert.equal((await res.json()).height,987);assert.equal(calls,1);assert.equal(store.state().revision,s.revision);
});

test('artist biographies opt into Markdown without changing stable identity or unrelated fields', t=>{
  const {save,read,write,settings}=setup(t);save();
  const file='content/editions/2027.json',before=read(file);before.artists[0].custom='keep';before.artists[0].biography=['Original *literal* text','Second paragraph'];write(file,before);
  let s=save({create:false,record:{name:'Renamed'}});assert.deepEqual(s.records[2027].artists[0].biography,before.artists[0].biography);
  const source='First **bold** paragraph.\n\n- Second';
  s=save({create:false,record:{biographyMarkdown:source}});const a=s.records[2027].artists[0];assert.equal(a.biographyMarkdown,source);assert.ok(!Object.hasOwn(a,'biography'));assert.equal(a.custom,'keep');assert.equal(a.artistId,'test-artist');assert.equal(s.registry[0].slug,'test-artist');
  const c=createFestivalContent({editions:settings.editions,registry:s.registry,records:{2027:read(file),2026:read('content/editions/2026.json')},lab:true});assert.equal(c.profiles[0].biographyMarkdown,source);assert.deepEqual(c.profiles[0].biography,[]);
  s=save({create:false,record:{biographyMarkdown:null,biography:['Plain again']}});assert.ok(!Object.hasOwn(s.records[2027].artists[0],'biographyMarkdown'));assert.deepEqual(s.records[2027].artists[0].biography,['Plain again']);
});
test('reject empty, non-text and oversized Markdown artist biographies without writing',t=>{
  const {save,read}=setup(t);save();const file='content/editions/2027.json',old=read(file);
  for(const value of ['', '   ', {},'a'.repeat(100001)]){assert.throws(()=>save({create:false,record:{biographyMarkdown:value}}),/Biography Markdown|biographyMarkdown/);assert.deepEqual(read(file),old);}
});

import { deflateSync } from 'node:zlib';
import { decodePhotoColor, photoColorUrl, fetchPhotoColor } from '../../tools/editor/photo-color.js';
function samplePng({type=2,depth=8,row=[0,52,59,82],palette,alpha,width=1,height=1}={}) {
  const header=Buffer.alloc(13);header.writeUInt32BE(width,0);header.writeUInt32BE(height,4);header[8]=depth;header[9]=type;
  const chunk=(name,data)=>{const out=Buffer.alloc(data.length+12);out.writeUInt32BE(data.length);out.write(name,4);Buffer.from(data).copy(out,8);let crc=0xffffffff;for(const byte of out.subarray(4,-4)){crc^=byte;for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}out.writeUInt32BE((crc^0xffffffff)>>>0,out.length-4);return out;};
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),...(palette?[chunk('PLTE',palette)]:[]),...(alpha?[chunk('tRNS',alpha)]:[]),chunk('IDAT',deflateSync(Buffer.from(row))),chunk('IEND',[])]);
}
test('local colour sampler decodes RGB, indexed, grayscale and RGBA one-pixel PNGs',async()=>{
  assert.equal(decodePhotoColor(samplePng()),'#343b52');
  assert.equal(decodePhotoColor(samplePng({type:3,depth:1,row:[0,128],palette:[1,2,3,4,5,6]})),'#040506');
  assert.equal(decodePhotoColor(samplePng({type:0,depth:4,row:[0,0x80]})),'#888888');
  assert.equal(decodePhotoColor(samplePng({type:6,row:[4,1,2,3,255]})),'#010203');
  assert.throws(()=>decodePhotoColor(samplePng({width:2})),/1×1/);
  assert.throws(()=>decodePhotoColor(samplePng({type:6,row:[0,1,2,3,0]})),/transparent/);
  assert.throws(()=>decodePhotoColor(Buffer.from('bad')),/PNG/);
  const url=photoColorUrl('demo',2027,'2027/bands/a photo/promo','v123');
  assert.equal(url,'https://res.cloudinary.com/demo/image/upload/w_1,h_1,e_blur:1400/f_png/v123/2027/bands/a%20photo/promo');
  assert.equal(await fetchPhotoColor(url,async(u,options)=>{assert.equal(u,url);assert.equal(options.redirect,'error');return new Response(samplePng());}),'#343b52');
  await assert.rejects(fetchPhotoColor(url,async()=>new Response('',{status:404})),/404/);
});
test('bulk colour fill saves only missing colours, preserves manual metadata, and reports individual failures',async t=>{
  const {root,settings,save,read,write}=setup(t);
  const image={id:'2027/bands/test/promo',alt:'Photo',width:1400,height:933,fit:'preserve'};
  save({record:{...sample,image}});
  const d=read('content/editions/2027.json'),registry=read('content/artists.json');
  for(const [id,extra] of [['manual',{placeholder:'#123456'}],['broken',{}]]){registry.push({id,slug:id});d.artists.push({...sample,artistId:id,name:id,image:{...image,id:`2027/bands/${id}/promo`,...extra}});}
  write('content/artists.json',registry);write('content/editions/2027.json',d);
  const urls=[];const store=createStore({root,settings,cloudName:'demo',photoFetch:async url=>{urls.push(url);return url.includes('/broken/')?new Response('',{status:404}):new Response(samplePng());}});
  const before=store.state();const result=await store.fillPhotoColors({year:2027,revision:before.revision});
  assert.equal(result.photoColors.updated,1);assert.equal(result.photoColors.failures[0].artistId,'broken');assert.equal(urls.length,2);
  const after=read('content/editions/2027.json');assert.deepEqual(after.artists[0].image,{...image,placeholder:'#343b52'});assert.equal(after.artists[1].image.placeholder,'#123456');assert.equal(after.artists[2].image.placeholder,undefined);
  assert.deepEqual(after.artists[0].biography,d.artists[0].biography);
  assert.equal(createFestivalContent({editions:settings.editions,registry:result.registry,records:{2027:after,2026:read('content/editions/2026.json')},lab:true}).profiles.find(a=>a.id==='test-artist').image.placeholder,'#343b52');
  await assert.rejects(store.fillPhotoColors({year:2027,revision:before.revision}),/changed on disk/);
  await assert.rejects(store.fillPhotoColors({year:2026,revision:result.revision}),/current edition/);
});
test('single photo metadata can include colour; sample failure does not discard dimensions',async t=>{
  const {root,settings}=setup(t);let fail=false;
  const store=createStore({root,settings,cloudName:'demo',photoFetch:async url=>url.includes('fl_getinfo')?Response.json({input:{width:1400,height:933}}):fail?new Response('',{status:404}):new Response(samplePng())});
  const image={id:'2027/bands/a/promo',includeColor:true};
  assert.equal((await store.photoInfo(2027,image)).placeholder,'#343b52');fail=true;
  const result=await store.photoInfo(2027,image);assert.equal(result.width,1400);assert.match(result.placeholderError,/404/);
});
test('invalid stored placeholder is rejected before writing annual content',t=>{
  const {save,store}=setup(t);const revision=store.state().revision;
  assert.throws(()=>save({record:{...sample,image:{id:'2027/bands/test/promo',alt:'Photo',width:1400,height:933,placeholder:'red;display:none'}}}),/six-digit hex/);
  assert.equal(store.state().revision,revision);
});
test('bulk extraction does not overwrite content changed during Cloudinary lookup',async t=>{
  const {root,settings,save,read,write}=setup(t);save({record:{...sample,image:{id:'2027/bands/test/promo',alt:'Photo',width:1400,height:933}}});
  const store=createStore({root,settings,cloudName:'demo',photoFetch:async()=>{const d=read('content/editions/2027.json');d.artists[0].name='Edited concurrently';write('content/editions/2027.json',d);return new Response(samplePng());}});
  await assert.rejects(store.fillPhotoColors({year:2027,revision:store.state().revision}),/changed during colour lookup/);
  assert.equal(read('content/editions/2027.json').artists[0].name,'Edited concurrently');assert.equal(read('content/editions/2027.json').artists[0].image.placeholder,undefined);
});
test('automatic backfill endpoint is authorized and idempotent after successful extraction',async t=>{
  const {root,settings,save}=setup(t);
  save({record:{...sample,image:{id:'2027/bands/test/promo',alt:'Photo',width:1400,height:933}}});
  let calls=0;
  const store=createStore({root,settings,cloudName:'demo',photoFetch:async()=>{calls++;return new Response(samplePng());}});
  const server=createEditorServer(store);await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));
  const base=`http://127.0.0.1:${server.address().port}`;
  const before=await(await fetch(base+'/api/state')).json();
  const post=(s,token=s.token)=>fetch(base+'/api/photo-colors',{method:'POST',headers:{Origin:base,'Content-Type':'application/json','X-Editor-Token':token},body:JSON.stringify({year:2027,revision:s.revision})});
  assert.equal((await post(before,'bad')).status,403);assert.equal(calls,0);
  const res=await post(before);assert.equal(res.status,200);const after=await res.json();assert.equal(after.photoColors.updated,1);assert.equal(after.records[2027].artists[0].image.placeholder,'#343b52');assert.equal(calls,1);
  const again=await(await post(after)).json();assert.equal(again.photoColors.updated,0);assert.equal(again.revision,after.revision);assert.equal(calls,1);
});

test('editor startup automatically persists distinct colours for existing photos and skips saved values on restart',async t=>{
  const {root,settings,read,write}=setup(t);
  const artists=Array.from({length:17},(_,i)=>({...sample,artistId:`band-${i}`,name:`Band ${i}`,billingOrder:i+1,image:{id:`2027/bands/band-${i}/promo`,alt:'Photo',width:1400,height:933}}));
  const annual={...emptyEditionContent(2027),artists};
  write('content/artists.json',artists.map(a=>({id:a.artistId,slug:a.artistId})));
  write('content/editions/2027.json',annual);
  let calls=0;const messages=[];const logger={log:m=>messages.push(m),warn:m=>messages.push(m)};
  const store=createStore({root,settings,cloudName:'demo',photoFetch:async url=>{
    calls++;const i=Number(url.match(/band-(\d+)/)[1]);return new Response(samplePng({row:[0,i,60,90]}));
  }});
  const first=await initializePhotoColors(store,logger);
  assert.equal(first.photoColors.updated,17);assert.equal(calls,17);
  const updated=read('content/editions/2027.json');
  assert.equal(new Set(updated.artists.map(a=>a.image.placeholder)).size,17);
  for(const a of updated.artists)delete a.image.placeholder;
  assert.deepEqual(updated,annual);
  assert.match(messages.join(' '),/17\/17 stored/);
  await initializePhotoColors(store,logger);assert.equal(calls,17);assert.match(messages.at(-1),/17\/17 already saved/);
});
test('editor startup reports failed individual lookups and does not block startup',async t=>{
  const {root,settings,save,read}=setup(t);
  save({record:{...sample,image:{id:'2027/bands/test/promo',alt:'Photo',width:1400,height:933}}});
  const messages=[];const logger={log:m=>messages.push(m),warn:m=>messages.push(m)};
  const store=createStore({root,settings,cloudName:'demo',photoFetch:async()=>new Response('',{status:404})});
  const result=await initializePhotoColors(store,logger);
  assert.equal(result.photoColors.updated,0);assert.equal(result.photoColors.failures.length,1);
  assert.match(messages.join(' '),/Test artist: Cloudinary colour request failed \(404\)/);
  assert.equal(read('content/editions/2027.json').artists[0].image.placeholder,undefined);
});
