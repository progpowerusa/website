import { assetKey } from './asset-utils.js';
import { createHash } from 'node:crypto';
export const escapeXml = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const positive = value => { const s=String(value??'').trim(); if(!/^(?:\d+(?:\.\d*)?|\.\d+)(?:px)?$/i.test(s)) return null; const n=Number(s.replace(/px$/i,'')); return Number.isFinite(n)&&n>0?n:null; };
export function geometry(attrs) {
  let box;
  if(attrs.viewBox!=null) {
    box=String(attrs.viewBox).trim().split(/[\s,]+/).map(Number);
    if(box.length!==4||!box.every(Number.isFinite)||box[2]<=0||box[3]<=0) throw new Error('Invalid SVG viewBox');
  } else {
    const w=positive(attrs.width),h=positive(attrs.height);
    if(!w||!h) throw new Error('SVG needs a viewBox or numeric width and height');
    box=[0,0,w,h];
  }
  return {viewBox:box.join(' '),width:box[2],height:box[3]};
}
export function spriteLocation(key) {
  key=assetKey(key);
  let m=key.match(/^svg\/sprite\/(.+)\.svg$/i);
  if(m) return {group:'general',name:m[1],output:'svg/sprites/general.svg'};
  m=key.match(/^editions\/(\d{4})\/logos\/(.+)\.svg$/i);
  if(m) return {group:m[1],name:m[2],output:`editions/${m[1]}/sprites/artists.svg`};
  return null;
}
export const symbolId=key=>'s-'+createHash('sha256').update(key).digest('hex').slice(0,20);
const childrenOf=node=>node.children||[];
export function walk(node,fn) { if(node.type==='element') fn(node); for(const child of childrenOf(node)) walk(child,fn); }
export function svgRoot(root) {
  const elements=childrenOf(root).filter(n=>n.type==='element');
  if(elements.length!==1||elements[0].name!=='svg') throw new Error('Expected exactly one SVG root');
  return elements[0];
}
const allowed=new Set('svg symbol g defs path rect circle ellipse line polyline polygon text tspan textPath title desc linearGradient radialGradient stop pattern clipPath mask filter feBlend feColorMatrix feComponentTransfer feComposite feConvolveMatrix feDiffuseLighting feDisplacementMap feDistantLight feDropShadow feFlood feFuncA feFuncB feFuncG feFuncR feGaussianBlur feMerge feMergeNode feMorphology feOffset fePointLight feSpecularLighting feSpotLight feTile feTurbulence marker use switch'.split(' '));
const cssUrls=/url\(\s*(['"]?)([^)'"\s]+)\1\s*\)/gi;
function checkCss(value) {
  if(/@import|\\|\/\*|(?:expression|var)\s*\(/i.test(value)) throw new Error('Unsupported CSS in sprite; use static presentation attributes');
  const remaining=value.replace(cssUrls,(_m,_q,target)=>{if(!target.startsWith('#')) throw new Error('External SVG resource is not allowed in a sprite');return '';});
  if(/url\s*\(/i.test(remaining)) throw new Error('Unsupported SVG URL syntax');
}
export function stripLegacySvgDoctype(source) {
  // Illustrator sometimes exports the standard SVG 1.0/1.1 public DTD.
  // Remove only that known declaration; never resolve external DTDs or entities.
  return source.replace(/<!DOCTYPE\s+svg\s+PUBLIC\s+(["'])-\/\/W3C\/\/DTD SVG 1\.[01]\/\/EN\1\s+(["'])https?:\/\/www\.w3\.org\/Graphics\/SVG\/1\.[01]\/DTD\/svg1[01]\.dtd\2\s*>/i,'');
}
export function rejectUnsafeSource(source) {
  if(/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(source)) throw new Error('DOCTYPE and entity declarations are not supported');
}
// Static artwork only. Validate before SVGO CSS inlining and again after it.
export function validateSprite(root,{allowStyle=false,allowImage=false}={}) {
  const svg=svgRoot(root);
  walk(svg,node=>{
    if(!(allowed.has(node.name)||(allowStyle&&node.name==='style')||(allowImage&&node.name==='image')||node.name==='metadata')) throw new Error(`Unsupported sprite element <${node.name}>; use inline or image mode`);
    if(node.name==='style') for(const child of childrenOf(node)) if(child.value) checkCss(child.value);
    for(const [key,value] of Object.entries(node.attributes||{})) {
      if(/^on/i.test(key)) throw new Error(`Event handler ${key} is not allowed in a sprite`);
      if(/^(?:href|xlink:href)$/i.test(key)&&!/^#[^\s]+$/.test(value)) {
        if(!(allowImage&&node.name==='image'&&/^(?:https?:\/\/[^\s]+|data:image\/(?:png|jpeg|gif|webp|avif);base64,[a-z0-9+/=]+)$/i.test(value))) throw new Error('Only local fragment references or supported raster images are allowed');
      }
      if(key==='xml:base'||key==='src') throw new Error(`Unsupported sprite attribute ${key}`);
      if(key==='style'||/url\s*\(/i.test(value)) checkCss(value);
    }
  });
}
export function removeMetadata(node) {
  if(!node.children) return;
  node.children=node.children.filter(c=>!['comment','instruction','doctype'].includes(c.type)&&!(c.type==='element'&&(c.name==='metadata'||/^(?:sodipodi|inkscape|adobe|i|a):/.test(c.name))));
  for(const c of node.children) removeMetadata(c);
  if(node.type==='element') for(const key of Object.keys(node.attributes||{})) if(/^(?:xmlns:(?:sodipodi|inkscape|adobe|i|a)|(?:sodipodi|inkscape|adobe|i|a):)/.test(key)) delete node.attributes[key];
}
export function namespaceIds(svg,prefix,{allowWhitespaceIds=false,allowImage=false}={}) {
  const ids=new Map();
  walk(svg,node=>{const id=node.attributes?.id;if(id!=null){if(!id||(!allowWhitespaceIds&&/\s/.test(id))||ids.has(id))throw new Error(`Invalid or duplicate SVG ID: ${id}`);ids.set(id,`${prefix}-${ids.size+1}`);}});
  const ref=id=>{if(!ids.has(id)) throw new Error(`Unresolved SVG fragment #${id}`);return ids.get(id);};
  walk(svg,node=>{
    for(const [key,val] of Object.entries(node.attributes||{})) {
      let value=val;
      if(key==='id') value=ref(val);
      else if(/^(?:href|xlink:href)$/i.test(key)) {
        if(!(allowImage&&node.name==='image'&&!val.startsWith('#'))) value='#'+ref(val.slice(1));
      }
      else if(['aria-labelledby','aria-describedby'].includes(key)) value=val.trim().split(/\s+/).map(ref).join(' ');
      else if(/url\s*\(/i.test(val)) value=val.replace(cssUrls,(_m,_q,target)=>`url(#${ref(target.slice(1))})`);
      node.attributes[key]=value;
    }
  });
}
export function toSymbol(root,key) {
  const svg=svgRoot(root), dims=geometry(svg.attributes), id=symbolId(key);
  namespaceIds(svg,id);
  // Preserve root presentation attributes in a group; the symbol owns the viewBox.
  // Keeping the old root ID on the group also preserves any references to it.
  const attrs={...svg.attributes};
  for(const name of Object.keys(attrs)) if(name==='xmlns'||name.startsWith('xmlns:')||['viewBox','width','height','x','y','version','baseProfile','preserveAspectRatio','overflow'].includes(name)) delete attrs[name];
  const symbolAttrs={id,viewBox:dims.viewBox};
  for(const name of ['preserveAspectRatio','overflow']) if(svg.attributes[name]) symbolAttrs[name]=svg.attributes[name];
  const children=Object.keys(attrs).length?[{type:'element',name:'g',attributes:attrs,children:svg.children}]:svg.children;
  root.children=[{type:'element',name:'symbol',attributes:symbolAttrs,children}];
  return {...dims,id};
}
export function renderSvg(record, options={}) {
  if(!record) throw new Error('Unknown SVG');
  const label=options.label??'', decorative=options.decorative??!label;
  if(!decorative&&!String(label).trim()) throw new Error('Non-decorative SVG needs a label');
  const cls=escapeXml(options.className||'');
  let w=positive(options.width), h=positive(options.height);
  if(options.width!=null&&!w||options.height!=null&&!h) throw new Error('Invalid SVG render dimensions');
  if(w&&!h)h=w*record.height/record.width;
  if(h&&!w)w=h*record.width/record.height;
  w??=record.width;h??=record.height;
  const size=`width="${w}" height="${h}"`;
  if(record.url&&record.id&&options.mode!=='image') {
    const [x,y]=record.viewBox.split(' ');
    return `<svg${cls?` class="${cls}"`:''} viewBox="${escapeXml(record.viewBox)}" ${size} focusable="false" ${decorative?'aria-hidden="true"':`role="img" aria-label="${escapeXml(label)}"`}><use href="${escapeXml(record.url+'#'+record.id)}" x="${x}" y="${y}" width="${record.width}" height="${record.height}"/></svg>`;
  }
  if(!record.imageUrl) return decorative?'':escapeXml(label);
  return `<img${cls?` class="${cls}"`:''} src="${escapeXml(record.imageUrl)}" ${size} alt="${decorative?'':escapeXml(label)}">`;
}

// Default static inline artwork: no external sprite dependency, no duplicate IDs.
export function prepareInlineRoot(root,prefix,options={}) {
  const svg=svgRoot(root), dims=geometry(svg.attributes);
  validateSprite(root,{allowImage:true});
  namespaceIds(svg,prefix,{allowWhitespaceIds:true,allowImage:true});
  const attrs=svg.attributes;
  const label=options.label??'', decorative=options.decorative??!label;
  if(!decorative&&!String(label).trim())throw new Error('Non-decorative SVG needs a label');
  let w=positive(options.width),h=positive(options.height);
  if((options.width!=null&&!w)||(options.height!=null&&!h))throw new Error('Invalid SVG render dimensions');
  if(w&&!h)h=w*dims.height/dims.width;
  if(h&&!w)w=h*dims.width/dims.height;
  attrs.viewBox=dims.viewBox;attrs.width=String(w??dims.width);attrs.height=String(h??dims.height);
  if(options.className)attrs.class=[options.className,attrs.class].filter(Boolean).join(' ');
  attrs.xmlns??='http://www.w3.org/2000/svg';
  walk(svg,node=>{delete node.attributes.tabindex;delete node.attributes.focusable;});
  attrs.focusable='false';
  delete attrs['aria-labelledby'];delete attrs['aria-describedby'];delete attrs['aria-label'];delete attrs['aria-hidden'];delete attrs.role;
  if(decorative)attrs['aria-hidden']='true';
  else {attrs.role='img';attrs['aria-label']=String(label);}
  root.children=[svg];
  return dims;
}
