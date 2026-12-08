import { test, expect } from '@playwright/test';
import { imageHtml } from '../../config/core/cloudinary.js';
import { readFileSync } from 'node:fs';
import { loadNavigation } from '../../config/festival/navigation-visibility.js';
import { navigationFor } from '../../config/festival/navigation.js';
test('navigation, stylesheet and SVG load',async({page})=>{
  const errors=[]; page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/dev/svg/');
  await expect(page.locator('img').first()).toHaveJSProperty('naturalWidth',200);
  await expect(page.locator('body')).toHaveCSS('margin-top','0px');
  await expect(page.locator('#optimized-fixture')).toHaveJSProperty('naturalWidth',100);
  await page.getByRole('link',{name:'Test lab'}).click();
  await expect(page).toHaveURL(/\/dev\/$/);
  await expect(page.getByRole('heading',{name:'Framework Test Lab'})).toBeVisible();
  expect(errors).toEqual([]);
});
test('normal navigation works without JavaScript',async({browser})=>{
  const context=await browser.newContext({javaScriptEnabled:false});
  const page=await context.newPage(); await page.goto('http://127.0.0.1:8080/2027/');
  const expected=navigationFor(2027,2027,loadNavigation(),{FRAMEWORK_MODE:'local'});
  const menu=page.getByRole('navigation',{name:'Primary'});
  await expect(menu.getByRole('link')).toHaveCount(expected.length);
  for(const item of expected) await expect(menu.getByRole('link',{name:item.label,exact:true})).toHaveAttribute('href',item.url);
  const next=expected.find(item=>item.key==='lineup')??expected.find(item=>item.key!=='home');
  if(next){await menu.getByRole('link',{name:next.label,exact:true}).click();await expect(page).toHaveURL(`http://127.0.0.1:8080${next.url}`);}
  else {await page.locator('.site-header__brand').click();await expect(page).toHaveURL('http://127.0.0.1:8080/2027/');}
  await context.close();
});
for(const [width,dpr,expected] of [[360,1,320],[360,2,640],[1366,1,640],[1366,2,1280]]) {
  test(`responsive image ${width}px DPR ${dpr}`,async({browser})=>{
    const context=await browser.newContext({viewport:{width,height:800},deviceScaleFactor:dpr});
    const page=await context.newPage();
    await page.goto('http://127.0.0.1:8080/dev/images/');
    const img=page.locator('#responsive-fixture');
    await expect.poll(()=>img.evaluate(i=>i.complete&&i.naturalWidth>0)).toBe(true);
    // Browsers may choose adjacent candidates based on implementation; check valid candidate and generous upper bound.
    const chosen=await img.evaluate(i=>Number(new URL(i.currentSrc).pathname.split('/').pop().split('.')[0]));
    expect([320,640,1280]).toContain(chosen);
    expect(chosen).toBeLessThanOrEqual(Math.min(1280,expected*2));
    expect(chosen).toBeGreaterThanOrEqual(expected/2);
    await context.close();
  });
}
test('lazy image loads when scrolled into view',async({page})=>{
  await page.goto('/dev/images/'); const img=page.locator('#lazy-fixture');
  await expect(img).toHaveAttribute('loading','lazy');
  await img.scrollIntoViewIfNeeded(); await expect.poll(()=>img.evaluate(i=>i.complete&&i.naturalWidth>0)).toBe(true);
});
test('reduced motion and bundled stylesheet are present',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  const response=await page.goto('/dev/transitions/'); expect(response.ok()).toBeTruthy();
  await expect(page.locator('link[rel="stylesheet"]')).toHaveCount(1);
  const cssUrl=await page.locator('link[rel="stylesheet"]').getAttribute('href');
  expect(cssUrl).toMatch(/^\/assets\/build\/main\.[a-f0-9]{16}\.css$/);
  const css=await (await page.request.get(cssUrl)).text();
  expect(css).toContain('@view-transition');
  expect(css).toContain('prefers-reduced-motion');
  expect(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
  await page.getByRole('link',{name:'Next document'}).click(); await expect(page).toHaveURL(/\/next\/$/);
});
test('optional live Cloudinary fixture',async({page})=>{
  test.skip(!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_TEST_PUBLIC_ID,'Set both Cloudinary variables to test live image delivery');
  await page.goto('/dev/images/'); const image=page.locator('.cloudinary-fixture');
  await expect.poll(()=>image.evaluate(i=>i.complete&&i.naturalWidth>0),{timeout:15000}).toBe(true);
  expect(await image.evaluate(i=>i.currentSrc)).toContain('res.cloudinary.com');
});

test('missing image requests fallback once and retains alt',async({page})=>{
  const requests=[]; page.on('request',r=>requests.push(r.url()));
  await page.goto('/dev/images/'); const image=page.locator('#fallback-fixture');
  await expect.poll(()=>image.evaluate(i=>i.complete&&i.naturalWidth>0)).toBe(true);
  await expect(image).toHaveAttribute('alt','Example of image fallback');
  await expect(image).not.toHaveAttribute('data-image-fallback',/.+/);
  expect(requests.filter(u=>u.includes('/image-fallback.')).length).toBe(1);
});

// Exercise actual shortcode-helper markup with browser image selection, without real Cloudinary traffic.
for(const width of [360,1366]) {
  test(`mock Cloudinary selects one responsive candidate at ${width}px`,async({page})=>{
    await page.setViewportSize({width,height:800});
    const requested=[];
    await page.route('https://res.cloudinary.com/**',async route=>{
      requested.push(route.request().url());
      const w=Number(route.request().url().match(/(?:^|,)w_(\d+)/)?.[1]||640);
      const fixture=w<=320?'320':w<=640?'640':'1280';
      await route.fulfill({status:200,contentType:'image/png',body:readFileSync(`test/fixtures/images/${fixture}.png`)});
    });
    const markup=imageHtml('mock','2027/test/photo','Mock photo',{preset:'artist',sizes:'(max-width: 600px) 80vw, 800px'});
    await page.setContent(`<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">${markup}`);
    const image=page.locator('img');
    await expect.poll(()=>image.evaluate(i=>i.complete&&i.naturalWidth>0)).toBe(true);
    const chosen=await image.evaluate(i=>i.currentSrc);
    const candidate=Number(chosen.match(/(?:^|,)w_(\d+)/)?.[1]);
    expect(requested).toEqual([chosen]);
    expect(candidate).toBeGreaterThanOrEqual(width===360?320:640);
    expect(candidate).toBeLessThanOrEqual(width===360?640:1280);
  });
}

test('festival data links lineup, profile and running order in the same edition', async({page})=>{
  await page.goto('/2027/lineup/');
  await expect(page.getByRole('link',{name:'Demo Aurora',exact:true})).toBeVisible();
  await expect(page.getByRole('link',{name:'Demo unlisted',exact:true})).toHaveCount(0);
  await page.getByRole('link',{name:'Demo Aurora',exact:true}).click();
  await expect(page).toHaveURL(/\/2027\/bands\/demo-aurora\/$/);
  await expect(page.getByRole('heading',{name:'Demo Aurora',exact:true})).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content',/noindex/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href','https://progpowerusa.com/2027/bands/demo-aurora/');
  await page.getByRole('link',{name:'Full festival schedule'}).click();
  await expect(page).toHaveURL(/\/2027\/schedule\/$/);
  await expect(page.getByRole('link',{name:'Demo Aurora',exact:true})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Schedule to be announced'})).toBeVisible();
});

test('returning artist and annual news retain their own edition data',async({page})=>{
  await page.goto('/2028/bands/demo-aurora/');
  await expect(page.getByText('A different fictional biography for the 2028 return appearance.')).toBeVisible();
  const news=page.getByRole('navigation',{name:'Primary'}).getByRole('link',{name:'News',exact:true});
  if(loadNavigation().news) await news.click();
  else {await expect(news).toHaveCount(0);await page.goto('/2028/news/');}
  await expect(page).toHaveURL(/\/2028\/news\/$/);
  await page.getByRole('link',{name:'Fictional announcement 2028'}).click();
  await expect(page).toHaveURL(/\/2028\/news\/demo-announcement\/$/);
  await expect(page.getByRole('heading',{name:'Fictional announcement 2028'})).toBeVisible();
});
