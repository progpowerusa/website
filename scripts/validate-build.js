import { readdir, readFile, access } from "node:fs/promises";
import { join, resolve, sep } from "node:path";
import { pathToFileURL } from 'node:url';
import settings from '../src/_data/settings.js';
import { loadFestivalContent } from '../config/festival/content.js';
import { fingerprint } from '../config/core/asset-utils.js';
const root = process.argv[2] ? pathToFileURL(resolve(process.argv[2])+sep) : new URL('../public/', import.meta.url);
const errors = [], warnings = [], seenTitles = new Map(), seenCanonical = new Map();
const decode = value => value?.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, {withFileTypes:true})) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...await walk(p)); else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}
const { fileURLToPath } = await import('node:url');
const base = fileURLToPath(root);
const files = await walk(base);
const read = name => readFile(new URL(name,root),'utf8');
const sitemap = await read('sitemap.xml');
const robots = await read('robots.txt');
const headers = await read('_headers');
const preview = /X-Robots-Tag:\s*noindex/i.test(headers);
const pageRecords = new Map();
const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>decode(m[1]));
if (new Set(urls).size !== urls.length) errors.push('Duplicate sitemap URLs');
if (preview && urls.length) errors.push('Non-indexable build must have an empty sitemap');
if (preview && /^Sitemap:/mi.test(robots)) errors.push('Preview robots.txt advertises a sitemap');
if (!preview && !/^Sitemap:/mi.test(robots)) errors.push('Live robots.txt is missing the sitemap');
for (const file of files) {
  const html = await readFile(file,'utf8');
  const label = file.slice(base.length);
  const title = decode(html.match(/<title>(.*?)<\/title>/is)?.[1]?.trim());
  const description = decode(html.match(/<meta name="description" content="([^"]*)"/i)?.[1]?.trim());
  const canonical = decode(html.match(/<link rel="canonical" href="([^"]*)"/i)?.[1]);
  const robotsTag = html.match(/<meta name="robots" content="([^"]*)"/i)?.[1];
  const noindex = /\bnoindex\b/i.test(robotsTag || '');
  const stylesheets = [...html.matchAll(/<link\b[^>]*>/gi)].map(m=>m[0]).filter(tag=>/\brel=["']stylesheet["']/i.test(tag));
  if (stylesheets.length!==1 || !/href="\/assets\/build\/main\.[0-9a-f]{16}\.css"/.test(stylesheets[0])) errors.push(`${label}: expected exactly one fingerprinted main stylesheet`);
  if (!title || !description || !canonical || !robotsTag) errors.push(`${label}: missing title, description, canonical or robots metadata`);
  if (canonical && !/^https?:\/\//.test(canonical)) errors.push(`${label}: canonical is not absolute`);
  if (preview && !noindex) errors.push(`${label}: preview page missing noindex`);
  if (!preview && noindex && urls.includes(canonical)) errors.push(`${label}: noindex canonical appears in sitemap`);
  pageRecords.set(label.replaceAll('\\','/'), {canonical, noindex});
  if ((html.match(/<h1(?:\s|>)/gi)||[]).length !== 1) warnings.push(`${label}: expected one H1`);
  if (title) {
    if (seenTitles.has(title)) warnings.push(`${label}: duplicate title with ${seenTitles.get(title)}`);
    else seenTitles.set(title,label);
  }
  if (!noindex && canonical) {
    if (seenCanonical.has(canonical)) errors.push(`${label}: canonical also used by ${seenCanonical.get(canonical)}`);
    else seenCanonical.set(canonical,label);
  }
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(m[1]); } catch { errors.push(`${label}: invalid JSON-LD`); }
  }
  for (const m of html.matchAll(/<img\b[^>]*>/gi)) if (!/\balt\s*=/.test(m[0])) errors.push(`${label}: image without alt attribute`);
}
for (const required of ['index.html','404.html','_redirects','archive/index.html']) {
  try { await access(new URL(required,root)); } catch { errors.push(`Missing output: ${required}`); }
}
const editionSettings=settings();
const content=loadFestivalContent(editionSettings);
for (const record of [...content.profiles,...content.articles]) {
  const path=record.url.slice(1)+'index.html';
  const page=pageRecords.get(path);
  if (!page) errors.push(`Missing generated content page: ${record.url}`);
  else if (!preview && record.noindex && !page.noindex) errors.push(`Generated page lost noindex: ${record.url}`);
  if (!preview && !record.noindex && page && !urls.includes(page.canonical)) errors.push(`Generated page missing from sitemap: ${record.url}`);
}
for (const path of content.excludedUrls) {
  if (pageRecords.has(path.slice(1)+'index.html')) errors.push(`Unpublished data page was emitted: ${path}`);
}
const excludedEditions=editionSettings.editionYears.filter(y=>!editionSettings.editions.some(e=>e.year===y)).map(String);
for (const forbidden of ['dev',...excludedEditions,'2027/bands/example-band','2027/news/example-draft','2027/news/example-announcement','2027/bands/demo-aurora','2027/bands/demo-horizon','2027/bands/demo-hidden','2027/bands/demo-draft','2027/news/demo-announcement','2027/news/demo-draft-news','content','generated']) {
  try { await access(new URL(forbidden,root)); errors.push(`Development content was published: ${forbidden}`); } catch {}
}
// Verify same-origin local references and generated alias targets. This is a lightweight
// markup scan, not a general HTML parser; external requests are deliberately not fetched.
async function targetExists(path) {
  const relative = decodeURIComponent(path).replace(/^\/+/, '');
  if (relative.split('/').includes('..') || relative.includes('\\')) return false;
  const candidates = relative.endsWith('/') || !relative ? [relative+'index.html'] : [relative, relative+'/index.html'];
  for (const candidate of candidates) {
    try { const { stat } = await import('node:fs/promises'); if ((await stat(join(base,candidate))).isFile()) return true; } catch {}
  }
  return false;
}
const redirects = await read('_redirects');
const aliases = new Set();
for (const line of redirects.split(/\r?\n/)) {
  const [from,to,status] = line.trim().split(/\s+/);
  if (!from || from.startsWith('#')) continue;
  if (!from.includes('*') && !from.includes(':')) aliases.add(from);
  if (to?.startsWith('/') && !/[:*]/.test(to) && !await targetExists(to)) errors.push(`Redirect target missing: ${from} -> ${to}`);
}
const spriteIds=new Map();
async function checkRef(ref, from, label) {
  ref=decode(ref);
  if (!ref || ref.startsWith('#') || ref.startsWith('//') || /^[a-z][a-z0-9+.-]*:/i.test(ref)) return;
  try {
    const url=new URL(ref,`https://local.invalid/${from}`);
    if (!aliases.has(url.pathname) && !await targetExists(url.pathname)) errors.push(`${label}: missing local target ${ref}`);
    else if(url.hash && /\/sprites\/[^/]+\.svg$/.test(url.pathname)) {
      if(!spriteIds.has(url.pathname)) {
        const xml=await readFile(join(base,decodeURIComponent(url.pathname).replace(/^\/+/,'')),'utf8');
        spriteIds.set(url.pathname,new Set([...xml.matchAll(/<symbol\b[^>]*\bid=["']([^"']+)["']/g)].map(m=>m[1])));
      }
      const id=decodeURIComponent(url.hash.slice(1));
      if(!spriteIds.get(url.pathname).has(id))errors.push(`${label}: missing SVG symbol ${ref}`);
    }
  } catch { errors.push(`${label}: malformed local target ${ref}`); }
}
for (const file of files) {
  const label=file.slice(base.length).replaceAll('\\','/'); const html=await readFile(file,'utf8');
  for (const tag of html.matchAll(/<(?:a|link|script|img|source|video|audio|use)\b[^>]*>/gi)) {
    // Canonicals and absolute social/remote URLs are handled separately.
    for (const attr of tag[0].matchAll(/\b(?:href|src|poster|data-image-fallback)\s*=\s*["']([^"']*)["']/gi)) await checkRef(attr[1],label,label);
    const srcset=tag[0].match(/\bsrcset\s*=\s*["']([^"']*)["']/i)?.[1];
    if(srcset && !/https?:|data:|\/\//i.test(srcset)) for(const candidate of srcset.split(',')) await checkRef(candidate.trim().split(/\s+/)[0],label,label);
  }
  const year=label.match(/^(20\d{2})\//)?.[1];
  if(year) {
    const nav=html.match(/<nav class="site-nav"[\s\S]*?<\/nav>/i)?.[0] || '';
    for(const link of nav.matchAll(/href="\/(20\d{2})\//g)) if(link[1]!==year) errors.push(`${label}: primary navigation points to edition ${link[1]}`);
  }
}
async function cssFiles(dir) {
  const list=[]; for(const e of await readdir(dir,{withFileTypes:true})) { const path=join(dir,e.name); if(e.isDirectory()) list.push(...await cssFiles(path)); else if(e.name.endsWith('.css')) list.push(path); } return list;
}
const compiledCss = await cssFiles(join(base,'assets','build'));
if (compiledCss.length!==1 || !/^main\.[0-9a-f]{16}\.css$/.test(compiledCss[0]?.split(sep).pop() || '')) errors.push('Expected exactly one compiled public CSS file in a clean build');
for(const file of compiledCss) {
  const label=file.slice(base.length).replaceAll('\\','/'); const css=await readFile(file,'utf8');
  for(const m of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) await checkRef(m[1].trim(),label,label);
}
// Check immutable cache namespace contains only content-addressed files.
async function checkFingerprints(dir) {
  for(const e of await readdir(dir,{withFileTypes:true})) {
    const p=join(dir,e.name);
    if(e.isDirectory()) await checkFingerprints(p);
    else {
      const expected=e.name.match(/\.([0-9a-f]{16})\.[^.]+$/)?.[1];
      if(!expected || fingerprint(await readFile(p))!==expected) errors.push(`Invalid fingerprint: ${p}`);
    }
  }
}
await checkFingerprints(join(base,'assets','build'));
if(!/\/assets\/build\/\*\s+Cache-Control: public, max-age=31536000, immutable/.test(headers)) errors.push('Missing immutable generated-asset cache rule');
for(const forbidden of ['assets/scss','assets/js/site.js','assets/build/svg/lab']) {
  try { await access(new URL(forbidden,root)); errors.push(`Source/test asset published: ${forbidden}`); } catch {}
}
if (!preview) for (const url of urls) {
  if (![...pageRecords.values()].some(p=>p.canonical===url&&!p.noindex)) errors.push(`Sitemap URL has no indexable HTML page: ${url}`);
}
if (!files.length) errors.push('No HTML output');
for (const w of warnings) console.warn(`WARN ${w}`);
for (const e of errors) console.error(`ERROR ${e}`);
console.log(`Validated ${files.length} HTML files; ${urls.length} sitemap entries; ${preview ? 'non-indexable preview' : 'indexable production'}; ${errors.length} error(s), ${warnings.length} warning(s).`);
if (errors.length) process.exitCode = 1;
