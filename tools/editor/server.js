import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { renderNewsMarkdown } from '../../config/core/news-markdown.js';
import { createStore, EditorError } from './store.js';
import settings from '../../src/_data/settings.js';
import cloudinary from '../../src/_data/cloudinary.js';

const MAX_BODY=1024*1024;
const staticFiles={'/markdown-toolbar.js':['markdown-toolbar.js','text/javascript; charset=utf-8'],'/alumni/':['alumni.html','text/html; charset=utf-8'],'/alumni-manager.js':['alumni-manager.js','text/javascript; charset=utf-8'],'/alumni-model.js':['alumni-model.js','text/javascript; charset=utf-8'],'/alumni.css':['alumni.css','text/css; charset=utf-8'],'/config/festival/alumni-index-model.js':['../../config/festival/alumni-index-model.js','text/javascript; charset=utf-8'],'/':['index.html','text/html; charset=utf-8'],'/editor.css':['editor.css','text/css; charset=utf-8'],'/editor.js':['editor.js','text/javascript; charset=utf-8'],'/logo-dimensions.js':['logo-dimensions.js','text/javascript; charset=utf-8'],'/photo-metadata.js':['photo-metadata.js','text/javascript; charset=utf-8'],'/news/':['news.html','text/html; charset=utf-8'],'/news.js':['news.js','text/javascript; charset=utf-8'],'/navigation/':['navigation.html','text/html; charset=utf-8'],'/navigation.js':['navigation.js','text/javascript; charset=utf-8'],'/navigation.css':['navigation.css','text/css; charset=utf-8']};
export function createEditorServer(store) {
  const token=randomBytes(32).toString('hex');
  const server=createServer(async(req,res)=>{
    const send=(status,body,type='application/json; charset=utf-8',headers={})=>{
      res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' https://res.cloudinary.com; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",...headers});
      res.end(type.startsWith('application/json')?JSON.stringify(body):body);
    };
    try {
      const host=`127.0.0.1:${server.address().port}`;
      if(req.headers.host!==host || (req.headers.origin && req.headers.origin!==`http://${host}`)) throw new EditorError('Invalid local host or origin.',403);
      if(req.headers['sec-fetch-site'] && !['same-origin','none'].includes(req.headers['sec-fetch-site'])) throw new EditorError('Cross-site request blocked.',403);
      const url=new URL(req.url,`http://${host}`);
      if(req.method==='GET' && Object.hasOwn(staticFiles,url.pathname)) {
        const [file,type]=staticFiles[url.pathname];return send(200,readFileSync(new URL(file,import.meta.url)),type);
      }
      if(req.method==='GET' && url.pathname==='/api/alumni') return send(200,{...store.alumniState(),token});
      if(req.method==='GET' && url.pathname==='/api/state') return send(200,{...store.state(),token});
      if(req.method==='GET' && url.pathname==='/api/navigation') return send(200,{...store.navigationState(),token});
      if(req.method==='GET' && url.pathname==='/api/logo') {
        const path=store.logoFile(Number(url.searchParams.get('year')),url.searchParams.get('path'));
        return send(200,readFileSync(path),'image/svg+xml',{'Content-Security-Policy':"sandbox; default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'"});
      }
      if(req.method==='POST' && ['/api/edit','/api/photo','/api/photo-info','/api/photo-colors','/api/news','/api/news-preview','/api/navigation','/api/alumni'].includes(url.pathname)) {
        if(req.headers.origin!==`http://${host}`||req.headers['x-editor-token']!==token||req.headers['content-type']!=='application/json') throw new EditorError('Invalid editor authorization.',403);
        let chunks=[],size=0;
        for await(const chunk of req) {size+=chunk.length;if(size>MAX_BODY) throw new EditorError('Request too large.',413);chunks.push(chunk);}
        let body;try{body=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw new EditorError('Invalid JSON.');}
        if(!body||typeof body!=='object'||Array.isArray(body)) throw new EditorError('Invalid request.');
        if(url.pathname==='/api/photo-colors') return send(200,{...await store.fillPhotoColors(body),token});
        if(url.pathname==='/api/photo-info') return send(200,await store.photoInfo(body.year,body.image));
        if(url.pathname==='/api/news-preview') {
          if(typeof body.markdown!=='string'||body.markdown.length>100000) throw new EditorError('Markdown must be text, up to 100,000 characters.');
          return send(200,{html:renderNewsMarkdown(body.markdown)});
        }
        if(url.pathname==='/api/alumni') return send(200,{...store.editAlumni(body),token});
        if(url.pathname==='/api/navigation') return send(200,{...store.editNavigation(body),token});
        if(url.pathname==='/api/news') return send(200,{...store.editNews(body),token});
        return send(200,url.pathname==='/api/edit'?{...store.edit(body),token}:{url:store.previewPhoto(body.year,body.image)});
      }
      return send(404,{error:'Not found.'});
    } catch(e) { if(!res.headersSent) send(e.status||500,{error:e.status?e.message:`Editor error: ${e.message}`}); }
  });
  return server;
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  if(process.env.NETLIFY||process.env.CONTEXT) throw new Error('The editor is local only.');
  const root=fileURLToPath(new URL('../../',import.meta.url));
  const store=createStore({root,settings:settings(),cloudName:process.env.CLOUDINARY_CLOUD_NAME||cloudinary.cloudName});
  const server=createEditorServer(store);
  server.on('error',e=>{console.error(`Editor could not start: ${e.message}`);process.exitCode=1;});
  server.listen(8090,'127.0.0.1',()=>console.log('Content editor: http://127.0.0.1:8090/\nRun npm run dev in a second terminal for the public preview. Ctrl+C stops the editor.'));
}
