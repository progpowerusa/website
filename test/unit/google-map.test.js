import test from 'node:test';
import assert from 'node:assert/strict';
import { googleMapHtml, googleMapEmbedUrl } from '../../config/core/widgets/google-map.js';
import shortcodes from '../../config/core/shortcodes.js';

const sample = 'https://www.google.com/maps/embed?pb=!1m2!2m1&hl=en'; // synthetic URL, not a real map

test('default map emits a titled responsive lazy iframe without a script or key', () => {
  const html = googleMapHtml(sample,'Festival venue');
  assert.match(html,/class="google-map"/);
  assert.match(html,/src="https:\/\/www.google.com\/maps\/embed\?pb=!1m2!2m1&amp;hl=en"/);
  assert.match(html,/title="Festival venue"/);
  assert.match(html,/height="360"/);
  assert.match(html,/width:100%/);
  assert.match(html,/loading="lazy"/);
  assert.match(html,/referrerpolicy="strict-origin-when-cross-origin" allowfullscreen/);
  assert.doesNotMatch(html,/<script|key=|google-map__link/);
});
test('options supply height, classes, eager mode and encoded direct map link', () => {
  const html = googleMapHtml(sample,'A & B',{height:450,className:'venue-map',query:'A & B, Atlanta',eager:true});
  assert.match(html,/class="google-map venue-map"/);
  assert.match(html,/height="450"/);
  assert.match(html,/loading="eager"/);
  assert.match(html,/title="A &amp; B"/);
  assert.match(html,/href="https:\/\/www.google.com\/maps\/search\/\?api=1&amp;query=A\+%26\+B%2C\+Atlanta"/);
  assert.match(html,/Open A &amp; B in Google Maps/);
});
test('invalid or non-embed URLs are rejected', () => {
  assert.equal(googleMapEmbedUrl(sample),sample);
  for (const value of [null,'','https://maps.app.goo.gl/a','http://www.google.com/maps/embed?pb=x','https://www.google.com.evil.test/maps/embed?pb=x','https://evil.test/maps/embed?pb=x','https://evil.test@www.google.com/maps/embed?pb=x','https://www.google.com:999/maps/embed?pb=x','https://www.google.com/maps/search/?pb=x','https://www.google.com/maps/embed','https://www.google.com/maps/embed?pb=...','javascript:alert(1)',`<iframe src="${sample}"></iframe>`]) {
    assert.throws(()=>googleMapHtml(value,'Map'),/googleMap requires/);
  }
});
test('attribute and text values are escaped and options validated', () => {
  const html = googleMapHtml(sample,'"<script>"',{className:'x" onclick="bad',query:'<test>'});
  assert.match(html,/title="&quot;&lt;script&gt;&quot;"/);
  assert.doesNotMatch(html,/<script| onclick="/);
  for (const height of [0,199,4001,'300',300.5]) assert.throws(()=>googleMapHtml(sample,'Map',{height}),/height/);
  assert.throws(()=>googleMapHtml(sample,' '),/title/);
  assert.throws(()=>googleMapHtml(sample,'Map',null),/options/);
  assert.throws(()=>googleMapHtml(sample,'Map',{eager:'false'}),/options/);
});
test('registration adds googleMap without removing existing image shortcodes and filters', () => {
  const codes = new Map(), filters = new Map();
  shortcodes({addShortcode:(k,v)=>codes.set(k,v),addFilter:(k,v)=>filters.set(k,v)}, () => '/assets/build/fallback.svg');
  assert.equal(codes.get('googleMap')(sample,'Venue'),googleMapHtml(sample,'Venue'));
  assert.equal(typeof codes.get('cloudinaryImage'),'function');
  assert.equal(typeof filters.get('cloudinarySocial'),'function');
});


test('address embed accepts a real venue query while rejecting non-embed URLs', () => {
  const url = 'https://www.google.com/maps?q=Center+Stage%2C+1374+West+Peachtree+Street+NW%2C+Atlanta%2C+GA+30309&output=embed';
  assert.equal(googleMapEmbedUrl(url),url);
  assert.match(googleMapHtml(url,'Center Stage Atlanta'),/loading="lazy"/);
  for (const invalid of ['https://www.google.com/maps?q=Atlanta','https://www.google.com/maps?q=Atlanta&output=html','https://www.google.com/maps?output=embed','https://www.google.com/maps?q=Atlanta&q=Other&output=embed','https://www.google.com/maps?q=Atlanta&output=embed&output=html']) assert.throws(()=>googleMapEmbedUrl(invalid),/googleMap requires/);
});

test('component lab invokes the registered map shortcode with the venue address', async () => {
  const {readFileSync} = await import('node:fs');
  const page = readFileSync(new URL('../../src/dev/components/index.njk',import.meta.url),'utf8');
  const call = page.match(/\{% googleMap "([^"]+)", "([^"]+)", \{ height: (\d+), query: "([^"]+)", className: "([^"]+)" \} %\}/);
  assert.ok(call);
  const codes = new Map();
  shortcodes({addShortcode:(k,v)=>codes.set(k,v),addFilter:()=>{}},()=>'/fallback.svg');
  const html = codes.get('googleMap')(call[1],call[2],{height:Number(call[3]),query:call[4],className:call[5]});
  assert.match(html,/height="450"/);
  assert.match(html,/title="Center Stage Atlanta"/);
  assert.match(html,/google-map__link/);
  assert.match(html,/loading="lazy"/);
});
