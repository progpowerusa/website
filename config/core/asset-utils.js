import { createHash } from 'node:crypto';
import { posix } from 'node:path';

export function fingerprint(data) {
  return createHash('sha256').update(data).digest('hex').slice(0,16);
}
export function assetKey(value) {
  const key = String(value).replace(/^\/assets\//,'');
  if (!/^[A-Za-z0-9_./-]+$/.test(key) || key.split('/').some(p=>!p||p==='.'||p==='..')) throw new Error(`Invalid asset key: ${value}`);
  return key;
}
export function hashedAsset(key,data) {
  key=assetKey(key);
  const ext=posix.extname(key);
  if(!ext) throw new Error(`Asset has no extension: ${key}`);
  // CSS and JS entry points retain their old directory depth for relative URLs.
  const stem=key.replace(/^(css|js)\//,'').slice(0,-ext.length);
  return `/assets/build/${stem}.${fingerprint(data)}${ext}`;
}
export function resolveAsset(manifest,key) {
  const url=manifest.get(assetKey(key));
  if(!url) throw new Error(`Unknown compiled asset: ${key}`);
  return url;
}
