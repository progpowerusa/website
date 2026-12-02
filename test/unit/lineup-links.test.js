import test from 'node:test';
import assert from 'node:assert/strict';
import { linkLineupTree } from '../../config/festival/lineup-links.js';
const e=(name,attributes={},children=[])=>({type:'element',name,attributes,children});
function fixture() {
  const nevermore=e('g',{id:'Logo - Nevermore',transform:'translate(5 10)'},[e('path',{d:'M0 0H10V10Z'})]);
  const eluveitie=e('g',{id:'Logo - Eluveitie'},[e('path',{fill:'url(#paint)'})]);
  const unknown=e('g',{id:'Logo - Unknown'});
  const layout=e('g',{id:'Band Layout'},[nevermore,eluveitie,unknown]);
  const svg=e('svg',{viewBox:'0 0 100 100',role:'img','aria-hidden':'true'},[e('defs',{},[e('linearGradient',{id:'paint'})]),layout]);
  return {root:{type:'root',children:[svg]},svg,layout,nevermore,eluveitie,unknown};
}
const artists=[{id:'nevermore',name:'Nevermore',slug:'nevermore',url:'/2027/bands/nevermore/'},{id:'eluveitie',name:'Eluveitie',slug:'eluveitie',url:'/2027/bands/eluveitie/'}];
test('links use canonical URLs and accessible names without changing Figma artwork or order',()=>{
  const f=fixture(),warnings=[];
  assert.equal(linkLineupTree(f.root,artists,2027,{warn:w=>warnings.push(w)}),2);
  assert.equal(f.svg.attributes.role,'group'); assert.equal(f.svg.attributes['aria-hidden'],undefined);
  const [a,b,c]=f.layout.children;
  assert.equal(a.name,'a');assert.equal(a.attributes.href,artists[0].url);assert.equal(a.attributes['aria-label'],artists[0].name);assert.equal(a.attributes.tabindex,'0');
  assert.equal(a.children[0].children[0].value,'Nevermore');assert.equal(a.children[1],f.nevermore);assert.equal(f.nevermore.attributes.transform,'translate(5 10)');
  assert.equal(b.attributes.href,artists[1].url);assert.equal(b.children[1],f.eluveitie);assert.equal(c,f.unknown);assert.equal(warnings.length,1);
});
test('uses current URL from artist record rather than deriving one from the SVG label',()=>{
  const f=fixture();const renamed={...artists[0],url:'/2027/bands/new-slug/'};
  linkLineupTree(f.root,[renamed,artists[1]],2027,{warn(){}});
  assert.equal(f.layout.children[0].attributes.href,renamed.url);
});
test('does not make unknown or ambiguous artists into links',()=>{
  const f=fixture(),warnings=[];
  const count=linkLineupTree(f.root,[...artists,{id:'another',slug:'another',name:'Nevermore',url:'/2027/bands/another/'}],2027,{warn:w=>warnings.push(w)});
  assert.equal(count,1);assert.equal(f.layout.children[0].name,'g');assert.ok(warnings.some(w=>w.includes('ambiguous')));
});
test('rejects prelinked or animated input and a poster with no matching artists',()=>{
  const f=fixture();f.layout.children.push(e('a',{href:'https://example.com'}));assert.throws(()=>linkLineupTree(f.root,artists,2027),/static/);
  assert.throws(()=>linkLineupTree(fixture().root,[],2027,{warn(){}}),/No poster logos matched/);
});
