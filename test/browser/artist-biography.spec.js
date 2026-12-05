import { test, expect } from '@playwright/test';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createStore } from '../../tools/editor/store.js';
import { createEditorServer } from '../../tools/editor/server.js';
import { emptyEditionContent } from '../../config/festival/content.js';

test('existing biography toolbar opts in to Markdown, previews and saves with Ctrl+S',async({page})=>{
  const root=mkdtempSync(join(tmpdir(),'pp-bio-browser-'));
  const annual=join(root,'content/editions/2027.json');
  mkdirSync(join(root,'content/editions'),{recursive:true});
  mkdirSync(join(root,'src/assets/editions/2027/logos'),{recursive:true});
  writeFileSync(join(root,'content/artists.json'),JSON.stringify([{id:'test-artist',slug:'test-artist'}]));
  const data=emptyEditionContent(2027);
  data.artists.push({artistId:'test-artist',name:'Test Artist',country:'Finland',genres:['Metal'],description:'SEO text',biography:['Original biography.','Second paragraph.'],billingOrder:1,status:'draft',links:[]});
  writeFileSync(annual,JSON.stringify(data));
  const store=createStore({root,settings:{currentEdition:2027,editions:[{year:2027}],features:{cloudinary:false}}});
  const server=createEditorServer(store);await new Promise(r=>server.listen(0,'127.0.0.1',r));
  try{
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.locator('#list button').first().click();
    await expect(page.locator('#biographyFormat')).toHaveValue('plain');
    await expect(page.locator('#biography-preview p')).toHaveCount(2);
    await expect(page.locator('#biography-toolbar')).toBeVisible();
    await page.locator('#biography').evaluate(el=>{el.focus();el.setSelectionRange(0,8);});
    await page.locator('#biography-toolbar [data-command="bold"]').click();
    await expect(page.locator('#biographyFormat')).toHaveValue('markdown');
    await expect(page.locator('#biography')).toHaveValue('**Original** biography.\n\nSecond paragraph.');
    await expect(page.locator('#biography-preview strong')).toHaveText('Original');
    await expect(page.locator('#dirty')).toHaveText('Unsaved changes');
    await page.keyboard.press('Control+s');
    await expect(page.locator('#message')).toContainText('Saved to local JSON');
    const saved=JSON.parse(readFileSync(annual,'utf8')).artists[0];
    expect(saved.biographyMarkdown).toBe('**Original** biography.\n\nSecond paragraph.');
    expect(saved.description).toBe('SEO text');expect(saved.artistId).toBe('test-artist');
    await expect(page.locator('#biographyFormat')).toHaveValue('markdown');
    await expect(page.locator('#biography-preview strong')).toHaveText('Original');
  }finally{await page.goto('about:blank');await new Promise(r=>server.close(r));rmSync(root,{recursive:true,force:true});}
});
