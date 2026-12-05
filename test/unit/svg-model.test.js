import test from 'node:test';
import assert from 'node:assert/strict';
import { geometry, spriteLocation, symbolId, toSymbol, validateSprite, renderSvg, rejectUnsafeSource, stripLegacySvgDoctype, removeMetadata, prepareInlineRoot } from '../../config/core/svg-model.js';
import { localReference } from '../../config/core/performance.js';
const e=(name,attributes={},children=[])=>({type:'element',name,attributes,children});
const root=(attributes,children=[])=>({type:'root',children:[e('svg',attributes,children)]});
test('viewBox takes priority, supports nonzero origins and fractional size',()=>{
  assert.deepEqual(geometry({viewBox:'-10, 2 123.4 45.6',width:'100%',height:'100%'}),{viewBox:'-10 2 123.4 45.6',width:123.4,height:45.6});
  assert.deepEqual(geometry({width:'80px',height:'20'}),{viewBox:'0 0 80 20',width:80,height:20});
  for(const attrs of [{viewBox:'0 0 0 50'},{width:'100%',height:'30'},{viewBox:'0 0 Infinity 30'},{viewBox:'0 0 40'}])assert.throws(()=>geometry(attrs));
});
test('sprite grouping follows paths, isolates editions and does not include posters',()=>{
  assert.deepEqual(spriteLocation('svg/sprite/icons/ticket.svg'),{group:'general',name:'icons/ticket',output:'svg/sprites/general.svg'});
  assert.equal(spriteLocation('editions/2027/logos/nevermore.svg').output,'editions/2027/sprites/artists.svg');
  assert.notEqual(spriteLocation('editions/2028/logos/nevermore.svg').output,spriteLocation('editions/2027/logos/nevermore.svg').output);
  assert.equal(spriteLocation('editions/2027/lineup.svg'),null);assert.equal(spriteLocation('svg/inline/map.svg'),null);
  assert.notEqual(symbolId('svg/sprite/a/b.svg'),symbolId('svg/sprite/a-b.svg'));
});
test('symbol conversion namespaces IDs, URL references, use and ARIA; preserves root styles',()=>{
  const build=key=>{const tree=root({viewBox:'-2 0 10 5',fill:'currentColor',id:'root'},[e('title',{id:'title'}),e('defs',{},[e('linearGradient',{id:'paint'}),e('clipPath',{id:'clip'})]),e('g',{'aria-labelledby':'title',fill:'url(#paint)','clip-path':'url("#clip")'},[e('use',{'xlink:href':'#clip'})])]);validateSprite(tree);const record=toSymbol(tree,key);return {record,tree};};
  const a=build('svg/sprite/a.svg'),b=build('svg/sprite/b.svg');
  const sym=a.tree.children[0];assert.equal(sym.name,'symbol');assert.equal(sym.attributes.viewBox,'-2 0 10 5');
  const g=sym.children[0];assert.equal(g.attributes.fill,'currentColor');
  const [title,defs,shape]=g.children;assert.equal(shape.attributes['aria-labelledby'],title.attributes.id);assert.equal(shape.attributes.fill,`url(#${defs.children[0].attributes.id})`);assert.equal(shape.children[0].attributes['xlink:href'],'#'+defs.children[1].attributes.id);
  assert.notEqual(title.attributes.id,b.tree.children[0].children[0].children[0].attributes.id);
});
test('reject unsafe or unsupported sprite input and broken references',()=>{
  for(const child of [e('script'),e('foreignObject'),e('image',{href:'https://x.test/a.png'}),e('path',{onclick:'alert(1)'}),e('path',{fill:'url(https://x.test/a)'}),e('use',{href:'other.svg#x'}),e('style')])assert.throws(()=>validateSprite(root({viewBox:'0 0 10 10'},[child])));
  assert.throws(()=>toSymbol(root({viewBox:'0 0 10 10'},[e('path',{id:'x'}),e('path',{id:'x'})]),'a'));
  assert.throws(()=>toSymbol(root({viewBox:'0 0 10 10'},[e('use',{href:'#missing'})]),'a'));
  assert.throws(()=>rejectUnsafeSource('<!DOCTYPE svg [<!ENTITY x SYSTEM "file:///etc/passwd">]>'));
  assert.equal(stripLegacySvgDoctype('<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd"><svg/>'),'<svg/>');
  assert.throws(()=>rejectUnsafeSource(stripLegacySvgDoctype('<!DOCTYPE svg SYSTEM "https://example.com/custom.dtd"><svg/>')));
});
test('metadata and editor attributes are removed from sprite source only',()=>{
  const tree=root({viewBox:'0 0 10 10','xmlns:inkscape':'urn:editor','inkscape:version':'1'},[e('metadata',{},[e('rdf:RDF')]),e('path',{d:'M0 0'})]);removeMetadata(tree);assert.equal(tree.children[0].children.length,1);assert.deepEqual(tree.children[0].attributes,{viewBox:'0 0 10 10'});
});
test('rendering preserves viewBox origin, scales proportionally, escapes markup and handles decorative mode',()=>{
  const r={viewBox:'-10 -5 100 50',width:100,height:50,url:'/assets/build/a.svg',id:'symbol',imageUrl:'/assets/build/b.svg'};
  const html=renderSvg(r,{label:'A < B "',width:200,className:'logo"'});
  assert.match(html,/width="200" height="100"/);assert.match(html,/aria-label="A &lt; B &quot;"/);assert.match(html,/class="logo&quot;"/);assert.match(html,/href="\/assets\/build\/a\.svg#symbol" x="-10" y="-5" width="100" height="50"/);
  assert.match(renderSvg(r),/aria-hidden="true"/);assert.doesNotMatch(renderSvg(r),/aria-label/);
  assert.match(renderSvg(r,{mode:'image',label:'A'}),/^<img .*alt="A">$/);
  assert.throws(()=>renderSvg(r,{width:'20" onclick="x'}));
  assert.throws(()=>renderSvg(r,{decorative:false}));
  assert.equal(localReference(r.url+'#symbol','index.html'),'assets/build/a.svg');
});

test('static inline root preserves geometry and namespaces IDs including Figma group names',()=>{
  const make=prefix=>{const tree=root({viewBox:'-10 -5 100 50',class:'source-logo',fill:'currentColor'},[e('defs',{},[e('linearGradient',{id:'paint'}),e('clipPath',{id:'clip'})]),e('g',{id:'Logo - Band',tabindex:'0',fill:'url(#paint)','clip-path':'url(#clip)'},[e('use',{href:'#clip'})])]);prepareInlineRoot(tree,prefix,{className:'lineup__logo',width:200,decorative:true});return tree.children[0];};
  const a=make('pp-one'),b=make('pp-two');
  assert.equal(a.attributes.viewBox,'-10 -5 100 50');assert.equal(a.attributes.width,'200');assert.equal(a.attributes.height,'100');assert.equal(a.attributes.class,'lineup__logo source-logo');assert.equal(a.attributes.fill,'currentColor');assert.equal(a.attributes['aria-hidden'],'true');
  const [defs,g]=a.children;assert.equal(g.attributes.tabindex,undefined);assert.equal(g.attributes.fill,`url(#${defs.children[0].attributes.id})`);assert.equal(g.children[0].attributes.href,'#'+defs.children[1].attributes.id);assert.notEqual(g.attributes.id,b.children[1].attributes.id);
});
test('static inline root exposes accessible label and refuses unresolved or unsafe references',()=>{
  const t=root({width:'100',height:'50',role:'presentation'},[e('path',{d:'M0 0'})]);prepareInlineRoot(t,'p',{label:'A & B'});assert.equal(t.children[0].attributes.role,'img');assert.equal(t.children[0].attributes['aria-label'],'A & B');
  for(const child of [e('use',{href:'#missing'}),e('script'),e('a',{href:'/x'}),e('image',{href:'javascript:alert(1)'}),e('style')])assert.throws(()=>prepareInlineRoot(root({viewBox:'0 0 10 10'},[child]),'p'));
});
test('static inline raster references are retained without treating them as fragment IDs',()=>{
  for(const href of ['https://example.com/art.png','data:image/png;base64,AAAA']) {
    const t=root({viewBox:'0 0 10 10'},[e('image',{href,width:'10',height:'10'})]);prepareInlineRoot(t,'p');assert.equal(t.children[0].children[0].attributes.href,href);
  }
});
