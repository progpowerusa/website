import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, writeFileSync, symlinkSync, rmSync, existsSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';

// Only the disposable copy is configured as indexable. No network or deploy is used.
test('published data renders indexable canonical pages and sitemap in a disposable project',()=>{
  const temp=mkdtempSync(join(tmpdir(),'ppusa-content-'));
  const read=(p)=>readFileSync(join(temp,p),'utf8');
  const write=(p,v)=>writeFileSync(join(temp,p),typeof v==='string'?v:JSON.stringify(v,null,2));
  try {
    for(const path of ['config','src','content','scripts','package.json','eleventy.config.js']) cpSync(resolve(path),join(temp,path),{recursive:true});
    symlinkSync(resolve('node_modules'),join(temp,'node_modules'),process.platform==='win32'?'junction':'dir');
    const rename=value=>JSON.parse(JSON.stringify(value).replaceAll('demo-','smoke-'));
    const registry=rename(JSON.parse(readFileSync('test/fixtures/festival/artists.json','utf8')));
    const record=rename(JSON.parse(readFileSync('test/fixtures/festival/2027.json','utf8')));
    for(const items of Object.values(record).filter(Array.isArray)) for(const row of items) if(row.status==='fixture') row.status='published';
    record.event.status='published'; record.venues[0].address={street:'Test street',city:'Test city',region:'GA',postalCode:'00000',country:'US'};
    record.news[0].markdown='# Announcement heading\n\n**Important** [official link](https://example.com/).'; record.news[0].pinned=true; delete record.news[0].body;
    // Add temporary artwork only in this disposable project, never to real festival content.
    const logoPath='editions/2027/logos/smoke-aurora.svg';
    mkdirSync(join(temp,'src/assets/editions/2027/logos'),{recursive:true});
    write('src/assets/'+logoPath,'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50"><path fill="white" d="M0 0H100V50H0Z"/></svg>');
    record.artists[0].logo={path:logoPath,width:100,height:50};
    record.artists[0].image={id:'2027/bands/smoke-aurora/promo',alt:'Smoke Aurora promotional photograph',width:1200,height:800,fit:'preserve',version:'v1234567890'};
    write('content/artists.json',registry);write('content/editions/2027.json',record);
    const settings=read('src/_data/site.js');assert.match(settings,/launchReady:\s*false/);write('src/_data/site.js',settings.replace(/launchReady:\s*false/,'launchReady: true'));
    const env={...process.env,CONTEXT:'production',SITE_INDEXABLE:'true',CLOUDINARY_CLOUD_NAME:'example'};
    delete env.FRAMEWORK_MODE;delete env.FRAMEWORK_TEST_YEAR;
    const run=(...args)=>{const r=spawnSync(process.execPath,args,{cwd:temp,env,stdio:'inherit'});assert.equal(r.status,0,`Isolated test failed: ${args.join(' ')}`);};
    run('scripts/eleventy-run.js','build','isolated');
    run('scripts/validate-build.js','.test-output/production');
    const base='.test-output/production/';
    const profile=read(base+'2027/bands/smoke-aurora/index.html');
    const sitemap=read(base+'sitemap.xml');
    const schema=html=>JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
    assert.match(profile,/<meta name="robots" content="index, follow/);
    assert.match(profile,/canonical" href="https:\/\/progpowerusa\.com\/2027\/bands\/smoke-aurora\/"/);
    assert.ok(schema(profile).some(x=>x['@type']==='MusicGroup'));
    const lineup=read(base+'2027/lineup/index.html');
    const logo=profile.match(/<svg class="band__logo"[^>]*aria-hidden="true"[^>]*><use href="([^"]+)"[^>]*\/><\/svg>/);
    assert.ok(logo,'Artist detail must render a decorative sprite-backed SVG');
    assert.match(logo[1],/^\/assets\/build\/editions\/2027\/sprites\/artists\.[a-f0-9]{16}\.svg#s-[a-f0-9]{20}$/);
    assert.ok(lineup.includes(`href="${logo[1]}"`),'Lineup and artist detail must share the same sprite and symbol');
    const [spriteUrl,symbol]=logo[1].split('#');
    assert.ok(read(base+spriteUrl.slice(1)).includes(`id="${symbol}"`));
    assert.doesNotMatch(profile,/<img class="band__logo"/);
    assert.match(profile,/<h1>Demo Aurora<\/h1>/);
    assert.match(profile,/<img[^>]*src="https:\/\/res\.cloudinary\.com\/example\/image\/upload\/[^"]*\/v1234567890\/2027\/bands\/smoke-aurora\/promo"[^>]*srcset="[^"]+"[^>]*alt="Smoke Aurora promotional photograph"/);
    assert.doesNotMatch(read(base+'2027/bands/smoke-horizon/index.html'),/class="band__logo"/);
    assert.ok(schema(read(base+'2027/index.html')).some(x=>x['@type']==='MusicEvent'));
    const article=read(base+'2027/news/smoke-announcement/index.html');
    assert.ok(schema(article).some(x=>x['@type']==='NewsArticle'));
    assert.match(article,/<h2>Announcement heading<\/h2>/);assert.match(article,/<strong>Important<\/strong>/);
    assert.match(read(base+'2027/news/index.html'),/Pinned/);
    assert.match(sitemap,/<loc>https:\/\/progpowerusa\.com\/2027\/bands\/smoke-aurora\/<\/loc>/);
    assert.match(sitemap,/<loc>https:\/\/progpowerusa\.com\/2027\/news\/smoke-announcement\/<\/loc>/);
    assert.doesNotMatch(sitemap,/smoke-hidden|smoke-draft/);
    assert.match(read(base+'2027/bands/smoke-hidden/index.html'),/content="noindex, follow"/);
    assert.ok(!existsSync(join(temp,base,'2027/bands/smoke-draft')));
    assert.ok(!existsSync(join(temp,base,'2027/news/smoke-draft-news')));
  } finally { rmSync(temp,{recursive:true,force:true}); }
});
