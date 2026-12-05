import { optimize } from 'svgo';
import { assetKey } from './asset-utils.js';
import { geometry, svgRoot, stripLegacySvgDoctype, rejectUnsafeSource, removeMetadata, validateSprite, toSymbol, spriteLocation, renderSvg, escapeXml, walk, prepareInlineRoot, symbolId } from './svg-model.js';
const plugin=(name,fn)=>({name,fn(root){fn(root);}});
function parse(source,plugins) { source=stripLegacySvgDoctype(source); rejectUnsafeSource(source); return optimize(source,{multipass:false,plugins}).data; }
export function makeSymbol(source,key) {
  let info;
  const markup=parse(source,[plugin('sprite-preflight',root=>{removeMetadata(root);validateSprite(root,{allowStyle:true});}),
    {name:'inlineStyles',params:{onlyMatchedOnce:false,removeMatchedSelectors:true}},'convertStyleToAttrs',
    plugin('sprite-symbol',root=>{validateSprite(root);info=toSymbol(root,key);})]);
  return {...info,markup};
}
export function inspectSvg(source) {
  let info;
  parse(source,[plugin('svg-geometry',root=>{info=geometry(svgRoot(root).attributes);})]);
  return info;
}
export function inlineSvg(source,options={}) {
  // Authored/trusted repository SVG only. Preserve IDs, animation, styles, links and viewBox.
  // Do not use this as a sanitizer for user-uploaded markup.
  return parse(source,[plugin('inline-svg',root=>{
    const svg=svgRoot(root);geometry(svg.attributes);
    walk(svg,node=>{
      if(['script','foreignobject','iframe','object','embed'].includes(node.name.toLowerCase())) throw new Error(`Unsafe inline SVG element: ${node.name}`);
      for(const [key,value] of Object.entries(node.attributes||{})) {
        if(/^on/i.test(key)||(/^(?:href|xlink:href|src)$/i.test(key)&&/^\s*(?:javascript|data|vbscript):/i.test(value.replace(/[\u0000-\u0020]/g,'')))) throw new Error(`Unsafe inline SVG attribute: ${key}`);
      }
    });
    // Strip document declaration and processing instructions, not internal artwork.
    root.children=[svg];
    if(options.className) svg.attributes.class=[svg.attributes.class,options.className].filter(Boolean).join(' ');
    if(options.decorative===true) {svg.attributes['aria-hidden']='true';svg.attributes.focusable='false';delete svg.attributes['aria-label'];delete svg.attributes['aria-labelledby'];}
    else if(options.label) {svg.attributes['aria-label']=String(options.label);delete svg.attributes['aria-labelledby'];delete svg.attributes['aria-hidden'];}
  })]);
}
// Static logos and icons: normalize Illustrator styles, validate, namespace every
// definition and local reference, and expose actual vector nodes in the HTML.
export function renderInlineArtwork(source,prefix,options={}) {
  return parse(source,[plugin('inline-preflight',root=>{removeMetadata(root);validateSprite(root,{allowStyle:true,allowImage:true});}),
    {name:'inlineStyles',params:{onlyMatchedOnce:false,removeMatchedSelectors:true}},'convertStyleToAttrs',
    plugin('inline-artwork',root=>prepareInlineRoot(root,prefix,options))]);
}
export async function buildSvgLibrary(sources,emit,{lab=false,warn=console.warn}={}) {
  const records=new Map(),groups=new Map();
  for(const [key,{source,url}] of [...sources].sort(([a],[b])=>a<b?-1:a>b?1:0)) {
    const location=spriteLocation(key)||(lab&&key==='svg/lab/sprite-fixture.svg'?{group:'lab',name:'fixture',output:'svg/lab/sprite.svg'}:null);
    if(!location)continue;
    try {
      const {markup,...meta}=makeSymbol(source,key);
      const record={...meta,...location,key,imageUrl:url,bytes:Buffer.byteLength(source)};
      records.set(key,record);
      if(!groups.has(location.output))groups.set(location.output,[]);
      groups.get(location.output).push({record,markup});
    } catch(error) {
      // Existing standalone asset remains usable; avoid breaking an entire artist lineup
      // for a logo with an unsupported Illustrator feature.
      warn(`SVG sprite fallback: ${key}: ${error.message}`);
      let dims=null;try{dims=inspectSvg(source);}catch{}
      records.set(key,{...dims,...location,key,imageUrl:url,bytes:Buffer.byteLength(source),error:error.message});
    }
  }
  for(const [output,items] of groups) {
    const xml=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">${items.map(i=>i.markup).join('')}</svg>`;
    const url=await emit(output,xml);
    for(const {record} of items)record.url=url;
  }
  // One unique prefix per occurrence, including repeated instances of the same source.
  // The library is recreated for every asset build; no runtime JS is involved.
  let occurrence=0;
  function byKey(key,options={}) {
    key=assetKey(key);const record=records.get(key), item=sources.get(key);
    if(item && options.mode!=='image' && options.mode!=='sprite') {
      try { return renderInlineArtwork(item.source,`pp-inline-${symbolId(key)}-${++occurrence}`,options); }
      catch(error) {
        // Do not silently substitute an external SVG when inline is requested.
        warn(`SVG inline unavailable: ${key}: ${error.message}`);
        if(options.fallback!==undefined)return options.decorative?'':escapeXml(options.fallback);
        throw error;
      }
    }
    // Explicit legacy modes are retained for development diagnostics/compatibility.
    if(item && (options.mode==='image'||options.mode==='sprite')) {
      if(record?.width&&record?.height)return renderSvg(record,options);
      let dims;try{dims=inspectSvg(item.source);}catch{dims=null;}
      if(dims)return renderSvg({...dims,imageUrl:item.url},options);
      if(options.width&&options.height)return renderSvg({width:options.width,height:options.height,imageUrl:item.url},options);
    }
    if(options.fallback!==undefined)return options.decorative?'':escapeXml(options.fallback);
    throw new Error(`Unknown SVG or missing usable dimensions: ${key}`);
  }
  return {
    svg(name,options={}){return byKey(`svg/sprite/${name}.svg`,options);},
    byKey,
    artist(artist,options={}){
      const opts={label:artist?.name||'',decorative:false,fallback:artist?.name||'',...options};
      if(!artist?.logo?.path)return opts.decorative?'':escapeXml(opts.fallback);
      // Preserve aspect ratio from the source; JSON dimensions are fallback only.
      const key=assetKey(artist.logo.path);
      if(records.get(key)?.width||sources.has(key)) {
        return byKey(key,opts);
      }
      return opts.decorative?'':escapeXml(opts.fallback);
    },
    inline(key,options={}){const item=sources.get(assetKey(key));if(!item)throw new Error(`Unknown inline SVG: ${key}`);return inlineSvg(item.source,options);},
    catalog(){return [...records.values()];}
  };
}
