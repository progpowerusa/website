import { mountMarkdownToolbar } from './markdown-toolbar.js';
const $=id=>document.getElementById(id);
const form=$('form'), val=id=>$(id).value.trim();
let state, year, selected=null, creating=false, dirty=false, busy=false, autoSlug=true, previewVersion=0, previewTimer;
const annual=()=>state.records[year].news;
const editable=()=>state.editions.find(e=>e.year===year)?.editable===true;
const record=id=>annual().find(a=>a.id===id);
const today=()=>new Date().toISOString().slice(0,10);
const slugify=s=>s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const paragraphs=s=>s.split(/\n\s*\n/).map(p=>p.trim()).filter(Boolean);
function msg(text='',error=false){$('message').textContent=text;$('message').classList.toggle('message--error',error);}
function setDirty(value){dirty=value;$('dirty').textContent=value?'Unsaved changes':'';}
function abandon(){return !dirty||confirm('Discard unsaved changes?');}
function option(value,label){const o=document.createElement('option');o.value=value;o.textContent=label;return o;}
async function api(path,body){const res=await fetch(path,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json','X-Editor-Token':state.token},body:JSON.stringify(body)});const d=await res.json();if(!res.ok)throw new Error(d.error||`Request failed (${res.status})`);return d;}
function toggleBusy(value){busy=value;for(const id of ['edition','reload','revert','bodyPreview'])$(id).disabled=value;for(const id of ['save','delete','new','fields'])$(id).disabled=value||!editable();renderList();}
function renderList(){const list=$('list');list.replaceChildren();const q=val('search').toLowerCase(),filter=val('filter');const all=[...annual()].sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||b.publishedAt.localeCompare(a.publishedAt)||a.title.localeCompare(b.title));$('count').textContent=`(${all.length})`;const shown=all.filter(a=>(filter==='all'||filter===a.status)&&[a.title,a.description,a.publishedAt].join(' ').toLowerCase().includes(q));for(const a of shown){const li=document.createElement('li'),btn=document.createElement('button'),title=document.createElement('span'),meta=document.createElement('small');btn.type='button';btn.disabled=busy;btn.setAttribute('aria-current',String(!creating&&selected===a.id));title.textContent=a.title;meta.textContent=`${a.pinned?'Pinned · ':''}${a.publishedAt} · ${a.status}${a.unlisted?' · hidden':''}`;btn.append(title,meta);btn.onclick=()=>{if(!busy&&abandon())openArticle(a.id);};li.append(btn);list.append(li);}$('empty-list').textContent=shown.length?'':all.length?'No matching articles.':'No articles yet. Add the first announcement.';}
function renderEditions(){$('edition').replaceChildren(...state.editions.map(e=>option(String(e.year),`${e.year}${e.editable?' · active':' · read-only'}`)));$('edition').value=String(year);$('cloud-status').textContent=state.cloudinaryConfigured?'Cloudinary configured. Photo previews use Cloudinary bandwidth.':'Cloudinary is not configured. Draft photo references may be saved; published photos require configuration.';}
function updateRoute(){$('route').textContent=val('articleId')?`/${year}/news/${val('articleId')}/`:'Permanent URL appears here.';$('description-count').textContent=`${$('description').value.length} characters`;}
function resetPreview(){clearTimeout(previewTimer);previewVersion++;$('summary-preview').textContent='No summary yet.';$('article-preview').textContent='No preview yet.';$('photoImage').removeAttribute('src');$('photoImage').hidden=true;$('photoMessage').hidden=false;$('photoMessage').textContent='No preview loaded.';}
function openArticle(id=null){$('load-error').textContent='';selected=id;creating=id===null;autoSlug=creating;const a=id?record(id):{};$('welcome').hidden=true;form.hidden=false;for(const k of ['title','description'])$(k).value=a[k]??'';$('articleId').value=a.id??'';$('publishedAt').value=a.publishedAt??today();$('modified').textContent=a.lastModified?`Last modified: ${a.lastModified}`:'Last modified is set on updates.';$('format').value=a.markdown!=null||creating?'markdown':'plain';$('body').value=a.markdown??(a.body??[]).join('\n\n');$('summaryMarkdown').value=a.summaryMarkdown??'';$('summary-details').open=!!a.summaryMarkdown;$('status').value=a.status??'draft';for(const k of ['pinned','unlisted','noindex'])$(k).checked=!!a[k];for(const [k,v] of Object.entries({photoId:a.image?.id,photoAlt:a.image?.alt,photoWidth:a.image?.width,photoHeight:a.image?.height,photoFit:a.image?.fit??'preserve',photoVersion:a.image?.version}))$(k).value=v??'';$('heading').textContent=a.title??'New article';$('mode').textContent=editable()?(creating?'NEW ARTICLE':'EDIT ARTICLE'):'HISTORICAL ARTICLE · READ ONLY';$('articleId').readOnly=!creating;$('preview').hidden=creating;$('preview').href=creating?'#':`http://localhost:8080/${year}/news/${encodeURIComponent(id)}/`;$('delete').hidden=creating||!editable();$('save').hidden=!editable();$('revert').hidden=!editable();resetPreview();updateRoute();setDirty(false);msg();toggleBusy(false);syncFormatting();queuePreview();}
function welcome(){selected=null;creating=false;form.hidden=true;$('welcome').hidden=false;resetPreview();setDirty(false);msg();toggleBusy(false);}
function photo(){return {id:val('photoId'),alt:val('photoAlt'),width:Number(val('photoWidth')),height:Number(val('photoHeight')),fit:val('photoFit'),...(val('photoVersion')?{version:val('photoVersion')}:{})};}
function readRecord(){const markdown=val('format')==='markdown';return {title:val('title'),description:val('description'),summaryMarkdown:val('summaryMarkdown')||null,publishedAt:val('publishedAt'),markdown:markdown?val('body'):null,body:markdown?[]:paragraphs(val('body')),status:val('status'),pinned:$('pinned').checked,unlisted:$('unlisted').checked,noindex:$('noindex').checked,image:val('photoId')?photo():null};}
$('title').oninput=()=>{if(creating&&autoSlug)$('articleId').value=slugify(val('title'));};$('articleId').oninput=()=>{autoSlug=false;};
form.addEventListener('input',e=>{if(e.target.id==='livePreview')return;setDirty(true);updateRoute();if(['body','summaryMarkdown','format'].includes(e.target.id)){syncFormatting();queuePreview();}});form.addEventListener('change',e=>{if(e.target.id==='livePreview')return;setDirty(true);updateRoute();if(e.target.id==='format'){syncFormatting();queuePreview();}});
$('search').oninput=renderList;$('filter').onchange=renderList;
$('edition').onchange=()=>{if(busy||!abandon()){$('edition').value=String(year);return;}year=Number(val('edition'));renderEditions();welcome();};
$('new').onclick=()=>{if(!busy&&abandon()){openArticle();$('title').focus();}};
$('revert').onclick=()=>{if(!busy&&abandon())openArticle(creating?null:selected);};
$('reload').onclick=async()=>{if(busy||!abandon())return;toggleBusy(true);try{state=await api('/api/state');if(!state.records[year])year=state.currentEdition;renderEditions();if(selected&&record(selected))openArticle(selected);else welcome();$('load-error').textContent='';msg('Files reloaded.');}catch(e){$('load-error').classList.add('message--error');$('load-error').textContent=e.message;}finally{toggleBusy(false);}};
form.onsubmit=async e=>{e.preventDefault();if(busy||!editable())return;const a=readRecord(),id=val('articleId');if(a.status==='published'&&(creating||record(selected)?.status!=='published')&&!confirm('Mark this article published for the next deployment? This does not deploy the website.'))return;toggleBusy(true);try{state=await api('/api/news',{action:'save',year,revision:state.revision,articleId:id,create:creating,record:a});openArticle(id);msg('Saved to local JSON. Preview after Eleventy rebuilds.');}catch(e){msg(e.message,true);}finally{toggleBusy(false);}};
$('delete').onclick=async()=>{if(busy||!editable()||creating||!selected||!confirm('Delete this annual article? Its public URL will be removed on the next deployment.'))return;toggleBusy(true);try{state=await api('/api/news',{action:'delete',year,revision:state.revision,articleId:selected});welcome();$('load-error').classList.remove('message--error');$('load-error').textContent='Article deleted. A backup was created. Run a clean build before deploying removed pages.';}catch(e){msg(e.message,true);}finally{toggleBusy(false);}};
function syncFormatting(){ $('body-toolbar').hidden=val('format')!=='markdown'; }
function queuePreview(){
  clearTimeout(previewTimer);previewVersion++;
  if(form.hidden)return;
  if($('livePreview').checked){previewTimer=setTimeout(renderPreviews,250);}
  else{$('article-preview').textContent='Preview is out of date. Render again.';$('summary-preview').textContent='Preview is out of date. Render again.';}
}
async function renderPreviews(){
  clearTimeout(previewTimer);const generation=++previewVersion;
  if(form.hidden)return;
  async function render(box,source,markdown){
    if(!source.trim()){box.textContent='Nothing to preview.';return;}
    try {
      if(markdown){const d=await api('/api/news-preview',{markdown:source});if(generation!==previewVersion)return;box.innerHTML=d.html;
        // The existing server renderer disables raw HTML, images and unsafe links.
        for(const a of box.querySelectorAll('a')){a.removeAttribute('href');a.setAttribute('aria-disabled','true');}
      }else{box.replaceChildren(...paragraphs(source).map(s=>{const p=document.createElement('p');p.textContent=s;return p;}));}
    }catch(e){if(generation===previewVersion)box.textContent=e.message;}
  }
  await Promise.all([render($('article-preview'),val('body'),val('format')==='markdown'),render($('summary-preview'),val('summaryMarkdown'),true)]);
}
const formatError=message=>{$('format-error').textContent=message;};
mountMarkdownToolbar($('body-toolbar'),$('body'),{enabled:()=>!busy&&editable()&&val('format')==='markdown',onError:formatError});
mountMarkdownToolbar($('summary-toolbar'),$('summaryMarkdown'),{enabled:()=>!busy&&editable(),onError:formatError});
$('bodyPreview').onclick=renderPreviews;
$('livePreview').onchange=()=>{if($('livePreview').checked)renderPreviews();else{clearTimeout(previewTimer);previewVersion++;}};
$('photoPreview').onclick=async()=>{const img=$('photoImage'),label=$('photoMessage'),id=selected,epoch=year;img.hidden=true;label.hidden=false;label.textContent='Loading preview…';try{const d=await api('/api/photo',{year,image:photo()});if(id!==selected||epoch!==year)return;img.onload=()=>{img.hidden=false;label.hidden=true;};img.onerror=()=>{img.hidden=true;label.hidden=false;label.textContent='Photo could not be loaded.';};img.src=d.url;}catch(e){label.textContent=e.message;}};
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
window.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'&&!form.hidden&&editable()){e.preventDefault();if(!busy)form.requestSubmit();}});
try{state=await api('/api/state');year=state.currentEdition;renderEditions();welcome();}catch(e){$('load-error').classList.add('message--error');$('load-error').textContent=e.message;}
