import { test, expect } from '@playwright/test';
for (const width of [390, 1280]) {
  test(`2027 framed cards at ${width}px`, async ({page}) => {
    await page.setViewportSize({width,height:900});
    await page.goto('/2027/lineup/');
    const cards=page.locator('.lineup__card');
    expect(await cards.count()).toBeGreaterThan(0);
    await expect(page.locator('svg.pp-frame-defs[aria-hidden="true"]')).toHaveCount(1);
    await expect(page.locator('svg.pp-frame-defs mask')).toHaveCount(15);
    await expect(page.locator('.lineup__card-frame[aria-hidden="true"]')).toHaveCount(await cards.count());
    const card=cards.first();
    const bounds=await card.boundingBox();
    expect(Math.abs(bounds.width/bounds.height-960/1045)).toBeLessThan(.015);
    await expect(card).toHaveAttribute('href', /\/2027\/bands\//);
    await expect(card).toHaveAttribute('aria-label', /\S/);
    await expect(card.locator('.lineup__card-footer .lineup__name')).toBeVisible();
    const photos=page.locator('.lineup__card img.lineup__photo');
    if(await photos.count()) await expect(photos.first()).toHaveCSS('object-fit','cover');
    await expect(card.locator('.lineup__card-frame')).toHaveCSS('pointer-events','none');
    await expect(card.locator('.pp-frame-layer')).toHaveCount(15);
    await expect(card.locator('.pp-frame-layer--rim-top')).toHaveCSS('mask-image', /pp4-rim-top/);
    const ids=await page.locator('.lineup svg [id]').evaluateAll(nodes=>nodes.map(n=>n.id));
    expect(new Set(ids).size).toBe(ids.length);
    await page.goto('/');
    await expect(page.locator('.lineup__card')).toHaveCount(0);
    await expect(page.locator('.pp-frame-defs')).toHaveCount(0);
    await page.goto('/2027/');
    await expect(page.locator('.lineup__card')).toHaveCount(0);
    await expect(page.locator('.pp-frame-defs')).toHaveCount(0);
  });
}
