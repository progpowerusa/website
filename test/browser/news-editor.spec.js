import { test, expect } from '@playwright/test';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createStore } from '../../tools/editor/store.js';
import { createEditorServer } from '../../tools/editor/server.js';
import { emptyEditionContent } from '../../config/festival/content.js';
test('local news editor creates, previews, edits and deletes articles in disposable files',async({page})=>{
  const root=mkdtempSync(join(tmpdir(),'pp-news-browser-')),annual=join(root,'content/editions/2027.json');
  mkdirSync(join(root,'content/editions'),{recursive:true});writeFileSync(join(root,'content/artists.json'),'[]');writeFileSync(annual,JSON.stringify(emptyEditionContent(2027)));
  const store=createStore({root,settings:{currentEdition:2027,editions:[{year:2027}],features:{cloudinary:true}}});const server=createEditorServer(store);
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}`;const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
    await page.goto(base+'/');await page.getByRole('navigation',{name:'Content editors'}).getByRole('link',{name:'News'}).click();await expect(page).toHaveURL(base+'/news/');await expect(page.locator('#count')).toHaveText('(0)');
    await page.locator('#new').click();await page.locator('#title').fill('Editor News Test');await expect(page.locator('#articleId')).toHaveValue('editor-news-test');await page.locator('#description').fill('Test summary');await page.locator('#publishedAt').fill('2027-01-15');await page.locator('#body').fill('# Heading\n\n**Important** announcement.\n\n<script>not executable</script>');
    await page.locator('#bodyPreview').click();await expect(page.locator('#article-preview h2')).toHaveText('Heading');await expect(page.locator('#article-preview strong')).toHaveText('Important');await expect(page.locator('#article-preview script')).toHaveCount(0);
    await page.locator('#pinned').check();await page.locator('#save').click();await expect(page.locator('#message')).toContainText('Saved to local JSON');await expect(page.locator('#articleId')).toHaveAttribute('readonly','');await expect(page.locator('#preview')).toHaveAttribute('href','http://localhost:8080/2027/news/editor-news-test/');
    expect(JSON.parse(readFileSync(annual,'utf8')).news[0]).toMatchObject({id:'editor-news-test',status:'draft',pinned:true});
    await page.locator('#title').fill('Updated headline');await page.keyboard.press('Control+s');await expect(page.locator('#heading')).toHaveText('Updated headline');await expect(page.locator('#articleId')).toHaveValue('editor-news-test');
    await page.locator('#search').fill('no match');await expect(page.locator('#empty-list')).toHaveText('No matching articles.');await page.locator('#search').fill('');
    await page.locator('#status').selectOption('published');page.once('dialog',d=>d.accept());await page.locator('#save').click();await expect(page.locator('#list')).toContainText('published');
    await page.locator('#filter').selectOption('draft');await expect(page.locator('#empty-list')).toHaveText('No matching articles.');await page.locator('#filter').selectOption('all');
    page.once('dialog',d=>d.accept());await page.locator('#delete').click();await expect(page.locator('#count')).toHaveText('(0)');expect(store.state().records[2027].news).toEqual([]);expect(errors).toEqual([]);
  }finally{await page.goto('about:blank');await new Promise(r=>server.close(r));rmSync(root,{recursive:true,force:true});}
});


test('Markdown toolbar, live previews and Ctrl+S preserve independent SEO description',async({page})=>{
  const root=mkdtempSync(join(tmpdir(),'pp-news-toolbar-')),annual=join(root,'content/editions/2027.json');
  mkdirSync(join(root,'content/editions'),{recursive:true});writeFileSync(join(root,'content/artists.json'),'[]');writeFileSync(annual,JSON.stringify(emptyEditionContent(2027)));
  const store=createStore({root,settings:{currentEdition:2027,editions:[{year:2027}],features:{cloudinary:true}}});const server=createEditorServer(store);
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}`;const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
    await page.goto(base+'/news/');await page.locator('#new').click();await page.locator('#title').fill('Toolbar test');await page.locator('#description').fill('Plain SEO summary');
    await page.locator('#summary-details summary').click();await page.locator('#summaryMarkdown').fill('Summary');await page.locator('#summaryMarkdown').selectText();await page.locator('#summary-toolbar').getByRole('button',{name:'Bold (Ctrl+B)',exact:true}).click();
    await expect(page.locator('#summaryMarkdown')).toHaveValue('**Summary**');await expect(page.locator('#summary-preview strong')).toHaveText('Summary');
    await page.locator('#body').fill('Announcement');await page.locator('#body').selectText();await page.keyboard.press('Control+i');await expect(page.locator('#body')).toHaveValue('*Announcement*');await expect(page.locator('#article-preview em')).toHaveText('Announcement');
    await expect(page.locator('#dirty')).toHaveText('Unsaved changes');await page.keyboard.press('Control+s');await expect(page.locator('#message')).toContainText('Saved to local JSON');
    expect(JSON.parse(readFileSync(annual,'utf8')).news[0]).toMatchObject({description:'Plain SEO summary',summaryMarkdown:'**Summary**',markdown:'*Announcement*'});
    await page.locator('#format').selectOption('plain');await expect(page.locator('#body-toolbar')).toBeHidden();await page.locator('#format').selectOption('markdown');await expect(page.locator('#body-toolbar')).toBeVisible();
    await page.locator('#livePreview').uncheck();await page.locator('#body').fill('**Manual**');await page.locator('#bodyPreview').click();await expect(page.locator('#article-preview strong')).toHaveText('Manual');expect(errors).toEqual([]);
  }finally{await page.goto('about:blank');await new Promise(r=>server.close(r));rmSync(root,{recursive:true,force:true});}
});
