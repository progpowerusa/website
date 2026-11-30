import { editionUrl } from '../core/urls.js';
export const editionSections = [ ['Lineup','/lineup/'], ['Schedule','/schedule/'], ['Tickets','/tickets/'], ['Festival info','/information/'], ['News','/news/'] ];
export function navigationFor(year, currentYear) {
  const active = year ?? currentYear;
  return [{label:'Home',url:year ? editionUrl('/',year) : '/'}, ...editionSections.map(([label,path])=>({label,url:editionUrl(path,active)})), {label:'About',url:'/about/'}, {label:'Archives',url:'/archive/'}];
}
export function redirectsFor(year) {
  return [...editionSections.map(([,path])=>[path,editionUrl(path,year)]), ['/bands/',editionUrl('/lineup/',year)], ['/festival/',editionUrl('/information/',year)]];
}

export function editionBreadcrumbs(url, year, title) {
  if (!year) return [];
  const home = editionUrl('/', year);
  if (url === home) return [];
  const result = [{label: String(year), url:home}];
  const section = url.slice(home.length).split('/')[0];
  if (section === 'bands' && url !== editionUrl('/lineup/',year)) result.push({label:'Lineup',url:editionUrl('/lineup/',year)});
  if (section === 'news' && url !== editionUrl('/news/',year)) result.push({label:'News',url:editionUrl('/news/',year)});
  result.push({label:title,url}); return result;
}
