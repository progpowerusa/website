import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchingLogoPath, svgDimensions } from '../../tools/editor/logo-dimensions.js';

test('logo lookup uses the annual edition and permanent slug',()=>{
  assert.equal(matchingLogoPath(2027,'advent-horizon'),'editions/2027/logos/advent-horizon.svg');
  assert.equal(matchingLogoPath(2028,'advent-horizon'),'editions/2028/logos/advent-horizon.svg');
});
test('invalid or incomplete slugs cannot produce an asset path',()=>{
  for(const slug of ['', '../nevermore', 'Nevermore', 'a/b', 'a b', 'a--b', 'a.svg', null]) assert.equal(matchingLogoPath(2027,slug),'');
  for(const year of [null,'2027',2027.5,0]) assert.equal(matchingLogoPath(year,'nevermore'),'');
});
const root=attrs=>({localName:'svg',namespaceURI:'http://www.w3.org/2000/svg',getAttribute:k=>attrs[k]??null});
test('logo dimensions preserve explicit width/height and use viewBox for Illustrator exports',()=>{
  assert.deepEqual(svgDimensions(root({width:'800px',height:'200'})),{width:800,height:200});
  assert.deepEqual(svgDimensions(root({width:'100%',height:'100%',viewBox:'0 0 640 160'})),{width:640,height:160});
  assert.deepEqual(svgDimensions(root({viewBox:'10 20 800.4 200.3'})),{width:800,height:200});
  assert.throws(()=>svgDimensions(root({width:'100%',height:'100%'})),/No usable SVG/);
});
