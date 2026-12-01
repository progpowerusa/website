// Shared editor helpers; metadata is fetched by the local Node service only.
export function matchingPhotoId(year, slug) {
  return Number.isInteger(year) && year>=1000 && year<=9999 && typeof slug==='string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
    ? `${year}/bands/${slug}/promo` : '';
}
export function defaultPhotoAlt(name) {
  return typeof name==='string' && name.trim() ? `${name.trim()} promotional photograph` : '';
}
export function photoInfoUrl(cloud,year,id,version) {
  if(!/^[A-Za-z0-9_-]+$/.test(cloud||'')) throw new Error('Cloudinary is not configured.');
  if(!Number.isInteger(year)||typeof id!=='string'||id.length>1024||!id.startsWith(`${year}/`)||id.split('/').some(s=>!s||s==='.'||s==='..'||/[\\\u0000-\u001f\u007f]/.test(s))) throw new Error('Photo public ID must begin with the selected year and contain a valid asset path.');
  if(version && !/^v[0-9]+$/.test(version)) throw new Error('Cloudinary version must be v followed by digits.');
  return `https://res.cloudinary.com/${cloud}/image/upload/fl_getinfo/${version?`${version}/`:''}${id.split('/').map(encodeURIComponent).join('/')}`;
}
export async function fetchPhotoDimensions(url,fetcher=globalThis.fetch) {
  const response=await fetcher(url,{headers:{Accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(8000)});
  if(response.status===404) return null;
  if(!response.ok) throw new Error(`Cloudinary metadata request failed (${response.status}).`);
  const data=await response.json();
  const {width,height}=data?.input??{};
  if(![width,height].every(n=>Number.isSafeInteger(n)&&n>0)) throw new Error('Cloudinary did not return usable original dimensions. Enter dimensions manually.');
  return {width,height};
}
