import { test, expect } from '@playwright/test';
test('SVG catalogue renders external symbol, inline and image without JavaScript',async({browser})=>{
  const context=await browser.newContext({javaScriptEnabled:false});const page=await context.newPage();
  try {
    await page.goto('http://127.0.0.1:8080/dev/svg-library/');
    const use=page.locator('#sprite-mode svg use');await expect(use).toHaveAttribute('href',/\/assets\/build\/svg\/lab\/sprite\.[a-f0-9]{16}\.svg#s-/);
    const href=await use.getAttribute('href');const response=await context.request.get(new URL(href,'http://127.0.0.1:8080').href.split('#')[0]);expect(response.ok()).toBeTruthy();expect(await response.text()).toContain(`id="${href.split('#')[1]}"`);
    await expect.poll(()=>use.evaluate(node=>{try{return node.getBBox().width;}catch{return 0;}})).toBeGreaterThan(0);
    await expect(page.locator('#inline-mode svg')).toHaveAttribute('viewBox','-10 -5 100 50');await expect(page.locator('#inline-mode #clip')).toHaveCount(1);
    await expect.poll(()=>page.locator('#image-mode img').evaluate(i=>i.complete&&i.naturalWidth>0)).toBeTruthy();
  }finally{await context.close();}
});
