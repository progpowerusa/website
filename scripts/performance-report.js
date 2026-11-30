import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { join, resolve, relative, sep } from 'node:path';
import { budgets, measureAsset, localReference } from '../config/core/performance.js';
const root=resolve(process.argv[2]||'public');
const destination=resolve('reports');
async function walk(dir) {
  const result=[];
  for(const e of await readdir(dir,{withFileTypes:true})) {
    if(e.name.startsWith('.')) continue;
    const p=join(dir,e.name); if(e.isDirectory()) result.push(...await walk(p)); else if(e.isFile()) result.push(p);
  }
  return result;
}
const records=new Map(), sources=new Map();
for(const file of await walk(root)) {
  const name=relative(root,file).split(sep).join('/'); const bytes=await readFile(file);
  records.set(name,measureAsset(name,bytes));
  if(/\.(html|css)$/i.test(name)) sources.set(name,bytes.toString('utf8'));
}
function dependencies(name,seen=new Set()) {
  if(seen.has(name)||!records.has(name)) return seen;
  seen.add(name); const text=sources.get(name)||'';
  let refs=[];
  if(name.endsWith('.html')) {
    for(const tag of text.matchAll(/<(?:link|script|img|source|video|audio|use)\b[^>]*>/gi)) {
      if(/^<link/i.test(tag[0])&&!/\brel\s*=\s*["'](?:stylesheet|preload|icon)["']/i.test(tag[0])) continue;
      // src fallback is counted; srcset alternatives and lazy scheduling need real browser measurements.
      for(const attr of tag[0].matchAll(/\b(?:href|src|poster)\s*=\s*["']([^"']*)["']/gi)) refs.push(attr[1]);
    }
  } else if(name.endsWith('.css')) for(const m of text.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) refs.push(m[1].trim());
  for(const ref of refs) {const p=localReference(ref,name); if(p) dependencies(p,seen);}
  return seen;
}
const pages=[...records.keys()].filter(n=>n.endsWith('.html')).map(name=>{
  const assets=[...dependencies(name)]; const brotli=assets.reduce((sum,a)=>sum+records.get(a).brotli,0);
  return {name,localReferencedFiles:assets.length,brotli,overBudget:brotli>budgets.localPage*1000,assets};
}).sort((a,b)=>b.brotli-a.brotli);
const files=[...records.values()].sort((a,b)=>b.brotli-a.brotli);
const totals=Object.fromEntries(['raw','gzip','brotli'].map(key=>[key,files.reduce((s,f)=>s+f[key],0)]));
const warnings=[...files.filter(f=>f.overBudget).map(f=>`${f.name}: ${(f.brotli/1000).toFixed(1)} KB exceeds ${f.budgetKB} KB`),...pages.filter(p=>p.overBudget).map(p=>`${p.name}: local referenced assets exceed ${budgets.localPage} KB` )];
const report={generatedAt:new Date().toISOString(),budgets,totals,files,pages,warnings,notes:['Estimated Brotli and gzip sizes of local files, with raw sizes for binary assets.','Page totals deduplicate local referenced assets (including SVG sprite references) within a page, count src fallback rather than srcset choices, and are not measured initial network transfers.','Cloudinary, external scripts, caching across pages, request latency, actual device resolution and Core Web Vitals are excluded.']};
await mkdir(destination,{recursive:true}); await writeFile(join(destination,'performance.json'),JSON.stringify(report,null,2)+'\n');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const kb=n=>(n/1000).toFixed(2);
const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Framework performance report</title><style>body{font:15px/1.5 system-ui,sans-serif;margin:2rem auto;padding:0 1rem;max-width:1100px;color:#17222c}table{border-collapse:collapse;width:100%;margin-bottom:2rem}th,td{padding:.55rem;border-bottom:1px solid #ddd;text-align:left}td:not(:first-child){font-variant-numeric:tabular-nums}.warn{color:#9a4500;font-weight:bold}code{overflow-wrap:anywhere}h1{margin-bottom:.25rem}</style><h1>Framework performance report</h1><p>Generated ${esc(report.generatedAt)} · ${pages.length} pages · ${files.length} files · ${warnings.length} budget warnings</p><p>Total output: ${kb(totals.raw)} KB raw / ${kb(totals.brotli)} KB estimated Brotli.</p><h2>Measurement scope</h2><ul>${report.notes.map(n=>`<li>${esc(n)}</li>`).join('')}</ul><h2>Local page dependencies</h2><table><thead><tr><th>Page</th><th>Files</th><th>Estimated KB</th><th>Budget</th></tr></thead><tbody>${pages.map(p=>`<tr><td><code>${esc(p.name)}</code></td><td>${p.localReferencedFiles}</td><td>${kb(p.brotli)}</td><td class="${p.overBudget?'warn':''}">${p.overBudget?'Over':'OK'}</td></tr>`).join('')}</tbody></table><h2>Output files</h2><table><thead><tr><th>File</th><th>Raw KB</th><th>Gzip KB</th><th>Brotli KB</th><th>Budget KB</th></tr></thead><tbody>${files.map(f=>`<tr><td><code>${esc(f.name)}</code></td><td>${kb(f.raw)}</td><td>${kb(f.gzip)}</td><td>${kb(f.brotli)}</td><td class="${f.overBudget?'warn':''}">${f.budgetKB??'—'}${f.overBudget?' (over)':''}</td></tr>`).join('')}</tbody></table></html>`;
await writeFile(join(destination,'performance.html'),html);
for(const w of warnings) console.warn(`PERF WARN ${w}`);
console.log(`Performance report: ${pages.length} pages, ${files.length} files, ${warnings.length} warning(s). reports/performance.html`);
