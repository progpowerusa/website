import test from 'node:test';
import assert from 'node:assert/strict';
import { fingerprint, hashedAsset, resolveAsset } from '../../config/core/asset-utils.js';
import { measureAsset, localReference } from '../../config/core/performance.js';
import { imageHtml, cloudinaryUrl } from '../../config/core/cloudinary.js';
import { imageOptions } from '../../config/core/image-presets.js';

test('fingerprints are deterministic, change with bytes and reject unsafe paths',()=>{
  const a=hashedAsset('css/main.css','abc');
  assert.equal(a,`/assets/build/main.${fingerprint('abc')}.css`);
  assert.notEqual(a,hashedAsset('css/main.css','abcd'));
  assert.equal(a,hashedAsset('css/main.css',Buffer.from('abc')));
  assert.equal(resolveAsset(new Map([['css/main.css',a]]),'/assets/css/main.css'),a);
  assert.throws(()=>hashedAsset('../evil.css','abc'));
  assert.throws(()=>resolveAsset(new Map(),'css/main.css'));
});
test('performance report measures compression and resolves local URLs',()=>{
  const record=measureAsset('index.html',Buffer.from('hello '.repeat(1000)));
  assert.equal(record.raw,6000); assert.ok(record.brotli<record.raw);
  assert.equal(measureAsset('asset.woff2',Buffer.alloc(100)).brotli,100);
  assert.equal(localReference('../fonts/a.woff2','assets/build/main.x.css'),'assets/fonts/a.woff2');
  assert.equal(localReference('https://example.com/photo.png','index.html'),null);
});
test('image presets, quality overrides and preserved aspect ratio',()=>{
  const opts=imageOptions({preset:'artist',width:1200,height:800}); assert.equal(opts.width,1200); assert.equal(opts.eager,true);
  const html=imageHtml('demo','2027/bands/a','A band',{preset:'artist',width:1200,height:800,fit:'preserve',quality:'auto:eco',version:'v123',fallback:'/assets/build/fallback.abc.svg'});
  assert.match(html,/c_limit,w_640,f_auto,q_auto:eco\/v123\//);
  assert.match(html,/width="1200" height="800"/);
  assert.match(html,/data-image-fallback=/); assert.match(html,/--image-aspect:1200 \/ 800/);
  assert.doesNotMatch(html,/w_1600/);
  assert.doesNotMatch(html,/c_fill/);
  assert.throws(()=>imageOptions({preset:'unknown'}));
  assert.throws(()=>cloudinaryUrl('demo','a',100,100,{quality:'invalid'}));
  assert.throws(()=>imageHtml('demo','a','A',{width:100,height:100,placeholder:'red;display:none'}));
  assert.throws(()=>imageHtml('demo','a','A',{width:100,height:100,fallback:'https://evil.example/image'}));
});

import { siteCssEntry } from '../../config/core/css-entry.js';
import { readFileSync } from 'node:fs';
test('one CSS entry preserves module order, transition flag and duration',()=>{
  assert.equal(siteCssEntry({enabled:false,duration:300}),'@use "main";\n');
  assert.equal(siteCssEntry({enabled:true,duration:300}),'@use "main";\n@use "transitions";\n:root { --view-transition-duration: 300ms; }\n');
  assert.throws(()=>siteCssEntry({duration:'1; color:red'}));
  const head=readFileSync(new URL('../../src/_includes/partials/head.njk',import.meta.url),'utf8');
  assert.equal((head.match(/rel="stylesheet"/g)||[]).length,1);
  assert.match(head,/css\/main\.css/);
  assert.doesNotMatch(head,/transitions\.css|<style>/);
});
