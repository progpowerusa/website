export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
}
export function cloudinaryUrl(cloud, id, width, height, { social = false } = {}) {
  if (!/^[a-zA-Z0-9_-]+$/.test(cloud || "")) throw new Error("Set a valid Cloudinary cloud name in src/_data/cloudinary.js");
  if (typeof id !== "string" || !id || id.split('/').some(s => !s || s === '.' || s === '..')) throw new Error("Invalid Cloudinary public ID");
  if (![width,height].every(v => Number.isInteger(v) && v > 0)) throw new Error("Image dimensions must be positive integers");
  const path = id.split('/').map(encodeURIComponent).join('/');
  return `https://res.cloudinary.com/${cloud}/image/upload/c_fill,g_auto,w_${width},h_${height},${social ? 'f_jpg,q_auto' : 'f_auto,q_auto'}/${path}`;
}
export function imageHtml(cloud, id, alt, options = {}) {
  const { width, height, sizes = "100vw", eager = false, decorative = false, className = "", widths = [320,480,640,960,1200,1600,1920] } = options;
  if (!decorative && (typeof alt !== 'string' || !alt.trim())) throw new Error(`Missing image alt text: ${id}`);
  const src = cloudinaryUrl(cloud,id,width,height);
  const candidates = [...new Set([...widths.filter(w => Number.isInteger(w) && w > 0 && w <= width),width])].sort((a,b)=>a-b);
  const srcset = candidates.map(w => `${cloudinaryUrl(cloud,id,w,Math.max(1,Math.round(w*height/width)))} ${w}w`).join(', ');
  return `<img src="${escapeHtml(src)}" srcset="${escapeHtml(srcset)}" sizes="${escapeHtml(sizes)}" width="${width}" height="${height}" alt="${escapeHtml(decorative ? '' : alt)}" loading="${eager ? 'eager' : 'lazy'}" decoding="async"${eager ? ' fetchpriority="high"' : ''}${className ? ` class="${escapeHtml(className)}"` : ''}>`;
}
