// Pure text transforms, shared by the local Markdown toolbar and its tests.
export const commands = [
  ['bold', 'B', 'Bold (Ctrl+B)'], ['italic', 'I', 'Italic (Ctrl+I)'],
  ['strike', 'S̶', 'Strikethrough'], ['h1', 'H1', 'Heading'], ['h2', 'H2', 'Subheading'],
  ['bullet', '• List', 'Bulleted list'], ['number', '1. List', 'Numbered list'],
  ['quote', '❝', 'Block quote'], ['code', '`Code`', 'Inline code'],
  ['link', 'Link', 'Insert link (Ctrl+K)'], ['rule', '―', 'Horizontal rule']
];

export function validLink(value) {
  if (typeof value !== 'string' || /[\s\\<>()\u0000-\u001f\u007f]/u.test(value)) return false;
  if (/^\/(?!\/)/.test(value) || value.startsWith('#')) return true;
  try { const u = new URL(value); return /^https:\/\//i.test(value) && u.protocol === 'https:' && !u.username && !u.password; } catch { return false; }
}

export function formatMarkdown(text, start, end, command, url) {
  const selected = text.slice(start,end);
  const replace = (from,to,insert,a=0,b=insert.length) => ({text:text.slice(0,from)+insert+text.slice(to),from,to,insert,start:from+a,end:from+b});
  const delimiters = {bold:'**',italic:'*',strike:'~~',code:'`'};
  if (Object.hasOwn(delimiters,command)) {
    const d=delimiters[command], n=d.length;
    if (selected.startsWith(d)&&selected.endsWith(d)&&selected.length>2*n) return replace(start,end,selected.slice(n,-n));
    if (selected && start>=n && text.slice(start-n,start)===d && text.slice(end,end+n)===d) return replace(start-n,end+n,selected);
    const value=selected||'text';
    return replace(start,end,d+value+d,n,n+value.length);
  }
  if (command==='link') {
    if (!validLink(url)) throw new Error('Use an HTTPS URL, a site-relative path or an anchor. Encode spaces and parentheses in URLs.');
    const label=(selected||'link text').replace(/\r?\n/g,' ').replace(/[\\\[\]]/g,'\\$&');
    return replace(start,end,`[${label}](${url})`,1,1+label.length);
  }
  if (command==='rule') {
    // Insert after any selected text rather than deleting it.
    start=end;
    const before=start===0||text.slice(0,start).endsWith('\n\n')?'':text[start-1]==='\n'?'\n':'\n\n';
    const after=end===text.length||text.slice(end).startsWith('\n\n')?'':text[end]==='\n'?'\n':'\n\n';
    const insert=before+'---'+after;
    return replace(start,end,insert,insert.length,insert.length);
  }
  if (!['h1','h2','bullet','number','quote'].includes(command)) throw new Error('Unknown Markdown action.');
  const from=start===0?0:text.lastIndexOf('\n',start-1)+1;
  const lineEnd=text.indexOf('\n',end>start&&text[end-1]==='\n'?end-1:end);
  const to=lineEnd===-1?text.length:lineEnd;
  const lines=text.slice(from,to).split('\n');
  const pattern={h1:/^# /,h2:/^## /,bullet:/^[-+*] /,number:/^\d+\. /,quote:/^> /}[command];
  const allMarked=lines.some(l=>l.trim())&&lines.filter(l=>l.trim()).every(l=>pattern.test(l));
  let index=0;
  const result=lines.map(line=>{
    if(!line.trim()&&lines.length>1)return line;
    if(allMarked)return line.replace(pattern,'');
    const clean=line.replace(/^(?:#{1,6} |[-+*] |\d+\. |> )/,'');
    const prefix={h1:'# ',h2:'## ',bullet:'- ',number:`${++index}. `,quote:'> '}[command];
    return prefix+(clean||'text');
  }).join('\n');
  return replace(from,to,result);
}

export function mountMarkdownToolbar(container, field, {enabled=()=>true,onError=()=>{},onApplied=()=>{}}={}) {
  function apply(command) {
    if (!enabled() || field.matches(':disabled') || field.readOnly) return;
    try {
      let url;
      if(command==='link') {url=window.prompt('Link destination (HTTPS, /path/ or #anchor):','https://');if(url===null)return;url=url.trim();}
      const result=formatMarkdown(field.value,field.selectionStart,field.selectionEnd,command,url);
      if(field.maxLength>=0&&result.text.length>field.maxLength) throw new Error('Formatting would exceed the maximum field length.');
      field.focus();
      // Preserve native undo when the browser supports insertText; otherwise use the native range API.
      field.setSelectionRange(result.from,result.to);
      let inserted=false;
      try { inserted=document.execCommand('insertText',false,result.insert); } catch {}
      if(!inserted&&field.value!==result.text) field.setRangeText(result.insert,result.from,result.to,'end');
      if(field.value!==result.text) field.value=result.text;
      field.setSelectionRange(result.start,result.end);
      onApplied();
      field.dispatchEvent(new Event('input',{bubbles:true}));
      onError('');
    }catch(e){onError(e.message);}
  }
  for(const [command,label,title] of commands){
    const button=document.createElement('button');button.type='button';button.className='markdown-editor__button';button.textContent=label;button.title=title;button.setAttribute('aria-label',title);button.dataset.command=command;
    // A pointer click keeps the textarea selection. Keyboard activation remains native.
    button.addEventListener('mousedown',e=>e.preventDefault());button.addEventListener('click',()=>apply(command));container.append(button);
  }
  field.addEventListener('keydown',e=>{
    if(!enabled()||!(e.ctrlKey||e.metaKey)||e.altKey||e.shiftKey)return;
    const command={b:'bold',i:'italic',k:'link'}[e.key.toLowerCase()];
    if(command){e.preventDefault();apply(command);}
  });
}
