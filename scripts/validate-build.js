import { readdir, readFile, access } from "node:fs/promises";
import { join } from "node:path";
const root = new URL('../public/', import.meta.url);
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
const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>decode(m[1]));
if (new Set(urls).size !== urls.length) errors.push('Duplicate sitemap URLs');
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
  if (!title || !description || !canonical || !robotsTag) errors.push(`${label}: missing title, description, canonical or robots metadata`);
  if (canonical && !/^https?:\/\//.test(canonical)) errors.push(`${label}: canonical is not absolute`);
  if (preview && !noindex) errors.push(`${label}: preview page missing noindex`);
  if (!preview && noindex && urls.includes(canonical) && !seenCanonical.has(canonical)) warnings.push(`${label}: noindex canonical appears in sitemap; check canonical ownership`);
  if ((html.match(/<h1(?:\s|>)/gi)||[]).length !== 1) warnings.push(`${label}: expected one H1`);
  if (title) {
    if (seenTitles.has(title)) warnings.push(`${label}: duplicate title with ${seenTitles.get(title)}`);
    else seenTitles.set(title,label);
  }
  if (!noindex && canonical) {
    if (seenCanonical.has(canonical)) warnings.push(`${label}: canonical also used by ${seenCanonical.get(canonical)}`);
    else seenCanonical.set(canonical,label);
  }
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(m[1]); } catch { errors.push(`${label}: invalid JSON-LD`); }
  }
  for (const m of html.matchAll(/<img\b[^>]*>/gi)) if (!/\balt\s*=/.test(m[0])) errors.push(`${label}: image without alt attribute`);
}
for (const required of ['index.html','404.html','_redirects','assets/css/main.css']) {
  try { await access(new URL(required,root)); } catch { errors.push(`Missing output: ${required}`); }
}
try { await access(new URL('news/example-draft/index.html',root)); errors.push('Draft was published'); } catch {}
if (!files.length) errors.push('No HTML output');
for (const w of warnings) console.warn(`WARN ${w}`);
for (const e of errors) console.error(`ERROR ${e}`);
console.log(`Validated ${files.length} HTML files; ${urls.length} sitemap entries; ${preview ? 'non-indexable preview' : 'indexable production'}; ${errors.length} error(s), ${warnings.length} warning(s).`);
if (errors.length) process.exitCode = 1;
