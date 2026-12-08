import { readFileSync } from 'node:fs';

// Stable keys, independent of display labels and edition-specific destinations.
export const navigationItems = Object.freeze([
  ['home','Home'], ['lineup','Lineup'], ['schedule','Schedule'],
  ['tickets','Tickets'], ['information','Festival info'], ['news','News'],
  ['about','About'], ['alumni','Alumni'], ['archive','Archives'], ['components','Components (local only)']
].map(([key,label])=>Object.freeze({key,label})));
const keys = new Set(navigationItems.map(item=>item.key));
export function normalizeNavigation(value={}) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Navigation settings must be an object.');
  for (const [key,enabled] of Object.entries(value)) {
    if (!keys.has(key)) throw new Error(`Unknown navigation key: ${key}`);
    if (typeof enabled !== 'boolean') throw new Error(`Navigation setting ${key} must be a boolean.`);
  }
  return Object.fromEntries(navigationItems.map(({key})=>[key,value[key] ?? true]));
}
export function readNavigationRaw(path = new URL('../../content/navigation.json',import.meta.url)) {
  try { return readFileSync(path,'utf8'); }
  catch (error) { if (error.code==='ENOENT') return null; throw error; }
}
export function parseNavigation(raw) { return normalizeNavigation(raw===null ? {} : JSON.parse(raw)); }
export function loadNavigation(path) { return parseNavigation(readNavigationRaw(path)); }
export function navigationEnabled(key, visibility) {
  if (!keys.has(key)) throw new Error(`Unknown navigation key: ${key}`);
  return visibility[key] !== false;
}
