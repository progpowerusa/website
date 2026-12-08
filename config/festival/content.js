import { readFileSync } from 'node:fs';
import { editionUrl } from '../core/urls.js';
import { labEnabled } from '../core/environment.js';
import { cloudinaryUrl, imageHtml } from '../core/cloudinary.js';
import cloudinary from '../../src/_data/cloudinary.js';

// Festival data is deliberately independent of the Eleventy template engine.
const fail = (where, message) => { throw new Error(`Festival content ${where}: ${message}`); };
const array = (v, where) => Array.isArray(v) ? v : fail(where,'expected an array');
const text = (v, where) => typeof v === 'string' && v.trim() ? v.trim() : fail(where,'required nonempty text');
const slug = (v, where) => typeof v === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v) ? v : fail(where,'expected a lowercase slug');
const enumValue = (v, values, where) => values.includes(v) ? v : fail(where,`expected ${values.join(', ')}`);
const unique = (items, key, where) => {
  const map = new Map();
  for (const item of items) {
    const id = slug(item[key],`${where}.${key}`);
    if (map.has(id)) fail(where,`duplicate ${key}: ${id}`);
    map.set(id,item);
  }
  return map;
};
const url = (value, where) => {
  try { const u = new URL(value); if (u.protocol === 'https:' && !u.username && !u.password) return u.href; } catch {}
  return fail(where,'expected a public HTTPS URL');
};
const date = (v, where) => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v) || !Number.isFinite(Date.parse(v)) || new Date(v).toISOString().slice(0,10)!==v) fail(where,'expected a valid YYYY-MM-DD date');
  return v;
};
const instant = (v, where) => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?(?:Z|[+-](?:0\d|1[0-4]):[0-5]\d)$/.test(v) || !Number.isFinite(Date.parse(v))) fail(where,'expected ISO timestamp with explicit timezone offset');
  date(v.slice(0,10),where); return v;
};
const bool = (v, where) => { if (v!==undefined && typeof v!=='boolean') fail(where,'expected boolean'); return v===true; };
const order = (v, where) => { if (!Number.isInteger(v)||v<0) fail(where,'expected nonnegative integer'); return v; };
const paragraphs = (v, where) => { const a=array(v,where).map((p,i)=>text(p,`${where}[${i}]`)); if(!a.length) fail(where,'at least one paragraph is required'); return a; };
const links = (v, where) => array(v??[],where).map((x,i)=>({label:text(x.label,`${where}[${i}].label`),url:url(x.url,`${where}[${i}].url`)}));
const flags = (record, where) => ({ status:enumValue(record.status,['published','draft','fixture'],`${where}.status`), noindex:bool(record.noindex,`${where}.noindex`), unlisted:bool(record.unlisted,`${where}.unlisted`) });
const allowed = (record, lab) => record.status==='published' || (lab && record.status!=='published');
const listed = (record, lab) => allowed(record,lab) && !record.unlisted && record.status!=='draft';
const metadata = (record, edition) => ({...record, edition, fixture:record.status==='fixture'||!!edition.fixture, draft:record.status==='draft', noindex:record.noindex||record.status!=='published'||!!edition.fixture });
const read = (path) => JSON.parse(readFileSync(path,'utf8'));
const empty = year => ({year,event:null,artists:[],days:[],venues:[],stages:[],performances:[],tickets:[],sponsors:[],faq:[],news:[]});
export function emptyEditionContent(year) { return empty(year); }

function photo(value, year, where) {
  if (value==null) return null;
  const id=text(value.id,`${where}.id`);
  if (!id.startsWith(`${year}/`)) fail(where,`image public ID must start with ${year}/ for archive safety`);
  const result={id,alt:text(value.alt,`${where}.alt`),width:order(value.width,`${where}.width`),height:order(value.height,`${where}.height`),fit:enumValue(value.fit??'preserve',['preserve','crop'],`${where}.fit`)};
  if(value.version!==undefined) result.version=value.version;
  if(value.placeholder!==undefined) {
    if(typeof value.placeholder!=='string'||!/^#[0-9a-f]{6}$/i.test(value.placeholder)) fail(where,'image placeholder must be a six-digit hex colour');
    result.placeholder=value.placeholder.toLowerCase();
  }
  // Validate using the same helper as the actual shortcode, without contacting Cloudinary.
  imageHtml('validation',id,result.alt,{preset:'artist',...result});
  return result;
}
function venueSchema(v) {
  if(!v.address) return undefined;
  return {'@type':'Place',name:v.name,address:{'@type':'PostalAddress',streetAddress:v.address.street, addressLocality:v.address.city,addressRegion:v.address.region,postalCode:v.address.postalCode,addressCountry:v.address.country}};
}
function eventSchema(view) {
  const e=view.event;
  if(!e || view.edition.fixture || e.status!=='published') return null;
  const venue=view.venues.find(v=>v.id===e.venueId && v.status==='published');
  const location=venue && venueSchema(venue);
  if(!location) return null;
  const performers=view.listedArtists.filter(a=>a.status==='published').map(a=>({'@type':'MusicGroup',name:a.name}));
  return {'@type':'MusicEvent',name:e.name,startDate:e.startDate,endDate:e.endDate,location,eventStatus:'https://schema.org/EventScheduled',eventAttendanceMode:'https://schema.org/OfflineEventAttendanceMode',...(performers.length?{performer:performers}:{})};
}

export function createFestivalContent({editions, registry, records, lab=false, cloudName='', cloudinaryEnabled=true}) {
  const identities=unique(array(registry,'artist registry'),'id','artist registry');
  const slugs=new Set();
  for(const a of identities.values()) { const s=slug(a.slug,`registry ${a.id}.slug`); if(slugs.has(s)) fail('artist registry',`duplicate slug: ${s}`); slugs.add(s); if(['example-band','index'].includes(s)) fail('artist registry',`reserved slug: ${s}`); }
  const byYear={}, profiles=[], articles=[], sitemap=[], excludedUrls=[];
  for(const edition of editions) {
    if(edition.fixture && !lab) continue;
    const y=edition.year, where=String(y), input=records[y]??empty(y);
    if(input.year!==y) fail(where,'year mismatch');
    const readArray=key=>array(input[key]??[],`${where}.${key}`);
    const artists=readArray('artists').map(a=>{
      const w=`${y}.artists.${a.artistId}`, id=slug(a.artistId,w), identity=identities.get(id);
      if(!identity) fail(w,'unknown artist ID');
      const f=flags(a,w), name=text(a.name,`${w}.name`), image=photo(a.image,y,`${w}.image`);
      if(image && cloudinaryEnabled && f.status==='published' && !edition.fixture && !cloudName) fail(w,'configure CLOUDINARY_CLOUD_NAME before publishing a photo');
      const profileUrl=editionUrl(`/bands/${identity.slug}/`,y);
      const genres=array(a.genres??[],`${w}.genres`).map(g=>text(g,w));
      const external=links(a.links,w);
      const description=text(a.description,`${w}.description`);
      const schema={'@type':'MusicGroup',name,...(genres.length?{genre:genres}:{}),...(external.length?{sameAs:external.map(l=>l.url)}:{})};
      const socialImage=image&&cloudName&&cloudinaryEnabled?cloudinaryUrl(cloudName,image.id,1200,630,{social:true,version:image.version}):'';
      const biographyMarkdown=a.biographyMarkdown==null?null:a.biographyMarkdown;
      if(biographyMarkdown!==null) text(biographyMarkdown,`${w}.biographyMarkdown`);
      if(biographyMarkdown!==null && a.biographyMarkdown.length>100000) fail(w,'Biography Markdown exceeds 100,000 characters');
      return metadata({id,name,title:name,slug:identity.slug,url:profileUrl,description,country:text(a.country,`${w}.country`),genres,biography:biographyMarkdown===null?paragraphs(a.biography,`${w}.biography`):[],...(biographyMarkdown!==null?{biographyMarkdown}:{}),image,logo:a.logo==null?null:logoPath(a.logo,y,w),links:external,billingOrder:order(a.billingOrder??999,w),schema,socialImage,socialImageAlt:image?.alt??'',...f},edition);
    });
    const artistMap=unique(artists,'id',`${where}.artists`);
    const simple=(key, fn)=>{const items=readArray(key).map(a=>{const w=`${y}.${key}.${a.id}`;return {id:slug(a.id,w),...flags(a,w),...fn(a,w)};});unique(items,'id',`${where}.${key}`);return items;};
    const days=simple('days',(a,w)=>({label:text(a.label,w),date:date(a.date,w),order:order(a.order,w)}));
    const dayMap=new Map(days.map(a=>[a.id,a]));
    const venues=simple('venues',(a,w)=>({name:text(a.name,w),description:a.description?text(a.description,w):'',website:a.website?url(a.website,w):null,address:a.address?Object.fromEntries(['street','city','region','postalCode','country'].map(k=>[k,text(a.address[k],`${w}.address.${k}`)])):null}));
    const venueMap=new Map(venues.map(a=>[a.id,a]));
    const stages=simple('stages',(a,w)=>({name:text(a.name,w),venueId:slug(a.venueId,w)}));
    const stageMap=new Map(stages.map(a=>[a.id,a]));
    for(const stage of stages) if(!venueMap.has(stage.venueId)) fail(`${where}.stages.${stage.id}`,'unknown venue');
    const performances=simple('performances',(a,w)=>{
      const artist=artistMap.get(a.artistId); if(!artist) fail(w,'unknown artist');
      const day=a.dayId==null?null:dayMap.get(a.dayId); if(a.dayId!=null&&!day) fail(w,'unknown day');
      const stage=a.stageId==null?null:stageMap.get(a.stageId); if(a.stageId!=null&&!stage) fail(w,'unknown stage');
      const start=a.start==null?null:instant(a.start,`${w}.start`),end=a.end==null?null:instant(a.end,`${w}.end`);
      if((start||end)&&(!start||!end||!day||!stage||Date.parse(end)<=Date.parse(start)||start.slice(0,10)!==day.date)) fail(w,'timed performance requires a matching day, stage and ordered start/end timestamps');
      if(a.status==='published' && [artist,day,stage,stage&&venueMap.get(stage.venueId)].some(x=>x&&x.status!=='published')) fail(w,'published performance references nonpublished content');
      return {artistId:artist.id,artist,day,stage,start,end,startLabel:start?.slice(11,16),endLabel:end?.slice(11,16),order:order(a.order??999,w),note:a.note?text(a.note,w):''};
    });
    const tickets=simple('tickets',(a,w)=>({name:text(a.name,w),description:text(a.description,w),availability:enumValue(a.availability,['announced','on-sale','sold-out','not-yet-on-sale','cancelled'],w),price:a.price==null?null:money(a.price,w),url:a.url?url(a.url,w):null,order:order(a.order??999,w)}));
    const sponsors=simple('sponsors',(a,w)=>({name:text(a.name,w),tier:text(a.tier,w),url:a.url?url(a.url,w):null,logo:a.logo?logoPath(a.logo,y,w):null,order:order(a.order??999,w)}));
    const faq=simple('faq',(a,w)=>({category:text(a.category,w),question:text(a.question,w),answer:paragraphs(a.answer,w),order:order(a.order??999,w)}));
    const news=simple('news',(a,w)=>{
      if(['example-announcement','example-draft','index'].includes(a.id)) fail(w,'reserved news slug');
      const title=text(a.title,w), description=text(a.description,w), publishedAt=date(a.publishedAt,w);
      const lastModified=a.lastModified?date(a.lastModified,w):null;
      if(lastModified&&lastModified<publishedAt) fail(w,'lastModified precedes publication');
      const markdown=a.markdown==null?null:text(a.markdown,`${w}.markdown`);
      const summaryMarkdown=a.summaryMarkdown==null?null:text(a.summaryMarkdown,`${w}.summaryMarkdown`);
      if(summaryMarkdown!==null && summaryMarkdown.length>10000) fail(w,'Summary Markdown exceeds 10,000 characters');
      if(markdown!==null && markdown.length>100000) fail(w,'Markdown exceeds 100,000 characters');
      const body=markdown===null?paragraphs(a.body,w):[];
      const pinned=bool(a.pinned,`${w}.pinned`);
      const image=photo(a.image,y,`${w}.image`);
      if(image&&cloudinaryEnabled&&a.status==='published'&&!edition.fixture&&!cloudName) fail(w,'configure CLOUDINARY_CLOUD_NAME before publishing a photo');
      const socialImage=image&&cloudName&&cloudinaryEnabled?cloudinaryUrl(cloudName,image.id,1200,630,{social:true,version:image.version}):'';
      return {title,description,publishedAt,lastModified,body,markdown,...(summaryMarkdown!==null?{summaryMarkdown}:{}),pinned,image,socialImage,socialImageAlt:image?.alt??'',url:editionUrl(`/news/${a.id}/`,y),schema:{'@type':'NewsArticle',headline:title,description,datePublished:publishedAt,...(lastModified?{dateModified:lastModified}:{}),...(socialImage?{image:socialImage}:{})}};
    }).map(a=>metadata(a,edition));
    let event=null;
    if(input.event!=null) {
      const a=input.event,w=`${where}.event`,f=flags(a,w),venueId=slug(a.venueId,w),venue=venueMap.get(venueId);
      if(!venue) fail(w,'unknown venue');
      const startDate=instant(a.startDate,w),endDate=instant(a.endDate,w);
      if(Date.parse(endDate)<=Date.parse(startDate)) fail(w,'event end must follow start');
      if(f.status==='published'&&(venue.status!=='published'||!venue.address)) fail(w,'published event needs a published venue with full address');
      event={...f,name:text(a.name,w),venueId,startDate,endDate,startDay:startDate.slice(0,10),endDay:endDate.slice(0,10)};
    }
    const publicArtists=artists.filter(a=>allowed(a,lab));
    const listedArtists=artists.filter(a=>listed(a,lab)).sort((a,b)=>a.billingOrder-b.billingOrder||a.name.localeCompare(b.name));
    const sortOrder=(a,b)=>a.order-b.order||a.id.localeCompare(b.id);
    const visiblePerformances=performances.filter(p=>listed(p,lab)&&listed(p.artist,lab)&&(!p.day||listed(p.day,lab))&&(!p.stage||(listed(p.stage,lab)&&listed(venueMap.get(p.stage.venueId),lab)))).sort((a,b)=>(a.start?Date.parse(a.start):Infinity)-(b.start?Date.parse(b.start):Infinity)||sortOrder(a,b));
    const enriched=publicArtists.map(a=>({...a,performances:visiblePerformances.filter(p=>p.artistId===a.id).map(({id,day,stage,start,end,startLabel,endLabel,note})=>({id,day,stage,start,end,startLabel,endLabel,note}))}));
    const visibleNews=news.filter(a=>listed(a,lab)).sort((a,b)=>Number(b.pinned)-Number(a.pinned)||b.publishedAt.localeCompare(a.publishedAt)||a.id.localeCompare(b.id));
    const view={edition,event:event&&listed(event,lab)?event:null,listedArtists,days:days.filter(a=>listed(a,lab)).sort(sortOrder).map(day=>({...day,performances:visiblePerformances.filter(p=>p.day?.id===day.id)})),unscheduled:visiblePerformances.filter(p=>!p.day),venues:venues.filter(a=>listed(a,lab)),tickets:tickets.filter(a=>listed(a,lab)).sort(sortOrder),sponsors:sponsors.filter(a=>listed(a,lab)).sort(sortOrder),faq:faq.filter(a=>listed(a,lab)).sort(sortOrder),news:visibleNews};
    view.faqGroups=[...new Set(view.faq.map(x=>x.category))].map(category=>({category,questions:view.faq.filter(x=>x.category===category)}));
    view.eventSchema=eventSchema(view);
    byYear[y]=view;
    profiles.push(...enriched); articles.push(...news.filter(a=>allowed(a,lab)));
    excludedUrls.push(...[...artists,...news].filter(a=>!allowed(a,lab)).map(a=>a.url));
    for(const a of [...enriched,...news.filter(a=>allowed(a,lab))]) if(!a.noindex&&!a.fixture&&!a.draft) sitemap.push({url:a.url,lastModified:a.lastModified??null});
  }
  return {byYear,profiles,articles,excludedUrls,sitemap:sitemap.sort((a,b)=>a.url.localeCompare(b.url))};
}
function money(a,w){ if(!Number.isInteger(a.minorUnits)||a.minorUnits<0||!['USD','EUR','GBP','CAD','AUD'].includes(a.currency)) fail(w,'price requires nonnegative integer minorUnits and a supported currency');return {...a,formatted:new Intl.NumberFormat('en-US',{style:'currency',currency:a.currency}).format(a.minorUnits/100)}; }
function logoPath(v,y,w){const s=text(v.path,`${w}.logo.path`);if(!new RegExp(`^editions/${y}/[a-zA-Z0-9_./-]+\\.svg$`).test(s)||s.split('/').some(x=>x==='..'||x==='.'||!x))fail(w,'logo must be an edition-specific relative SVG path');if(![v.width,v.height].every(n=>Number.isInteger(n)&&n>0))fail(w,'logo dimensions must be positive integers');return {path:s,width:v.width,height:v.height};}
export function loadFestivalContent(settings, env=process.env) {
  const root=new URL('../../content/',import.meta.url), lab=labEnabled(env);
  const registry=read(new URL('artists.json',root)),records={};
  const fixtures=new URL('../../test/fixtures/festival/',import.meta.url);
  if(lab) registry.push(...read(new URL('artists.json',fixtures)));
  for(const edition of settings.editions){
    const y=edition.year;
    const record=read(new URL(`editions/${y}.json`,root));
    if(lab && [2027,2028].includes(y)) {
      const sample=read(new URL(`${y}.json`,fixtures));
      for(const key of Object.keys(empty(y)).filter(k=>Array.isArray(record[k]))) (record[key] ??= []).push(...(sample[key]??[]));
      if(!record.event) record.event=sample.event;
    }
    records[y]=record;
  }
  return createFestivalContent({editions:settings.editions,registry,records,lab,cloudName:env.CLOUDINARY_CLOUD_NAME||cloudinary.cloudName||'',cloudinaryEnabled:settings.features.cloudinary});
}
