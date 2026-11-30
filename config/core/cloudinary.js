import { imageOptions } from './image-presets.js';
export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
}
function imageQuality(quality) {
  if (Number.isInteger(quality) && quality>=1 && quality<=100) return String(quality);
  if (['auto','auto:best','auto:good','auto:eco','auto:low'].includes(quality)) return quality;
  throw new Error(`Invalid Cloudinary quality: ${quality}`);
}
export function cloudinaryUrl(cloud, id, width, height, { social = false, quality='auto', fit='crop', version } = {}) {
  if (!/^[a-zA-Z0-9_-]+$/.test(cloud || "")) throw new Error("Set a valid Cloudinary cloud name in src/_data/cloudinary.js");
  if (typeof id !== "string" || !id || id.split('/').some(s => !s || s === '.' || s === '..')) throw new Error("Invalid Cloudinary public ID");
  if (![width,height].every(v => Number.isInteger(v) && v > 0)) throw new Error("Image dimensions must be positive integers");
  if (!['crop','preserve'].includes(fit)) throw new Error('Image fit must be crop or preserve');
  if (version!==undefined && !/^v[0-9]+$/.test(String(version))) throw new Error('Cloudinary version must be v followed by digits');
  const path = id.split('/').map(encodeURIComponent).join('/');
  const transform=fit==='crop'?`c_fill,g_auto,w_${width},h_${height}`:`c_limit,w_${width}`;
  return `https://res.cloudinary.com/${cloud}/image/upload/${transform},${social ? 'f_jpg' : 'f_auto'},q_${imageQuality(quality)}/${version?`${version}/`:''}${path}`;
}
export function imageHtml(cloud, id, alt, options = {}) {
  const { width, height, sizes = "100vw", eager = false, decorative = false, className = "", widths = [320,480,640,960,1200,1600,1920], quality='auto', fit='crop', version, placeholder='#e5e7eb', fallback } = imageOptions(options);
  if (!decorative && (typeof alt !== 'string' || !alt.trim())) throw new Error(`Missing image alt text: ${id}`);
  if (!Array.isArray(widths)||!widths.every(w=>Number.isInteger(w)&&w>0)) throw new Error('Responsive widths must be positive integers');
  if (typeof sizes!=='string'||!sizes.trim()) throw new Error('Image sizes must be a nonempty string');
  if (placeholder!==false && !/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(placeholder)) throw new Error('Placeholder must be a hex color or false');
  if (fallback && (typeof fallback!=='string'||!/^\/assets\/[A-Za-z0-9_./-]+$/.test(fallback)||fallback.split('/').includes('..'))) throw new Error('Fallback must be a local /assets/ path');
  const candidates = [...new Set([...widths.filter(w => w <= width),width])].sort((a,b)=>a-b);
  // Smallest useful src for browsers without srcset, not the full desktop photo.
  const url=w=>cloudinaryUrl(cloud,id,w,Math.max(1,Math.round(w*height/width)),{quality,fit,version});
  // Validate declared dimensions before computing candidate heights.
  if (![width,height].every(v=>Number.isInteger(v)&&v>0)) throw new Error('Image dimensions must be positive integers');
  const src = url(candidates.find(w=>w>=640)||candidates.at(-1));
  const srcset = candidates.map(w => `${url(w)} ${w}w`).join(', ');
  return `<img src="${escapeHtml(src)}" srcset="${escapeHtml(srcset)}" sizes="${escapeHtml(sizes)}" width="${width}" height="${height}" alt="${escapeHtml(decorative ? '' : alt)}" loading="${eager ? 'eager' : 'lazy'}" decoding="async"${eager ? ' fetchpriority="high"' : ''} class="media-image${className ? ` ${escapeHtml(className)}` : ''}" style="--image-aspect:${width} / ${height}${placeholder===false?';--image-placeholder:transparent':`;--image-placeholder:${placeholder}`}"${fallback?` data-image-fallback="${escapeHtml(fallback)}"`:''}>`;
}
