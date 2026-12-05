import { test, expect } from '@playwright/test';
import { existsSync } from 'node:fs';
import settings from '../../src/_data/settings.js';

for (const width of [390, 1280]) {
  test(`home and lineup share artist destinations at ${width}px`, async ({page}) => {
    const year = settings().currentEdition;
    const hasPoster = existsSync(`src/assets/editions/${year}/lineup.svg`);
    await page.setViewportSize({width, height: 900});
    const destinations = () => page.locator('.lineup__artists .lineup__artist > a').evaluateAll(links => links.map(link => link.getAttribute('href')));
    await page.goto(`/${year}/lineup/`);
    await expect(page.locator('.lineup__poster')).toHaveCount(0);
    await expect(page.locator('.lineup--has-poster')).toHaveCount(0);
    const expected = await destinations();
    // Every rendered logo must be native markup; missing logo assets can fall back to text.
    await expect(page.locator('img.lineup__logo, .lineup__logo use[href^="/assets/"], .lineup__logo use[href$=".svg"]')).toHaveCount(0);
    const ids = await page.locator('.lineup__logo [id]').evaluateAll(nodes => nodes.map(node => node.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const url of ['/', `/${year}/`]) {
      await page.goto(url);
      await expect(page.locator('.lineup')).toHaveCount(1);
      expect(await destinations()).toEqual(expected);
      if (hasPoster) {
        await expect(page.locator('.lineup__poster')).toHaveCount(1);
        if (width >= 768) await expect(page.locator('.lineup__poster')).toBeVisible();
        else await expect(page.locator('.lineup__poster')).toBeHidden();
        const svgLinks = await page.locator('.lineup__poster-link').evaluateAll(links => links.map(link => link.getAttribute('href')));
        for (const href of svgLinks) expect(expected).toContain(href);
      } else {
        await expect(page.locator('.lineup__poster')).toHaveCount(0);
      }
      if (expected.length) await expect(page.locator('.lineup__artists')).toBeVisible();
    }
  });
}
