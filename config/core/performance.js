import { gzipSync, brotliCompressSync, constants } from 'node:zlib';
import { extname } from 'node:path';
// Decimal KB (1 KB = 1000 bytes), proposed budgets, not network measurements.
export const budgets=Object.freeze({html:30,css:30,js:30,svg:30,poster:100,font:60,localPage:100});
const textExt=new Set(['.html','.css','.js','.mjs','.svg','.json','.xml','.txt']);
export function measureAsset(name,bytes) {
  const ext=extname(name).toLowerCase();
  const text=textExt.has(ext);
  const gzip=text?gzipSync(bytes).length:bytes.length;
  const brotli=text?brotliCompressSync(bytes,{params:{[constants.BROTLI_PARAM_QUALITY]:5}}).length:bytes.length;
  const type=ext==='.html'?'html':ext==='.css'?'css':['.js','.mjs'].includes(ext)?'js':ext==='.svg'?'svg':['.woff','.woff2','.ttf','.otf'].includes(ext)?'font':'other';
  const budget=type==='svg'&&/poster/i.test(name)?budgets.poster:budgets[type]??null;
  return {name,type,raw:bytes.length,gzip,brotli,budgetKB:budget,overBudget:budget!==null&&brotli>budget*1000};
}
export function localReference(ref,from) {
  if(!ref||ref.startsWith('#')||ref.startsWith('//')||/^[a-z][a-z0-9+.-]*:/i.test(ref)) return null;
  try {const p=decodeURIComponent(new URL(ref,`https://local.invalid/${from}`).pathname).slice(1); return p.split('/').includes('..')||p.includes('\\')?null:p;} catch {return null;}
}
