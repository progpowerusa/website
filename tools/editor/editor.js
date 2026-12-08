import { mountMarkdownToolbar } from './markdown-toolbar.js';
import { svgDimensions, matchingLogoPath } from './logo-dimensions.js';
import { matchingPhotoId, defaultPhotoAlt } from './photo-metadata.js';
const $=id=>document.getElementById(id);
let orderDraft=null,dragged=null;
let state,year,selected=null,creating=false,dirty=false,busy=false,autoId=true,autoSlug=true;
const form=$('form');
const fields=['name','artistId','slug','country','genres','description','biography','logoPath','logoWidth','logoHeight','photoId','photoAlt','photoWidth','photoHeight','photoFit','photoVersion','photoPlaceholder','billingOrder','status'];
const val=id=>$(id).value.trim();
const annual=()=>state.records[year];
const editable=()=>state.editions.find(e=>e.year===year)?.editable;
const identity=id=>state.registry.find(a=>a.id===id);
const record=id=>annual().artists.find(a=>a.artistId===id);
function msg(text='',error=false){$('message').textContent=text;$('message').classList.toggle('message--error',error);}
function setDirty(value){dirty=value;$('dirty').textContent=dirty?'Unsaved changes':'';}
function abandon(){return !dirty||confirm('Discard unsaved changes?');}
function option(value,label){const o=document.createElement('option');o.value=value;o.textContent=label;return o;}
async function api(path,body){const options=body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json','X-Editor-Token':state.token},body:JSON.stringify(body)};const res=await fetch(path,options);const data=await res.json();if(!res.ok)throw new Error(data.error||`Request failed (${res.status})`);return data;}
function sortedArtists(){return [...annual().artists].sort((a,b)=>(a.billingOrder??999)-(b.billingOrder??999)||a.name.localeCompare(b.name));}
function orderChanged(){if(!orderDraft)return false;const original=sortedArtists();return orderDraft.some((id,i)=>id!==original[i]?.artistId);}
function orderMsg(text='',error=false){$('orderMessage').textContent=text;$('orderMessage').classList.toggle('message--error',error);}
function syncOrderControls(){
  const active=!!orderDraft;
  $('orderStart').hidden=active;$('orderStart').disabled=busy||!editable()||annual().artists.length<2;
  $('orderControls').hidden=!active;$('orderSave').disabled=busy||!orderChanged();$('orderCancel').disabled=busy;
  $('search').disabled=active||busy;$('filter').disabled=active||busy;
}
function toggleBusy(value){busy=value;const locked=value||!!orderDraft;$('save').disabled=locked||!editable();$('delete').disabled=locked||!editable();$('new').disabled=locked||!editable();$('reload').disabled=locked;$('edition').disabled=locked;form.querySelector('fieldset').disabled=locked||!editable();$('revert').disabled=locked;syncOrderControls();}
function moveArtist(id,target,after=false,focusDirection=null){
  if(!orderDraft||busy||id===target||!orderDraft.includes(id)||!orderDraft.includes(target))return;
  const next=orderDraft.filter(item=>item!==id);next.splice(next.indexOf(target)+(after?1:0),0,id);orderDraft=next;
  dragged=null;renderList();orderMsg(`${record(id).name} moved to position ${next.indexOf(id)+1} of ${next.length}.`);
  if(focusDirection){const row=[...$('list').children].find(li=>li.dataset.artistId===id);const button=row?.querySelector(`[data-direction="${focusDirection}"]`);(button&&!button.disabled?button:row?.querySelector('[data-direction]:not(:disabled)'))?.focus();}
}
function clearDrop(){for(const row of $('list').children)row.classList.remove('order-before','order-after','order-dragging');}
function renderList(){
  const list=$('list'),scrollTop=list.scrollTop;list.replaceChildren();const q=val('search').toLowerCase(),status=val('filter');const all=sortedArtists();$('count').textContent=`(${all.length})`;
  const shown=orderDraft?orderDraft.map(record):all.filter(a=>(status==='all'||a.status===status)&&[a.name,a.country,...(a.genres??[])].join(' ').toLowerCase().includes(q));
  list.classList.toggle('artist-list--reorder',!!orderDraft);
  for(const [i,a] of shown.entries()){
    const li=document.createElement('li'),name=document.createElement('span'),meta=document.createElement('small');li.dataset.artistId=a.artistId;
    name.textContent=a.name;meta.textContent=`${orderDraft?i+1:a.billingOrder??999} · ${a.status}${a.unlisted?' · hidden':''}`;
    if(orderDraft){
      const grip=document.createElement('span'),details=document.createElement('div');grip.className='order-grip';grip.textContent='⋮⋮';grip.title='Drag to reorder';grip.setAttribute('aria-hidden','true');grip.draggable=!busy;details.className='order-details';details.append(name,meta);li.append(grip,details);
      grip.addEventListener('dragstart',e=>{if(busy||!orderDraft){e.preventDefault();return;}dragged=a.artistId;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',a.artistId);li.classList.add('order-dragging');});
      grip.addEventListener('dragend',()=>{dragged=null;clearDrop();});
      li.addEventListener('dragover',e=>{if(!dragged||dragged===a.artistId||busy)return;e.preventDefault();e.dataTransfer.dropEffect='move';for(const row of list.children)row.classList.remove('order-before','order-after');const rect=li.getBoundingClientRect();li.classList.add(e.clientY>rect.top+rect.height/2?'order-after':'order-before');});
      li.addEventListener('dragleave',e=>{if(!(e.relatedTarget instanceof Node)||!li.contains(e.relatedTarget))li.classList.remove('order-before','order-after');});
      li.addEventListener('drop',e=>{if(!dragged||busy)return;e.preventDefault();const source=dragged,rect=li.getBoundingClientRect();clearDrop();moveArtist(source,a.artistId,e.clientY>rect.top+rect.height/2);dragged=null;});
      for(const [direction,delta,arrow] of [['up',-1,'↑'],['down',1,'↓']]){const b=document.createElement('button');b.type='button';b.textContent=arrow;b.dataset.direction=direction;b.setAttribute('aria-label',`Move ${a.name} ${direction}`);b.disabled=busy||i+delta<0||i+delta>=shown.length;b.onclick=()=>moveArtist(a.artistId,shown[i+delta].artistId,delta>0,direction);li.append(b);}
    }else{
      const button=document.createElement('button');button.type='button';button.disabled=busy;button.setAttribute('aria-current',String(!creating&&selected===a.artistId));button.append(name,meta);button.onclick=()=>{if(!busy&&abandon())openArtist(a.artistId);};li.append(button);
    }
    list.append(li);
  }
  $('empty-list').textContent=shown.length?'':all.length?'No matching artists.':'No artists yet. Add the first profile.';syncOrderControls();if(orderDraft)list.scrollTop=scrollTop;
}
$('orderStart').onclick=()=>{
  if(busy||!editable()||annual().artists.length<2)return;
  if(dirty){orderMsg('Save or discard your artist changes before reordering.',true);return;}
  cancelLogoLookup();cancelPhotoLookup();$('search').value='';$('filter').value='all';orderDraft=sortedArtists().map(a=>a.artistId);orderMsg();toggleBusy(false);renderList();
};
$('orderCancel').onclick=()=>{if(busy||!orderDraft)return;orderDraft=null;dragged=null;orderMsg('Order unchanged.');toggleBusy(false);renderList();$('orderStart').focus();};
async function saveOrder(){
  if(busy||!orderChanged()||!editable())return;
  toggleBusy(true);renderList();
  try{state=await api('/api/edit',{action:'reorder',year,revision:state.revision,artistIds:orderDraft});orderDraft=null;dragged=null;if(selected&&!creating)$('billingOrder').value=record(selected).billingOrder;orderMsg('Billing order saved. A backup was created.');}
  catch(e){orderMsg(e.message,true);}
  finally{toggleBusy(false);renderList();if(!orderDraft)$('orderStart').focus();}
}
$('orderSave').onclick=saveOrder;
function renderEditions(){$('edition').replaceChildren(...state.editions.map(e=>option(String(e.year),`${e.year}${e.editable?' · active':' · read-only'}`)));$('edition').value=String(year);$('new').disabled=!editable();$('cloud-status').textContent=state.cloudinaryConfigured?'Cloudinary configured. Preview requests use Cloudinary bandwidth.':'Cloudinary is not configured. You can save draft image references, but publishing a photo requires a configured account.';renderList();}
let logoRequest=0,logoTimer,autoLogoPath='',manualLogo=false;
function cancelLogoLookup(){clearTimeout(logoTimer);logoTimer=undefined;logoRequest++;}
function resetMedia(){cancelPhotoLookup();autoPhotoId='';manualPhoto=false;autoPhotoAlt=!val('photoAlt');cancelLogoLookup();autoLogoPath='';manualLogo=false;for(const name of ['logo','photo']){const img=$(name+'Image');img.onload=null;img.onerror=null;img.removeAttribute('src');img.hidden=true;$(name+'Message').hidden=false;$(name+'Message').textContent='No preview loaded.';}}
function updateRoute(){const slug=val('slug');$('route').textContent=slug?`/${year}/bands/${slug}/`:'Permanent URL appears here.';$('description-count').textContent=`${$('description').value.length} characters`;}
function renderPerformances(id){const list=$('performances');list.replaceChildren();const items=annual().performances.filter(p=>p.artistId===id);for(const p of items){const li=document.createElement('li');li.textContent=[p.dayId||'Day TBD',p.stageId||'Stage TBD',p.start||'Time TBD',p.end,p.status].filter(Boolean).join(' · ');list.append(li);}if(!items.length){const li=document.createElement('li');li.textContent='No associated performances.';list.append(li);}}
function fill(a={},id='',slug=''){for(const key of fields)$(key).value='';$('artistId').value=id;$('slug').value=slug;for(const k of ['name','country','description'])$(k).value=a[k]??'';$('genres').value=(a.genres??[]).join(', ');$('biographyFormat').value=a.biographyMarkdown!=null||creating?'markdown':'plain';$('biography').value=a.biographyMarkdown??(a.biography??[]).join('\n\n');syncBiographyFormat();fillLinks(a.links??[]);$('billingOrder').value=a.billingOrder??999;$('status').value=a.status??'draft';$('unlisted').checked=!!a.unlisted;$('noindex').checked=!!a.noindex;$('logoPath').value=a.logo?.path??'';$('logoWidth').value=a.logo?.width??'';$('logoHeight').value=a.logo?.height??'';$('photoId').value=a.image?.id??'';$('photoAlt').value=a.image?.alt??'';$('photoWidth').value=a.image?.width??'';$('photoHeight').value=a.image?.height??'';$('photoFit').value=a.image?.fit??'preserve';$('photoVersion').value=a.image?.version??'';$('photoPlaceholder').value=a.image?.placeholder??'';$('photoColorStatus').textContent='';resetMedia();renderPerformances(id);updateRoute();}
function openArtist(id=null,skipLogoLookup=false){selected=id;creating=id===null;autoId=creating;autoSlug=creating;const a=id?record(id):null;const ident=id?identity(id):null;$('welcome').hidden=true;form.hidden=false;fill(a??{},id??'',ident?.slug??'');$('heading').textContent=a?.name??'New artist';$('mode').textContent=editable()?(creating?'NEW ANNUAL PROFILE':'EDIT ANNUAL PROFILE'):'HISTORICAL PROFILE · READ ONLY';$('identity-fields').hidden=!creating;$('reuse').replaceChildren(option('','New identity'),...state.registry.filter(i=>!record(i.id)).map(i=>option(i.id,`${i.id} (${i.slug})`)));$('artistId').readOnly=!creating;$('slug').readOnly=!creating;$('delete').hidden=creating||!editable();$('preview').hidden=creating;$('preview').href=creating?'#':`http://localhost:8080/${year}/bands/${encodeURIComponent(ident.slug)}/`;$('save').hidden=!editable();$('revert').hidden=!editable();toggleBusy(false);setDirty(false);renderList();msg();if(skipLogoLookup){manualLogo=!val('logoPath');manualPhoto=!val('photoId');}else{scheduleLogoLookup();if(val('photoId')&&state.cloudinaryConfigured)loadPhotoPreview();else schedulePhotoLookup();}updatePhotoSuggestion();}
function welcome(){cancelBiographyPreview();cancelPhotoLookup();cancelLogoLookup();selected=null;creating=false;form.hidden=true;$('welcome').hidden=false;setDirty(false);msg();renderList();}
const slugify=s=>s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
$('name').addEventListener('input',()=>{if(creating&&!val('reuse')){if(autoId)$('artistId').value=slugify(val('name'));if(autoSlug)$('slug').value=slugify(val('name'));scheduleLogoLookup();}updatePhotoSuggestion();schedulePhotoLookup();});
$('artistId').addEventListener('input',()=>{autoId=false;});$('slug').addEventListener('input',()=>{autoSlug=false;scheduleLogoLookup();updatePhotoSuggestion();schedulePhotoLookup();});
$('reuse').addEventListener('change',()=>{const i=identity(val('reuse'));$('artistId').value=i?.id??slugify(val('name'));$('slug').value=i?.slug??slugify(val('name'));$('artistId').readOnly=!!i;$('slug').readOnly=!!i;autoId=!i;autoSlug=!i;updateRoute();scheduleLogoLookup();updatePhotoSuggestion();schedulePhotoLookup();});
form.addEventListener('input',e=>{if(e.target.id==='biography-live')return;setDirty(true);updateRoute();});form.addEventListener('change',e=>{if(e.target.id==='biography-live')return;setDirty(true);updateRoute();});
$('search').oninput=renderList;$('filter').onchange=renderList;
$('edition').onchange=()=>{if(busy||!abandon()){$('edition').value=String(year);return;}year=Number(val('edition'));renderEditions();welcome();};
$('new').onclick=()=>{if(!busy&&abandon()){openArtist();$('name').focus();}};
$('revert').onclick=()=>{if(!busy&&abandon())creating?openArtist():openArtist(selected);};
$('reload').onclick=async()=>{if(busy||!abandon())return;cancelPhotoLookup();cancelLogoLookup();toggleBusy(true);try{state=await api('/api/state');if(!state.records[year])year=state.currentEdition;await syncMissingPhotoColors();renderEditions();if(selected&&record(selected))openArtist(selected);else welcome();msg('Files reloaded.');}catch(e){msg(e.message,true);}finally{toggleBusy(false);renderList();}};
// Use the same local, sanitized Markdown preview endpoint as the News editor.
let biographyGeneration=0,biographyTimer;
function cancelBiographyPreview(){clearTimeout(biographyTimer);biographyGeneration++;$('biography-preview').textContent='No preview yet.';$('biography-error').textContent='';}
function queueBiographyPreview(){cancelBiographyPreview();if($('biography-live').checked)biographyTimer=setTimeout(renderBiographyPreview,250);else $('biography-preview').textContent='Preview is out of date. Render again.';}
async function renderBiographyPreview(){
  clearTimeout(biographyTimer);const generation=++biographyGeneration;const box=$('biography-preview'),source=$('biography').value;
  if(!source.trim()){box.textContent='Nothing to preview.';return;}
  if(val('biographyFormat')==='plain'){box.replaceChildren(...source.trim().split(/\n\s*\n/).map(text=>{const p=document.createElement('p');p.textContent=text.trim();return p;}));return;}
  try{const result=await api('/api/news-preview',{markdown:source});if(generation!==biographyGeneration)return;box.innerHTML=result.html;for(const link of box.querySelectorAll('a')){link.target='_blank';link.rel='noopener noreferrer';}}
  catch(e){if(generation===biographyGeneration)box.textContent=e.message;}
}
function syncBiographyFormat(){if(val('biographyFormat')==='markdown')$('biography').maxLength=100000;else $('biography').removeAttribute('maxlength');queueBiographyPreview();}
function readBiography(){
  const source=$('biography').value;
  if(val('biographyFormat')==='markdown')return {biographyMarkdown:source};
  const old=selected&&!creating?record(selected):null;
  const original=old?.biography;
  return {biographyMarkdown:null,biography:Array.isArray(original)&&source===original.join('\n\n')?original:source.trim().split(/\n\s*\n/).map(s=>s.trim()).filter(Boolean)};
}
mountMarkdownToolbar($('biography-toolbar'),$('biography'),{enabled:()=>!!state&&!busy&&!orderDraft&&editable(),onApplied:()=>{$('biographyFormat').value='markdown';syncBiographyFormat();},onError:text=>{$('biography-error').textContent=text;}});
$('biography').addEventListener('input',queueBiographyPreview);
$('biographyFormat').addEventListener('change',syncBiographyFormat);
$('biography-render').onclick=renderBiographyPreview;
$('biography-live').onchange=()=>{if($('biography-live').checked)renderBiographyPreview();else{clearTimeout(biographyTimer);biographyGeneration++;}};
function photo(){return {id:val('photoId'),alt:val('photoAlt'),width:Number(val('photoWidth')),height:Number(val('photoHeight')),fit:val('photoFit'),...(val('photoVersion')?{version:val('photoVersion')}:{}),...(val('photoPlaceholder')?{placeholder:val('photoPlaceholder').toLowerCase()}:{})};}
function guessLabel(value){try{const host=new URL(value).hostname.toLowerCase().replace(/^www\./,'');const platforms=[['facebook.com','Facebook'],['instagram.com','Instagram'],['spotify.com','Spotify'],['youtube.com','YouTube'],['youtu.be','YouTube'],['bandcamp.com','Bandcamp'],['soundcloud.com','SoundCloud'],['tiktok.com','TikTok'],['x.com','X'],['twitter.com','X']];return platforms.find(([domain])=>host===domain||host.endsWith('.'+domain))?.[1]??'Official website';}catch{return '';}}
function addLink(link={}){const row=document.createElement('div');row.className='link-row';const label=document.createElement('input'),url=document.createElement('input'),remove=document.createElement('button');label.setAttribute('aria-label','Link label');label.placeholder='Label';label.value=link.label??'';label.className='link-label';url.setAttribute('aria-label','Link URL');url.placeholder='https://';url.type='url';url.value=link.url??'';url.className='link-url';remove.type='button';remove.textContent='Remove';remove.setAttribute('aria-label','Remove link');let suggested=!label.value.trim();label.addEventListener('input',()=>{suggested=!label.value.trim();});url.addEventListener('input',()=>{if(suggested)label.value=guessLabel(url.value);});remove.onclick=()=>{row.remove();setDirty(true);};row.append(label,url,remove);$('linkRows').append(row);return url;}
function fillLinks(links){$('linkRows').replaceChildren();for(const link of links)addLink(link);}
$('addLink').onclick=()=>{addLink().focus();setDirty(true);};
function readRecord(){const links=[...$('linkRows').querySelectorAll('.link-row')].map(row=>({label:row.querySelector('.link-label').value.trim(),url:row.querySelector('.link-url').value.trim()})).filter(l=>l.label||l.url);for(const l of links)if(!l.label||!l.url)throw new Error('Each external link needs a label and HTTPS URL.');return {name:val('name'),country:val('country'),genres:val('genres').split(',').map(s=>s.trim()).filter(Boolean),description:val('description'),...readBiography(),links,billingOrder:Number(val('billingOrder')),status:val('status'),unlisted:$('unlisted').checked,noindex:$('noindex').checked,logo:val('logoPath')?{path:val('logoPath'),width:Number(val('logoWidth')),height:Number(val('logoHeight'))}:null,image:val('photoId')?photo():null};}
form.onsubmit=async e=>{e.preventDefault();if(busy||orderDraft||!editable())return;toggleBusy(true);try{
  cancelLogoLookup();
  if(!val('logoPath')&&!manualLogo) await findMatchingLogo(false);
  if(val('logoPath')&&!logoDimensionsComplete()) await detectLogo(false,false);
  cancelPhotoLookup();
  let photoNote='';
  if(!val('photoId')&&!manualPhoto&&state.cloudinaryConfigured&&matchingPhotoId(year,val('slug'))){
    try{if(!await findMatchingPhoto(false))photoNote=' No matching promotional photo was assigned.';}catch(e){photoNote=' Photo lookup failed; saved without a photo. '+e.message;}
  }
  if(val('photoId')){
    updatePhotoSuggestion();
    if(!photoDimensionsComplete()&&state.cloudinaryConfigured) await detectPhoto(false,false).catch(e=>{throw new Error(e.message+' Enter dimensions manually or clear the Public ID to save without a photo.');});
    if(!photoDimensionsComplete()) throw new Error('Enter positive photo dimensions or clear the Public ID to save without a photo.');
    if(!val('photoPlaceholder')&&state.cloudinaryConfigured) {try{await detectPhoto(false,false);}catch(e){photoNote+=' Colour detection failed; the dark fallback will be used.';}}
    if(!val('photoPlaceholder')) photoNote+=' No photo colour saved; the dark fallback will be used.';
  }
  const a=readRecord();
  if(a.status==='published'&&(creating||record(selected)?.status!=='published')&&!confirm('Mark this artist published? It will be included in the next deployment.'))return;
  const id=val('artistId');state=await api('/api/edit',{action:'save',year,revision:state.revision,artistId:id,slug:val('slug'),create:creating,record:a});openArtist(id,true);msg('Saved to local JSON. A backup was created. Eleventy will rebuild if its development server is running.'+photoNote);
}catch(e){msg(e.message,true);}finally{toggleBusy(false);renderList();}};
$('delete').onclick=async()=>{if(busy||!editable()||creating||!confirm(`Delete ${record(selected).name} from ${year}? Its permanent artist identity and other years will be preserved.`))return;toggleBusy(true);try{state=await api('/api/edit',{action:'delete',year,revision:state.revision,artistId:selected});welcome();msg('Annual profile deleted. Backup created. Run a clean build before deploying removed pages.');}catch(e){msg(e.message,true);}finally{toggleBusy(false);renderList();}};
function preview(name,url){const img=$(name+'Image'),message=$(name+'Message');img.hidden=true;message.hidden=false;message.textContent='Loading preview…';img.onload=()=>{img.hidden=false;message.hidden=true;};img.onerror=()=>{img.hidden=true;message.hidden=false;message.textContent='Unable to load image. Check the asset path or public ID.';};img.src=url;}
function logoDimensionsComplete(){return ['logoWidth','logoHeight'].every(id=>Number.isSafeInteger(Number(val(id)))&&Number(val(id))>0);}
function logoNotice(text){const img=$('logoImage');img.onload=null;img.onerror=null;img.removeAttribute('src');img.hidden=true;$('logoMessage').hidden=false;$('logoMessage').textContent=text;}
async function detectLogo(force=false,showPreview=true,candidate=''){
  const path=candidate||val('logoPath');if(!path)throw new Error('Enter a local SVG path.');
  const request=++logoRequest,url=`/api/logo?${new URLSearchParams({year:String(year),path})}`;
  const before=[val('logoWidth'),val('logoHeight')];
  const current=()=>request===logoRequest;
  if(showPreview)logoNotice(candidate?'Looking for matching SVG…':'Reading SVG dimensions…');
  try {
    const response=await fetch(url);if(!current())return;
    if(candidate&&response.status===404){if(showPreview)logoNotice('No matching SVG found. Expected: '+candidate);return;}
    if(!response.ok){const data=await response.json().catch(()=>({}));throw new Error(data.error||'Unable to read SVG.');}
    const source=await response.text();if(!current())return;
    if(candidate){if(val('logoPath')||manualLogo)return;$('logoPath').value=candidate;autoLogoPath=candidate;setDirty(true);}
    const doc=new DOMParser().parseFromString(source,'image/svg+xml');
    if(doc.querySelector('parsererror'))throw new Error('Invalid SVG XML.');
    let dims;
    try{dims=svgDimensions(doc.documentElement);}catch(e){if(showPreview&&logoDimensionsComplete()){preview('logo',url);msg('SVG preview loaded using manually entered dimensions. '+e.message);return;}throw e;}
    if(editable()&&(force||!logoDimensionsComplete())&&before.every((v,i)=>v===val(['logoWidth','logoHeight'][i]))){
      $('logoWidth').value=dims.width;$('logoHeight').value=dims.height;setDirty(true);
    }
    if(showPreview)preview('logo',url);
  }catch(e){if(!current())return;if(showPreview)logoNotice(e.message);throw e;}
}
function scheduleLogoLookup(){
  if(!editable()||form.hidden||busy||orderDraft||manualLogo)return;
  const candidate=matchingLogoPath(year,val('slug'));
  if(autoLogoPath&&autoLogoPath!==candidate){
    cancelLogoLookup();autoLogoPath='';$('logoPath').value='';$('logoWidth').value='';$('logoHeight').value='';logoNotice('Looking for matching SVG…');
  }
  if(val('logoPath'))return;
  cancelLogoLookup();
  if(!candidate){logoNotice('Enter an artist name or URL slug to find its logo.');return;}
  logoTimer=setTimeout(()=>findMatchingLogo().catch(()=>{}),250);
}
async function findMatchingLogo(showPreview=true){
  clearTimeout(logoTimer);logoTimer=undefined;
  if(!editable()||form.hidden||manualLogo||val('logoPath'))return;
  const candidate=matchingLogoPath(year,val('slug'));
  if(!candidate){if(showPreview)logoNotice('Enter a valid artist URL slug first.');return;}
  await detectLogo(false,showPreview,candidate);
}
$('logoFind').onclick=()=>{
  if(busy||!editable())return;
  if(val('logoPath')){msg('A logo is already assigned. Clear its path first to find a matching SVG.');return;}
  manualLogo=false;cancelLogoLookup();findMatchingLogo().catch(()=>{});
};
$('logoPath').addEventListener('input',()=>{cancelLogoLookup();manualLogo=true;autoLogoPath='';$('logoWidth').value='';$('logoHeight').value='';logoNotice(val('logoPath')?'Dimensions will be detected when you leave this field.':'Logo cleared. Use Find matching logo to restore automatic lookup.');});
$('logoPath').addEventListener('change',()=>{if(val('logoPath')&&!busy&&editable())detectLogo().catch(()=>{});});
$('logoPreview').onclick=()=>{if(!busy)detectLogo(editable()).catch(e=>{if(!val('logoPath'))logoNotice(e.message);});};
// Photo discovery mirrors SVG lookup, but uses the original dimensions returned by Cloudinary.
let photoRequest=0,photoTimer,autoPhotoId='',manualPhoto=false,autoPhotoAlt=true;
function cancelPhotoLookup(){clearTimeout(photoTimer);photoTimer=undefined;photoRequest++;}
function photoDimensionsComplete(){return ['photoWidth','photoHeight'].every(id=>Number.isSafeInteger(Number(val(id)))&&Number(val(id))>0);}
function photoNotice(text){const img=$('photoImage');img.onload=null;img.onerror=null;img.removeAttribute('src');img.hidden=true;$('photoMessage').hidden=false;$('photoMessage').textContent=text;}
function updatePhotoSuggestion(){
  $('photoId').placeholder=matchingPhotoId(year,val('slug'))||`${year}/bands/artist/promo`;
  if(editable()&&(autoPhotoAlt||!val('photoAlt'))){const text=defaultPhotoAlt(val('name'));if(val('photoAlt')!==text){$('photoAlt').value=text;autoPhotoAlt=true;if(val('photoId'))setDirty(true);}}
}
function clearPhotoDimensions(){for(const id of ['photoWidth','photoHeight','photoVersion','photoPlaceholder'])$(id).value='';}
async function detectPhoto(force=false,showPreview=true,candidate=''){
  const id=candidate||val('photoId');if(!id)throw new Error('Enter a Cloudinary Public ID first.');
  const request=++photoRequest,version=candidate?'':val('photoVersion');
  const before=[val('photoWidth'),val('photoHeight')],beforeColor=val('photoPlaceholder');
  const current=()=>request===photoRequest;
  if(showPreview)photoNotice(candidate?'Looking for matching photo…':'Reading original photo dimensions…');
  try{
    const data=await api('/api/photo-info',{year,image:{id,includeColor:force||!beforeColor,...(version?{version}:{})}});
    if(!current())return false;
    if(!data.found){if(showPreview||candidate)photoNotice('No photo found. Expected: '+id);if(!candidate)throw new Error('Cloudinary photo not found: '+id);return false;}
    if(candidate){if(val('photoId')||manualPhoto)return false;$('photoId').value=id;autoPhotoId=id;setDirty(true);}
    if(editable()&&(force||!photoDimensionsComplete())&&before.every((v,i)=>v===val(['photoWidth','photoHeight'][i]))){
      $('photoWidth').value=data.width;$('photoHeight').value=data.height;setDirty(true);
    }
    if(editable()&&data.placeholder&&beforeColor===val('photoPlaceholder')&&(force||!beforeColor)) { $('photoPlaceholder').value=data.placeholder;setDirty(true); }
    $('photoColorStatus').textContent=data.placeholderError?'Colour lookup failed: '+data.placeholderError:val('photoPlaceholder')?'Saved when you save this artist.':'No colour detected; using dark fallback.';
    updatePhotoSuggestion();
    if(showPreview)preview('photo',data.url);
    return true;
  }catch(e){if(!current())return false;photoNotice(e.message);throw e;}
}
function schedulePhotoLookup(){
  if(!editable()||form.hidden||busy||orderDraft||manualPhoto||!state.cloudinaryConfigured)return;
  const candidate=matchingPhotoId(year,val('slug'));
  if(autoPhotoId&&autoPhotoId!==candidate){cancelPhotoLookup();autoPhotoId='';$('photoId').value='';clearPhotoDimensions();photoNotice('Looking for matching photo…');}
  if(val('photoId'))return;
  cancelPhotoLookup();
  if(!candidate){photoNotice('Enter an artist name or URL slug to find its photo.');return;}
  photoTimer=setTimeout(()=>findMatchingPhoto().catch(()=>{}),300);
}
async function findMatchingPhoto(showPreview=true){
  clearTimeout(photoTimer);photoTimer=undefined;
  if(!editable()||form.hidden||manualPhoto||val('photoId')||!state.cloudinaryConfigured)return false;
  const candidate=matchingPhotoId(year,val('slug'));
  if(!candidate){if(showPreview)photoNotice('Enter a valid artist URL slug first.');return false;}
  return detectPhoto(false,showPreview,candidate);
}
$('photoFind').onclick=()=>{if(busy||!editable())return;if(val('photoId')){msg('A photo is already assigned. Clear its Public ID first to find the matching photo.');return;}if(!state.cloudinaryConfigured){photoNotice('Cloudinary is not configured.');return;}manualPhoto=false;cancelPhotoLookup();findMatchingPhoto().catch(()=>{});};
$('photoId').addEventListener('input',()=>{cancelPhotoLookup();manualPhoto=true;autoPhotoId='';clearPhotoDimensions();photoNotice(val('photoId')?'Dimensions will be detected when you leave this field.':'Photo cleared. Use Find matching photo to restore automatic lookup.');});
$('photoId').addEventListener('change',()=>{if(val('photoId')&&!busy&&editable()&&state.cloudinaryConfigured)detectPhoto().catch(()=>{});});
$('photoAlt').addEventListener('input',()=>{autoPhotoAlt=!val('photoAlt');});
$('photoVersion').addEventListener('input',()=>{cancelPhotoLookup();$('photoPlaceholder').value='';$('photoColorStatus').textContent='';photoNotice('Version changed. Use Detect dimensions to refresh metadata.');});
$('photoVersion').addEventListener('change',()=>{if(val('photoId')&&!busy&&editable()&&state.cloudinaryConfigured)detectPhoto(true).catch(()=>{});});
$('photoDetect').onclick=()=>{if(!busy&&editable())detectPhoto(true).catch(e=>photoNotice(e.message));};
// Previewing an assigned photo also fills missing metadata, without replacing manual colours.
async function loadPhotoPreview(){
  if(busy||!val('photoId')||!state.cloudinaryConfigured)return;
  if(editable()&&(!photoDimensionsComplete()||!val('photoPlaceholder'))){
    try{await detectPhoto();}catch{} // detectPhoto already displays a contextual error.
    return;
  }
  const request=++photoRequest;
  try{const data=await api('/api/photo',{year,image:photo()});if(request===photoRequest)preview('photo',data.url);}
  catch(e){if(request===photoRequest)photoNotice(e.message);}
}
$('photoPreview').onclick=loadPhotoPreview;
// Run only while the editor is locked, before any form is opened or restored.
// The local API retains its revision check, backups and per-photo failure reporting.
async function syncMissingPhotoColors(){
  const status=$('photoColorsStatus');
  if(!editable()||!state.cloudinaryConfigured||!annual().artists.some(a=>a.image?.id&&!a.image.placeholder)){status.textContent='';return;}
  status.textContent='Automatically detecting missing photo colours…';
  try{
    const next=await api('/api/photo-colors',{year,revision:state.revision});
    const result=next.photoColors;state=next;
    status.textContent=`${result.updated} photo colours saved automatically.${result.failures.length?' '+result.failures.map(f=>f.name+': '+f.error).join('; ')+'. Failed photos will be retried on reload.':''}`;
  }catch(e){status.textContent='Automatic photo colours: '+e.message+' Reload to retry.';}
}
window.addEventListener('beforeunload',e=>{if(dirty||orderChanged()){e.preventDefault();e.returnValue='';}});window.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'&&state&&editable()){if(orderDraft){e.preventDefault();saveOrder();}else if(!form.hidden){e.preventDefault();if(!busy)form.requestSubmit();}}});
try{state=await api('/api/state');year=state.currentEdition;toggleBusy(true);await syncMissingPhotoColors();renderEditions();welcome();toggleBusy(false);}catch(e){msg(e.message,true);$('new').disabled=true;$('reload').disabled=true;}
