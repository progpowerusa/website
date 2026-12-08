import { readFileSync, writeFileSync, mkdirSync, existsSync, realpathSync, statSync } from 'node:fs';
import { join, resolve, relative, isAbsolute } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { createFestivalContent } from '../../config/festival/content.js';
import { navigationItems, normalizeNavigation, readNavigationRaw, parseNavigation } from '../../config/festival/navigation-visibility.js';
import { photoInfoUrl, fetchPhotoDimensions } from './photo-metadata.js';
import { photoColorUrl, fetchPhotoColor } from './photo-color.js';
import { cloudinaryUrl } from '../../config/core/cloudinary.js';

import { EditorError, assert, json, atomic } from './local-files.js';
import { createAlumniStore } from './alumni-store.js';
export { EditorError } from './local-files.js';
const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const read = path => JSON.parse(readFileSync(path,'utf8'));
const fields = ['name','country','genres','description','biography','biographyMarkdown','billingOrder','status','unlisted','noindex','logo','image','links'];
export function createStore({root,settings,cloudName='',backupDir=join(root,'.editor-backups'),photoFetch=globalThis.fetch}) {
  root=resolve(root);
  const editions=settings.editions.filter(e=>!e.fixture);
  const years=editions.map(e=>e.year);
  const current=settings.currentEdition;
  assert(years.includes(current),'Current edition is not a real registered edition.');
  const registryPath=join(root,'content/artists.json');
  const editionPath=year=>join(root,'content/editions',`${year}.json`);
  const fixturePath=join(root,'test/fixtures/festival/artists.json');
  const fixtureIds=existsSync(fixturePath)?read(fixturePath):[];
  function load() {
    const raw={registry:readFileSync(registryPath,'utf8'),...Object.fromEntries(years.map(y=>[y,readFileSync(editionPath(y),'utf8')]))};
    const revision=createHash('sha256').update(JSON.stringify(raw)).digest('hex');
    return {raw,revision,registry:JSON.parse(raw.registry),records:Object.fromEntries(years.map(y=>[y,JSON.parse(raw[y])]))};
  }
  function validate(data) {
    for(const identity of data.registry) assert(!fixtureIds.some(f=>f.id===identity.id||f.slug===identity.slug),`Artist identity ${identity.id} conflicts with a local test fixture.`);
    try { createFestivalContent({editions,registry:data.registry,records:data.records,lab:true,cloudName,cloudinaryEnabled:settings.features.cloudinary}); }
    catch(e) { throw new EditorError(e.message); }
  }
  function logoFile(year,key) {
    assert(years.includes(year),'Unknown edition.',404);
    assert(typeof key==='string' && new RegExp(`^editions/${year}/[A-Za-z0-9_./-]+\\.svg$`).test(key) && key.split('/').every(p=>p && p!=='.' && p!=='..'),'Invalid edition SVG path.');
    const base=realpathSync(join(root,'src/assets'));
    const candidate=join(base,key);
    assert(existsSync(candidate),'Logo does not exist in src/assets/.',404);
    const actual=realpathSync(candidate), rel=relative(base,actual);
    assert(rel && !rel.startsWith('..') && !isAbsolute(rel) && statSync(actual).isFile(),'Invalid logo file.',404);
    return actual;
  }
  function state() {
    const d=load();
    return {revision:d.revision, currentEdition:current, editions:editions.map(e=>({year:e.year,name:e.name,editable:e.year===current})), registry:d.registry, records:Object.fromEntries(years.map(y=>[y,{artists:d.records[y].artists??[],performances:d.records[y].performances??[],news:d.records[y].news??[]} ])), cloudinaryConfigured:!!cloudName&&settings.features.cloudinary};
  }
  function edit(body) {
    const {year,revision,action}=body;
    assert(year===current,'Only the current edition is editable; historical editions are read-only.',403);
    const d=load();
    assert(revision===d.revision,'Content changed on disk. Reload before saving; your changes have not been written.',409);
    const edition=d.records[year];
    const list=edition.artists??=[];
    const id=body.artistId;
    if(!['reorder','photo-colors'].includes(action)) assert(typeof id==='string'&&idPattern.test(id),'Artist ID must be a lowercase slug.');
    const index=list.findIndex(a=>a.artistId===id);
    let registryChanged=false;
    if(action==='reorder') {
      const ids=body.artistIds;
      assert(Array.isArray(ids)&&ids.length===list.length&&new Set(ids).size===list.length,'Reorder must include every annual artist exactly once.');
      const positions=new Map(ids.map((artistId,i)=>[artistId,i+1]));
      assert(list.every(a=>positions.has(a.artistId)),'Reorder contains an unknown or missing artist.');
      for(const a of list) a.billingOrder=positions.get(a.artistId);
    } else if(action==='photo-colors') {
      assert(Array.isArray(body.colors)&&body.colors.length>0,'Missing photo colours.');
      for(const {artistId,placeholder} of body.colors) {
        const artist=list.find(a=>a.artistId===artistId);
        assert(artist?.image&&!artist.image.placeholder,'Photo is missing or already has a colour. Reload before saving.',409);
        assert(typeof placeholder==='string'&&/^#[0-9a-f]{6}$/i.test(placeholder),'Invalid photo colour.');
        artist.image={...artist.image,placeholder:placeholder.toLowerCase()};
      }
    } else if(action==='delete') {
      assert(index>=0,'Artist not found.',404);
      assert(!(edition.performances??[]).some(p=>p.artistId===id),'This artist has associated performances. Remove or reassign them in the annual JSON before deleting.');
      list.splice(index,1); // Retain the permanent registry identity, including historical references.
    } else if(action==='save') {
      assert(body.record && typeof body.record==='object' && !Array.isArray(body.record),'Missing artist record.');
      let identity=d.registry.find(a=>a.id===id);
      if(!identity) {
        assert(index<0 && typeof body.slug==='string'&&idPattern.test(body.slug),'A new artist needs a valid permanent URL slug.');
        identity={id,slug:body.slug};d.registry.push(identity);registryChanged=true;
      } else assert(body.slug===identity.slug,'Existing permanent slugs cannot be changed in this editor.');
      const existing=list[index];
      // Creation and editing are distinct: never silently overwrite an existing annual record.
      assert(body.create===!existing,'Artist already exists in this edition, or was removed. Reload before editing.',409);
      const record={...existing,artistId:id};
      for(const key of fields) if(Object.hasOwn(body.record,key)) record[key]=body.record[key];
      if(Object.hasOwn(body.record,'biographyMarkdown')) {
        if(record.biographyMarkdown===null) delete record.biographyMarkdown;
        else if(record.biographyMarkdown!==undefined) delete record.biography;
      }
      assert(['draft','published'].includes(record.status),'Editor supports draft and published artist records only.');
      if(record.logo) logoFile(year,record.logo.path);
      if(existing) list[index]=record; else list.push(record);
    } else throw new EditorError('Unknown editor action.');
    validate(d);
    // Back up both files before any writes. New registry entries are written first; an unused identity is valid.
    assert(load().revision===revision,'Content changed during validation. Reload before saving.',409);
    const backup=join(backupDir,`${new Date().toISOString().replace(/[:.]/g,'-')}-${randomUUID()}`);
    mkdirSync(backup,{recursive:true});
    writeFileSync(join(backup,'artists.json'),d.raw.registry,{flag:'wx'});
    writeFileSync(join(backup,`${year}.json`),d.raw[year],{flag:'wx'});
    if(registryChanged) atomic(registryPath,json(d.registry));
    try { atomic(editionPath(year),json(edition)); }
    catch(e) {
      if(registryChanged) {
        try { atomic(registryPath,d.raw.registry); } catch { throw new Error(`Write failed and registry rollback failed. Recover from ${backup}`); }
      }
      throw e;
    }
    return state();
  }
  function editNews(body) {
    const {year,revision,action,articleId:id}=body;
    assert(year===current,'Only the current edition is editable; historical editions are read-only.',403);
    const d=load();
    assert(revision===d.revision,'Content changed on disk. Reload before saving; your changes have not been written.',409);
    assert(typeof id==='string'&&idPattern.test(id),'Article slug must be a lowercase slug.');
    const fixture=join(root,'test/fixtures/festival',`${year}.json`);
    assert(!existsSync(fixture)||!(read(fixture).news??[]).some(n=>n.id===id),'Article slug conflicts with a local test fixture.');
    const edition=d.records[year], list=edition.news??=[];
    const index=list.findIndex(n=>n.id===id), existing=list[index];
    if(action==='delete') {
      assert(existing,'Article not found.',404);
      list.splice(index,1);
    } else if(action==='save') {
      assert(body.record&&typeof body.record==='object'&&!Array.isArray(body.record),'Missing article record.');
      assert(body.create===!existing,'Article already exists or was removed. Reload before editing.',409);
      const record={...existing,id};
      for(const key of ['title','description','summaryMarkdown','publishedAt','body','markdown','image','status','pinned','unlisted','noindex']) if(Object.hasOwn(body.record,key)) record[key]=body.record[key];
      assert(['draft','published'].includes(record.status),'Editor supports draft and published articles only.');
      if(record.markdown!=null) delete record.body; else delete record.markdown;
      if(record.summaryMarkdown==null) delete record.summaryMarkdown;
      const today=new Date().toISOString().slice(0,10);
      if(existing && today>=record.publishedAt) record.lastModified=today;
      else if(!existing || record.lastModified<record.publishedAt) delete record.lastModified;
      if(existing) list[index]=record; else list.push(record);
    } else throw new EditorError('Unknown editor action.');
    validate(d);
    assert(load().revision===revision,'Content changed during validation. Reload before saving.',409);
    const backup=join(backupDir,`${new Date().toISOString().replace(/[:.]/g,'-')}-${randomUUID()}`);
    mkdirSync(backup,{recursive:true});
    writeFileSync(join(backup,`${year}.json`),d.raw[year],{flag:'wx'});
    atomic(editionPath(year),json(edition));
    return state();
  }
  const navigationPath=join(root,'content/navigation.json');
  const navigationRevision=raw=>createHash('sha256').update(JSON.stringify(raw)).digest('hex');
  function navigationState() {
    const raw=readNavigationRaw(navigationPath);
    return {revision:navigationRevision(raw),items:navigationItems,visibility:parseNavigation(raw)};
  }
  function editNavigation(body) {
    const raw=readNavigationRaw(navigationPath);
    assert(body.revision===navigationRevision(raw),'Navigation settings changed on disk. Reload before saving; your changes have not been written.',409);
    let visibility;
    try { visibility=normalizeNavigation(body.visibility); }
    catch(e) { throw new EditorError(e.message); }
    assert(body.visibility && navigationItems.every(({key})=>Object.hasOwn(body.visibility,key)),'Every navigation switch must be included.');
    if (JSON.stringify(visibility)===JSON.stringify(parseNavigation(raw))) return navigationState();
    assert(readNavigationRaw(navigationPath)===raw,'Navigation settings changed during validation. Reload before saving.',409);
    const backup=join(backupDir,`${new Date().toISOString().replace(/[:.]/g,'-')}-${randomUUID()}`);
    mkdirSync(backup,{recursive:true});
    writeFileSync(join(backup,'navigation.json'),raw ?? json(normalizeNavigation()),{flag:'wx'});
    atomic(navigationPath,json(visibility));
    return navigationState();
  }
  function previewPhoto(year,image) {
    assert(years.includes(year),'Unknown edition.');
    assert(cloudName&&settings.features.cloudinary,'Cloudinary is not configured or is disabled.');
    assert(image && typeof image.id==='string' && image.id.startsWith(`${year}/`),'Photo public ID must begin with the selected year.');
    const {width,height,fit='preserve',version}=image;
    assert(Number.isInteger(width)&&width>0&&Number.isInteger(height)&&height>0,'Enter positive image dimensions.');
    const w=Math.min(width,640);
    try { return cloudinaryUrl(cloudName,image.id,w,Math.max(1,Math.round(w*height/width)),{quality:'auto:eco',fit,version}); }
    catch(e){throw new EditorError(e.message);}
  }
  async function photoInfo(year,image) {
    assert(years.includes(year),'Unknown edition.');
    assert(cloudName&&settings.features.cloudinary,'Cloudinary is not configured or is disabled.');
    let url;
    try { url=photoInfoUrl(cloudName,year,image?.id,image?.version); }
    catch(e) { throw new EditorError(e.message); }
    let dims;
    try { dims=await fetchPhotoDimensions(url,photoFetch); }
    catch(e) { throw new EditorError(`Unable to read photo metadata: ${e.message}`,502); }
    if(!dims) return {found:false};
    let color={};
    if(image.includeColor===true) {
      try { color.placeholder=await fetchPhotoColor(photoColorUrl(cloudName,year,image.id,image.version),photoFetch); }
      catch(e) { color.placeholderError=e.message; }
    }
    return {found:true,...dims,...color,url:previewPhoto(year,{...image,...dims,fit:'preserve',version:image.version||undefined})};
  }
  async function fillPhotoColors({year,revision}) {
    assert(year===current,'Only the current edition is editable.',403);
    assert(cloudName&&settings.features.cloudinary,'Cloudinary is not configured or is disabled.');
    const snapshot=load();
    assert(snapshot.revision===revision,'Content changed on disk. Reload before saving.',409);
    const pending=(snapshot.records[year].artists??[]).filter(a=>a.image?.id&&!a.image.placeholder);
    const colors=[],failures=[];
    // Limit simultaneous requests to Cloudinary and preserve existing manual colours.
    let cursor=0;
    await Promise.all(Array.from({length:Math.min(3,pending.length)},async()=>{
      while(cursor<pending.length){const a=pending[cursor++];try{
        const placeholder=await fetchPhotoColor(photoColorUrl(cloudName,year,a.image.id,a.image.version),photoFetch);
        colors.push({artistId:a.artistId,placeholder});
      }catch(e){failures.push({artistId:a.artistId,name:a.name,error:e.message});}}
    }));
    assert(load().revision===revision,'Content changed during colour lookup. Reload before saving.',409);
    const result=colors.length?edit({action:'photo-colors',year,revision,colors}):state();
    return {...result,photoColors:{updated:colors.length,failures}};
  }
  return {state,edit,editNews,logoFile,previewPhoto,photoInfo,fillPhotoColors,navigationState,editNavigation,...createAlumniStore({root,backupDir})};
}
