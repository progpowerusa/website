import test from 'node:test';
import assert from 'node:assert/strict';
import { makeSymbol, buildSvgLibrary, inlineSvg } from '../../config/core/svg-assets.js';
import { hashedAsset } from '../../config/core/asset-utils.js';
const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-10 -5 100 50" fill="currentColor"><defs><linearGradient id="paint"><stop offset="0" stop-color="white"/></linearGradient></defs><path d="M-10 -5H90V45H-10Z" fill="url(#paint)"/></svg>';
const item=(key,source=svg)=>[key,{source,url:hashedAsset(key,source)}];
const library=async (entries)=>{const output=new Map(),warnings=[];const lib=await buildSvgLibrary(new Map(entries),async(key,data)=>{output.set(key,data);return hashedAsset(key,data);},{warn:w=>warnings.push(w)});return {lib,output,warnings};};
test('SVGO parses real SVG and converts Illustrator class styles to scoped presentation attributes',()=>{
  const source='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><style>.st0{fill:#fff}</style><path class="st0" d="M0 0H10V10Z"/><path class="st0" d="M0 1H5V5Z"/></svg>';
  const {markup,id}=makeSymbol(source,'svg/sprite/icons/a.svg');assert.match(markup,new RegExp(`<symbol[^>]*id="${id}"`));assert.doesNotMatch(markup,/<style/);assert.match(markup,/fill="(?:#fff|#ffffff|white)"/i);
});
test('separate cached sprites are deterministic and changing one year does not invalidate others',async()=>{
  const entries=[item('svg/sprite/icons/ticket.svg'),item('editions/2027/logos/a.svg'),item('editions/2027/logos/b.svg'),item('editions/2028/logos/a.svg'),item('editions/2027/lineup.svg')];
  const a=await library(entries),b=await library(entries.slice().reverse());assert.equal(a.output.size,3);assert.deepEqual(a.output,b.output);assert.equal(a.warnings.length,0);
  const c=await library(entries.map(([key,v])=>key==='editions/2027/logos/a.svg'?item(key,svg.replace('white','red')):[key,v]));
  assert.equal(a.output.get('svg/sprites/general.svg'),c.output.get('svg/sprites/general.svg'));assert.equal(a.output.get('editions/2028/sprites/artists.svg'),c.output.get('editions/2028/sprites/artists.svg'));assert.notEqual(a.output.get('editions/2027/sprites/artists.svg'),c.output.get('editions/2027/sprites/artists.svg'));
  const r=a.lib.catalog();assert.equal(r.length,4);assert.notEqual(r[0].id,r[1].id);assert.match(a.lib.svg('icons/ticket',{label:'Tickets',mode:'sprite'}),/<use href="\/assets\/build\/svg\/sprites\/general\.[a-f0-9]{16}\.svg#/);
  assert.match(a.lib.artist({name:'Band A',logo:{path:'editions/2027/logos/a.svg'}},{mode:'sprite'}),/\/2027\/sprites\/artists\./);
  assert.equal(a.lib.artist({name:'No logo'}),'No logo');assert.equal(a.lib.artist({name:'No logo'},{decorative:true}),'');
});
test('artwork unsupported by sprites can still render inline with a raster image',async()=>{
  const key='editions/2027/logos/a.svg';const {lib,output,warnings}=await library([item(key,'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><image href="https://example.com/a.png" width="10" height="10"/></svg>')]);assert.equal(output.size,0);assert.equal(warnings.length,1);assert.match(lib.artist({name:'Band',logo:{path:key}}),/<svg[^>]*aria-label="Band"[^>]*>.*<image/);assert.match(lib.artist({name:'Band',logo:{path:key}},{mode:'image'}),/<img .*alt="Band"/);assert.ok(lib.catalog()[0].error);
});
test('complex trusted inline artwork preserves original IDs and links, rejects scripts and handlers',()=>{
  const source='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><a href="/2027/bands/a/"><path id="poster-path" d="M0 0H10V10Z"/></a></svg>';
  const result=inlineSvg(source,{className:'lineup__poster',label:'Lineup'});assert.match(result,/id="poster-path"/);assert.match(result,/href="\/2027\/bands\/a\/"/);assert.match(result,/class="lineup__poster"/);assert.throws(()=>inlineSvg(source.replace('<a ','<a onclick="alert(1)" ')));assert.throws(()=>inlineSvg(source.replace('</svg>','<script>alert(1)</script></svg>')));
});

test('all standard helpers default to actual inline artwork and repeated instances get unique IDs',async()=>{
  const key='editions/2027/logos/a.svg',general='svg/sprite/icons/ticket.svg';
  const {lib}=await library([item(key),item(general)]);
  const artist={name:'Band A',logo:{path:key}};
  const one=lib.artist(artist,{decorative:true,className:'lineup__logo',width:200});
  const two=lib.artist(artist,{label:'Band A'});
  const three=lib.byKey(key);const four=lib.svg('icons/ticket',{label:'Ticket'});
  const ids=new Set();
  for(const html of [one,two,three,four]) {
    assert.match(html,/^<svg\b/);assert.match(html,/<path\b/);assert.doesNotMatch(html,/<use[^>]*href="\/assets\//);
    const id=html.match(/<linearGradient[^>]*id="([^"]+)"/)[1];
    assert.ok(!ids.has(id));ids.add(id);assert.ok(html.includes(`url(#${id})`));
  }
  assert.match(one,/class="lineup__logo"/);assert.match(one,/width="200"/);assert.match(one,/height="100"/);assert.match(one,/aria-hidden="true"/);assert.doesNotMatch(one,/aria-label=/);
  assert.match(two,/aria-label="Band A"/);
});
test('unsafe static inline artist artwork keeps text fallback without returning an external image',async()=>{
  const key='editions/2027/logos/unsafe.svg';const {lib,warnings}=await library([item(key,svg.replace('</svg>','<script>alert(1)</script></svg>'))]);
  assert.equal(lib.artist({name:'Band & Name',logo:{path:key}}),'Band &amp; Name');
  assert.equal(lib.artist({name:'Band',logo:{path:key}},{decorative:true}),'');
  assert.ok(warnings.some(w=>w.includes('SVG inline unavailable')));
});
test('Illustrator styles become inline presentation attributes in the default mode',async()=>{
  const key='editions/2027/logos/styled.svg';const {lib}=await library([item(key,'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><style>.st0{fill:#fff}</style><g id="Band Layout"><path class="st0" d="M0 0H10V10Z"/></g></svg>')]);
  const html=lib.byKey(key,{label:'Styled'});assert.match(html,/<path[^>]*fill="(?:#fff|#ffffff|white)"/i);assert.doesNotMatch(html,/<style|id="Band Layout"/);
});
