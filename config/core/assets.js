import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join, dirname, resolve, relative, sep } from 'node:path';
import * as sass from 'sass';
import { build } from 'esbuild';
import { optimize } from 'svgo';
import { assetKey, hashedAsset, resolveAsset } from './asset-utils.js';
import { buildSvgLibrary } from './svg-assets.js';
import { siteCssEntry } from './css-entry.js';

async function files(dir) {
  const results=[];
  let entries; try { entries=await readdir(dir,{withFileTypes:true}); } catch(e) { if(e.code==='ENOENT') return results; throw e; }
  for(const entry of entries.sort((a,b)=>a.name.localeCompare(b.name))) {
    if(entry.name.startsWith('.')) continue;
    const path=join(dir,entry.name);
    if(entry.isDirectory()) results.push(...await files(path));
    else if(entry.isFile()) results.push(path);
  }
  return results;
}
// Opt-in only: do not use SVGO's default preset on interactive posters.
// Preserve IDs, groups, classes, descriptions, viewBox, filters and animation markup.
export function optimizeStandaloneSvg(source) {
  return optimize(source,{multipass:false,plugins:['cleanupAttrs','sortAttrs']}).data;
}
export async function buildAssets({output,development=false,lab=false,root=process.cwd(),transitions}) {
  const manifest=new Map(), svgSources=new Map(); const source=join(root,'src','assets');
  async function emit(key,data) {
    key=assetKey(key);
    if(manifest.has(key)) throw new Error(`Duplicate asset ${key}`);
    const url=hashedAsset(key,data); const path=join(output,url.slice(1));
    await mkdir(dirname(path),{recursive:true}); await writeFile(path,data);
    manifest.set(key,url); return url;
  }
  // All SVGs and fonts can be fingerprinted; only svg/optimized opts in to SVGO.
  for(const folder of ['svg','fonts','editions']) for(const path of await files(join(source,folder))) {
    const key=relative(source,path).split(sep).join('/');
    let data=await readFile(path);
    if(key.startsWith('svg/optimized/') && /\.svg$/i.test(key)) data=optimizeStandaloneSvg(data.toString('utf8'));
    const url=await emit(key,data);
    if(/\.svg$/i.test(key)) svgSources.set(key,{source:data.toString('utf8'),url});
  }
  if(lab) await emit('svg/lab/optimized-mark.svg',optimizeStandaloneSvg(await readFile(join(root,'test/fixtures/images/optimized-mark.svg'),'utf8')));
  if(lab) {
    const key='svg/lab/sprite-fixture.svg';
    const source=await readFile(join(root,'test/fixtures/images/sprite-fixture.svg'),'utf8');
    svgSources.set(key,{source,url:await emit(key,source)});
  }
  const svgLibrary=await buildSvgLibrary(svgSources,emit,{lab});
  // Dart Sass handles nesting, modules, variables, mixins and production compression.
  // asset-url("fonts/example.woff2") emits a hashed URL for use in CSS declarations.
  const result=sass.compileString(siteCssEntry(transitions),{
    style:development?'expanded':'compressed',loadPaths:[join(source,'scss')],
    functions:{'asset-url($path)':args=>new sass.SassString(`url("${resolveAsset(manifest,args[0].assertString('path').text)}")`,{quotes:false})}
  });
  await emit('css/main.css',result.css);
  const js=await build({absWorkingDir:root,entryPoints:[join(source,'js','site.js')],bundle:true,write:false,platform:'browser',format:'esm',target:'es2020',minify:!development,legalComments:'inline',outfile:join(output,'site.js')});
  if(js.outputFiles.length!==1) throw new Error('Expected one JS bundle; import CSS via Sass and reference external files explicitly.');
  await emit('js/site.js',js.outputFiles[0].contents);
  // Keep the existing Map API for callers; the SVG library shares this build lifecycle.
  manifest.svgLibrary=svgLibrary;
  return manifest;
}
export default function registerAssets(config,lab,transitions) {
  let manifest=new Map();
  config.addFilter('assetUrl',key=>resolveAsset(manifest,key));
  const library=()=>{if(!manifest.svgLibrary)throw new Error('SVG assets not built yet');return manifest.svgLibrary;};
  config.addFilter('svgMarkup',(name,options={})=>library().svg(name,options));
  config.addFilter('svgAssetMarkup',(key,options={})=>library().byKey(key,options));
  config.addFilter('artistLogoMarkup',(artist,options={})=>library().artist(artist,options));
  config.addFilter('svgInlineMarkup',(key,options={})=>library().inline(key,options));
  config.addFilter('mergeSvgImageOptions',(options={})=>({...options,mode:'image'}));
  config.addFilter('svgCatalog',()=>library().catalog());
  config.on('eleventy.before',async ({directories,dir,runMode,outputMode})=>{
    if(outputMode && outputMode!=='fs') throw new Error('Asset builds require filesystem output');
    manifest=await buildAssets({output:resolve((directories||dir).output),development:runMode==='serve'||runMode==='watch',lab,transitions});
  });
  config.addWatchTarget('./src/assets/');
  return key=>resolveAsset(manifest,key);
}
