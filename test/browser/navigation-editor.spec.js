import { test, expect } from '@playwright/test';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createStore } from '../../tools/editor/store.js';
import { createEditorServer } from '../../tools/editor/server.js';
import { emptyEditionContent } from '../../config/festival/content.js';

test('navigation editor toggles, saves, reloads and discards independently of artist records',async({page})=>{
  const root=mkdtempSync(join(tmpdir(),'pp-navigation-browser-'));
  mkdirSync(join(root,'content/editions'),{recursive:true});
  writeFileSync(join(root,'content/artists.json'),'[]');
  writeFileSync(join(root,'content/editions/2027.json'),JSON.stringify(emptyEditionContent(2027)));
  const store=createStore({root,settings:{currentEdition:2027,editions:[{year:2027}],features:{cloudinary:true}}});
  const server=createEditorServer(store);await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const url=`http://127.0.0.1:${server.address().port}/navigation/`;
  try{
    await page.goto(url);const schedule=page.getByRole('switch',{name:'Schedule',exact:true}),news=page.getByRole('switch',{name:'News',exact:true}),alumni=page.getByRole('switch',{name:'Alumni',exact:true});
    await expect(schedule).toBeChecked();await expect(alumni).toBeChecked();await alumni.uncheck();await schedule.uncheck();await expect(page.locator('#dirty')).toHaveText('Unsaved changes');await page.getByRole('button',{name:'Save navigation'}).click();await expect(page.locator('#message')).toContainText('Navigation saved');
    const saved=JSON.parse(readFileSync(join(root,'content/navigation.json'),'utf8'));expect(saved.schedule).toBe(false);expect(saved.alumni).toBe(false);
    await page.reload();await expect(alumni).not.toBeChecked();await expect(schedule).not.toBeChecked();await news.uncheck();await page.getByRole('button',{name:'Discard changes'}).click();await expect(news).toBeChecked();await expect(schedule).not.toBeChecked();await expect(alumni).not.toBeChecked();
  }finally{await page.goto('about:blank');await new Promise(r=>server.close(r));rmSync(root,{recursive:true,force:true});}
});
