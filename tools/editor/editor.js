import { svgDimensions, matchingLogoPath } from './logo-dimensions.js';
const $=id=>document.getElementById(id);
let state,year,selected=null,creating=false,dirty=false,busy=false,autoId=true,autoSlug=true;
const form=$('form');
const fields=['name','artistId','slug','country','genres','description','biography','logoPath','logoWidth','logoHeight','photoId','photoAlt','photoWidth','photoHeight','photoFit','photoVersion','billingOrder','status'];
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
function toggleBusy(value){busy=value;$('save').disabled=value||!editable();$('delete').disabled=value||!editable();$('new').disabled=value||!editable();$('reload').disabled=value;$('edition').disabled=value;form.querySelector('fieldset').disabled=value||!editable();$('revert').disabled=value;}
function renderList(){const list=$('list');list.replaceChildren();const q=val('search').toLowerCase(),status=val('filter');const all=[...annual().artists].sort((a,b)=>(a.billingOrder??999)-(b.billingOrder??999)||a.name.localeCompare(b.name));$('count').textContent=`(${all.length})`;const shown=all.filter(a=>(status==='all'||a.status===status)&&[a.name,a.country,...(a.genres??[])].join(' ').toLowerCase().includes(q));for(const a of shown){const li=document.createElement('li'),button=document.createElement('button'),name=document.createElement('span'),meta=document.createElement('small');button.type='button';button.disabled=busy;button.setAttribute('aria-current',String(!creating&&selected===a.artistId));name.textContent=a.name;meta.textContent=`${a.billingOrder??999} · ${a.status}${a.unlisted?' · hidden':''}`;button.append(name,meta);button.onclick=()=>{if(!busy&&abandon())openArtist(a.artistId);};li.append(button);list.append(li);}$('empty-list').textContent=shown.length?'':all.length?'No matching artists.':'No artists yet. Add the first profile.';}
function renderEditions(){$('edition').replaceChildren(...state.editions.map(e=>option(String(e.year),`${e.year}${e.editable?' · active':' · read-only'}`)));$('edition').value=String(year);$('new').disabled=!editable();$('cloud-status').textContent=state.cloudinaryConfigured?'Cloudinary configured. Preview requests use Cloudinary bandwidth.':'Cloudinary is not configured. You can save draft image references, but publishing a photo requires a configured account.';renderList();}
let logoRequest=0,logoTimer,autoLogoPath='',manualLogo=false;
function cancelLogoLookup(){clearTimeout(logoTimer);logoTimer=undefined;logoRequest++;}
function resetMedia(){cancelLogoLookup();autoLogoPath='';manualLogo=false;for(const name of ['logo','photo']){const img=$(name+'Image');img.onload=null;img.onerror=null;img.removeAttribute('src');img.hidden=true;$(name+'Message').hidden=false;$(name+'Message').textContent='No preview loaded.';}}
function updateRoute(){const slug=val('slug');$('route').textContent=slug?`/${year}/bands/${slug}/`:'Permanent URL appears here.';$('description-count').textContent=`${$('description').value.length} characters`;}
function renderPerformances(id){const list=$('performances');list.replaceChildren();const items=annual().performances.filter(p=>p.artistId===id);for(const p of items){const li=document.createElement('li');li.textContent=[p.dayId||'Day TBD',p.stageId||'Stage TBD',p.start||'Time TBD',p.end,p.status].filter(Boolean).join(' · ');list.append(li);}if(!items.length){const li=document.createElement('li');li.textContent='No associated performances.';list.append(li);}}
function fill(a={},id='',slug=''){for(const key of fields)$(key).value='';$('artistId').value=id;$('slug').value=slug;for(const k of ['name','country','description'])$(k).value=a[k]??'';$('genres').value=(a.genres??[]).join(', ');$('biography').value=(a.biography??[]).join('\n\n');fillLinks(a.links??[]);$('billingOrder').value=a.billingOrder??999;$('status').value=a.status??'draft';$('unlisted').checked=!!a.unlisted;$('noindex').checked=!!a.noindex;$('logoPath').value=a.logo?.path??'';$('logoWidth').value=a.logo?.width??'';$('logoHeight').value=a.logo?.height??'';$('photoId').value=a.image?.id??'';$('photoAlt').value=a.image?.alt??'';$('photoWidth').value=a.image?.width??'';$('photoHeight').value=a.image?.height??'';$('photoFit').value=a.image?.fit??'preserve';$('photoVersion').value=a.image?.version??'';resetMedia();renderPerformances(id);updateRoute();}
function openArtist(id=null,skipLogoLookup=false){selected=id;creating=id===null;autoId=creating;autoSlug=creating;const a=id?record(id):null;const ident=id?identity(id):null;$('welcome').hidden=true;form.hidden=false;fill(a??{},id??'',ident?.slug??'');$('heading').textContent=a?.name??'New artist';$('mode').textContent=editable()?(creating?'NEW ANNUAL PROFILE':'EDIT ANNUAL PROFILE'):'HISTORICAL PROFILE · READ ONLY';$('identity-fields').hidden=!creating;$('reuse').replaceChildren(option('','New identity'),...state.registry.filter(i=>!record(i.id)).map(i=>option(i.id,`${i.id} (${i.slug})`)));$('artistId').readOnly=!creating;$('slug').readOnly=!creating;$('delete').hidden=creating||!editable();$('preview').hidden=creating;$('preview').href=creating?'#':`http://localhost:8080/${year}/bands/${encodeURIComponent(ident.slug)}/`;$('save').hidden=!editable();$('revert').hidden=!editable();toggleBusy(false);setDirty(false);renderList();msg();if(skipLogoLookup)manualLogo=!val('logoPath');else scheduleLogoLookup();}
function welcome(){cancelLogoLookup();selected=null;creating=false;form.hidden=true;$('welcome').hidden=false;setDirty(false);msg();renderList();}
const slugify=s=>s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
$('name').addEventListener('input',()=>{if(creating&&!val('reuse')){if(autoId)$('artistId').value=slugify(val('name'));if(autoSlug)$('slug').value=slugify(val('name'));scheduleLogoLookup();}});
$('artistId').addEventListener('input',()=>{autoId=false;});$('slug').addEventListener('input',()=>{autoSlug=false;scheduleLogoLookup();});
$('reuse').addEventListener('change',()=>{const i=identity(val('reuse'));$('artistId').value=i?.id??slugify(val('name'));$('slug').value=i?.slug??slugify(val('name'));$('artistId').readOnly=!!i;$('slug').readOnly=!!i;autoId=!i;autoSlug=!i;updateRoute();scheduleLogoLookup();});
form.addEventListener('input',()=>{setDirty(true);updateRoute();});form.addEventListener('change',()=>{setDirty(true);updateRoute();});
$('search').oninput=renderList;$('filter').onchange=renderList;
$('edition').onchange=()=>{if(busy||!abandon()){$('edition').value=String(year);return;}year=Number(val('edition'));renderEditions();welcome();};
$('new').onclick=()=>{if(!busy&&abandon()){openArtist();$('name').focus();}};
$('revert').onclick=()=>{if(!busy&&abandon())creating?openArtist():openArtist(selected);};
$('reload').onclick=async()=>{if(busy||!abandon())return;toggleBusy(true);try{state=await api('/api/state');if(!state.records[year])year=state.currentEdition;renderEditions();if(selected&&record(selected))openArtist(selected);else welcome();msg('Files reloaded.');}catch(e){msg(e.message,true);}finally{toggleBusy(false);renderList();}};
function photo(){return {id:val('photoId'),alt:val('photoAlt'),width:Number(val('photoWidth')),height:Number(val('photoHeight')),fit:val('photoFit'),...(val('photoVersion')?{version:val('photoVersion')}:{})};}
function guessLabel(value){try{const host=new URL(value).hostname.toLowerCase().replace(/^www\./,'');const platforms=[['facebook.com','Facebook'],['instagram.com','Instagram'],['spotify.com','Spotify'],['youtube.com','YouTube'],['youtu.be','YouTube'],['bandcamp.com','Bandcamp'],['soundcloud.com','SoundCloud'],['tiktok.com','TikTok'],['x.com','X'],['twitter.com','X']];return platforms.find(([domain])=>host===domain||host.endsWith('.'+domain))?.[1]??'Official website';}catch{return '';}}
function addLink(link={}){const row=document.createElement('div');row.className='link-row';const label=document.createElement('input'),url=document.createElement('input'),remove=document.createElement('button');label.setAttribute('aria-label','Link label');label.placeholder='Label';label.value=link.label??'';label.className='link-label';url.setAttribute('aria-label','Link URL');url.placeholder='https://';url.type='url';url.value=link.url??'';url.className='link-url';remove.type='button';remove.textContent='Remove';remove.setAttribute('aria-label','Remove link');let suggested=!label.value.trim();label.addEventListener('input',()=>{suggested=!label.value.trim();});url.addEventListener('input',()=>{if(suggested)label.value=guessLabel(url.value);});remove.onclick=()=>{row.remove();setDirty(true);};row.append(label,url,remove);$('linkRows').append(row);return url;}
function fillLinks(links){$('linkRows').replaceChildren();for(const link of links)addLink(link);}
$('addLink').onclick=()=>{addLink().focus();setDirty(true);};
function readRecord(){const links=[...$('linkRows').querySelectorAll('.link-row')].map(row=>({label:row.querySelector('.link-label').value.trim(),url:row.querySelector('.link-url').value.trim()})).filter(l=>l.label||l.url);for(const l of links)if(!l.label||!l.url)throw new Error('Each external link needs a label and HTTPS URL.');return {name:val('name'),country:val('country'),genres:val('genres').split(',').map(s=>s.trim()).filter(Boolean),description:val('description'),biography:val('biography').split(/\n\s*\n/).map(s=>s.trim()).filter(Boolean),links,billingOrder:Number(val('billingOrder')),status:val('status'),unlisted:$('unlisted').checked,noindex:$('noindex').checked,logo:val('logoPath')?{path:val('logoPath'),width:Number(val('logoWidth')),height:Number(val('logoHeight'))}:null,image:val('photoId')?photo():null};}
form.onsubmit=async e=>{e.preventDefault();if(busy||!editable())return;toggleBusy(true);try{
  cancelLogoLookup();
  if(!val('logoPath')&&!manualLogo) await findMatchingLogo(false);
  if(val('logoPath')&&!logoDimensionsComplete()) await detectLogo(false,false);
  const a=readRecord();
  if(a.status==='published'&&(creating||record(selected)?.status!=='published')&&!confirm('Mark this artist published? It will be included in the next deployment.'))return;
  const id=val('artistId');state=await api('/api/edit',{action:'save',year,revision:state.revision,artistId:id,slug:val('slug'),create:creating,record:a});openArtist(id,true);msg('Saved to local JSON. A backup was created. Eleventy will rebuild if its development server is running.');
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
  if(!editable()||form.hidden||busy||manualLogo)return;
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
$('photoPreview').onclick=async()=>{try{const data=await api('/api/photo',{year,image:photo()});preview('photo',data.url);}catch(e){msg(e.message,true);}};
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});window.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'&&!form.hidden&&editable()){e.preventDefault();if(!busy)form.requestSubmit();}});
try{state=await api('/api/state');year=state.currentEdition;renderEditions();welcome();toggleBusy(false);}catch(e){msg(e.message,true);$('new').disabled=true;$('reload').disabled=true;}
