import { test, expect } from '@playwright/test';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createStore } from '../../tools/editor/store.js';
import { createEditorServer } from '../../tools/editor/server.js';
import { emptyEditionContent } from '../../config/festival/content.js';

// A single opaque PNG pixel. The network request is mocked on the local server.
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGMwsQ4CAAFoAMIjr185AAAAAElFTkSuQmCC','base64');
test('opening Artists fills missing stored colours automatically and reload skips saved colours',async({page})=>{
  const root=mkdtempSync(join(tmpdir(),'pp-auto-color-'));
  mkdirSync(join(root,'content/editions'),{recursive:true});mkdirSync(join(root,'src/assets/editions/2027/logos'),{recursive:true});
  const image={id:'2027/bands/test/promo',alt:'Photo',width:1400,height:933};
  const baseArtist={artistId:'test',name:'Test',country:'Finland',genres:['Metal'],description:'Test artist.',biography:['Test biography.'],billingOrder:1,status:'draft',links:[],image};
  writeFileSync(join(root,'content/artists.json'),JSON.stringify([{id:'test',slug:'test'},{id:'manual',slug:'manual'}]));
  writeFileSync(join(root,'content/editions/2027.json'),JSON.stringify({...emptyEditionContent(2027),artists:[baseArtist,{...baseArtist,artistId:'manual',name:'Manual',billingOrder:2,image:{...image,id:'2027/bands/manual/promo',placeholder:'#123456'}}]}));
  let requests=0;
  const store=createStore({root,settings:{currentEdition:2027,editions:[{year:2027}],features:{cloudinary:true}},cloudName:'example',photoFetch:async url=>{requests++;return new Response(png);}});
  const server=createEditorServer(store);await new Promise(r=>server.listen(0,'127.0.0.1',r));
  await page.route('https://res.cloudinary.com/**',r=>r.fulfill({contentType:'image/png',body:png}));
  try{
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await expect(page.locator('#photoColorsStatus')).toContainText('1 photo colours saved automatically');
    await expect(page.locator('#new')).toBeEnabled();
    expect(store.state().records[2027].artists.map(a=>a.image.placeholder)).toEqual(['#343b52','#123456']);expect(requests).toBe(1);
    await page.locator('[data-artist-id="test"] button').click();
    await expect(page.locator('#photoImage')).toBeVisible();await expect(page.locator('#photoPlaceholder')).toHaveValue('#343b52');
    await page.reload();await expect(page.locator('#new')).toBeEnabled();expect(requests).toBe(1);
  }finally{await page.goto('about:blank');await new Promise(r=>server.close(r));rmSync(root,{recursive:true,force:true});}
});
