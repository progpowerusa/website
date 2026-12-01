const $=id=>document.getElementById(id);
let state, busy=false;
const form=$('form');
const current=()=>Object.fromEntries([...$('switches').querySelectorAll('input')].map(input=>[input.name,input.checked]));
const dirty=()=>!!state&&Object.entries(current()).some(([key,value])=>state.visibility[key]!==value);
function message(text='',error=false){$('message').textContent=text;$('message').classList.toggle('message--error',error);}
function sync(){
  $('fields').disabled=busy;$('reload').disabled=busy;$('save').disabled=busy||!dirty();$('revert').disabled=busy||!dirty();$('dirty').textContent=dirty()?'Unsaved changes':'';
  for(const input of $('switches').querySelectorAll('input')) input.parentElement.querySelector('.nav-switch__status').textContent=input.checked?'Visible':'Hidden';
}
function render(){
  $('switches').replaceChildren();
  for(const {key,label} of state.items){
    const row=document.createElement('label'),name=document.createElement('span'),control=document.createElement('span'),status=document.createElement('span'),input=document.createElement('input');
    row.className='nav-switch';name.className='nav-switch__name';name.id=`nav-label-${key}`;name.textContent=label;control.className='nav-switch__control';status.className='nav-switch__status';status.setAttribute('aria-hidden','true');
    input.type='checkbox';input.setAttribute('role','switch');input.setAttribute('aria-labelledby',name.id);input.name=key;input.checked=state.visibility[key];control.append(status,input);row.append(name,control);$('switches').append(row);
  }
  form.hidden=false;sync();
}
async function api(body){
  const response=await fetch('/api/navigation',body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json','X-Editor-Token':state.token},body:JSON.stringify(body)});
  const data=await response.json();if(!response.ok){const e=new Error(data.error||`Request failed (${response.status})`);e.status=response.status;throw e;}return data;
}
async function load(){busy=true;sync();try{state=await api();render();message();}catch(e){message(e.message,true);}finally{busy=false;sync();}}
form.addEventListener('change',()=>{sync();message();});
form.addEventListener('submit',async e=>{
  e.preventDefault();if(busy||!dirty())return;const body={revision:state.revision,visibility:current()};busy=true;sync();
  try{
    let saved;
    try{saved=await api(body);}catch(error){
      if(error.status!==403||error.message!=='Invalid editor authorization.')throw error;
      // Refresh only the token; keep the original revision and unsaved switches.
      const fresh=await api();state.token=fresh.token;saved=await api(body);
    }
    state=saved;render();message('Navigation saved. Refresh the website after Eleventy rebuilds.');
  }catch(error){message(error.message,true);}finally{busy=false;sync();}
});
$('revert').onclick=()=>{if(!busy){render();message('Unsaved changes discarded.');}};
$('reload').onclick=()=>{if(!busy&&(!dirty()||confirm('Discard unsaved navigation changes?')))load();};
window.addEventListener('beforeunload',e=>{if(dirty()){e.preventDefault();e.returnValue='';}});
window.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'&&!form.hidden){e.preventDefault();if(!busy&&dirty())form.requestSubmit();}});
await load();
