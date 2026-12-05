import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { labEnabled, shouldPublish } from '../../config/core/environment.js';
import { loadEditions } from '../../config/festival/editions.js';
import { loadFestivalContent } from '../../config/festival/content.js';
import { launchAllowed } from '../../config/core/seo.js';

// Execute the real launcher with a harmless substitute for the Eleventy CLI.
// This tests environment isolation and CLI forwarding without installing dependencies.
function runner(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'ppusa-preview-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const pkg = join(cwd, 'node_modules/@11ty/eleventy');
  mkdirSync(pkg, { recursive: true });
  writeFileSync(join(pkg, 'package.json'), JSON.stringify({ bin: 'cli.cjs' }));
  writeFileSync(join(pkg, 'cli.cjs'), `console.log(JSON.stringify({mode:process.env.FRAMEWORK_MODE,year:process.env.FRAMEWORK_TEST_YEAR,args:process.argv.slice(2)}))`);
  const path = fileURLToPath(new URL('../../scripts/eleventy-run.js', import.meta.url));
  const env = { ...process.env, FRAMEWORK_MODE: 'test', FRAMEWORK_TEST_YEAR: '2028' };
  delete env.NETLIFY; delete env.CONTEXT;
  return (args, overrides = {}) => spawnSync(process.execPath, [path, ...args], { cwd, env: { ...env, ...overrides }, encoding: 'utf8' });
}
function result(run, args, overrides) {
  const r = run(args, overrides);
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
}
test('normal dev is a clean preview even with inherited test variables', t => {
  const run = runner(t);
  assert.deepEqual(result(run, ['dev']), {mode:'preview', args:['--serve']});
});
test('explicit lab retains previous development behavior and rollover stays isolated', t => {
  const run = runner(t);
  assert.deepEqual(result(run, ['dev','--lab']), {mode:'local',args:['--serve']});
  assert.deepEqual(result(run, ['fixture','2028']), {mode:'test',year:'2028',args:['--output=.test-output/2028']});
});
test('production ignores inherited lab variables and hosted dev still fails closed', t => {
  const run = runner(t);
  assert.deepEqual(result(run, ['build'], {CONTEXT:'production'}), {args:[]});
  assert.deepEqual(result(run, ['build','isolated']), {args:['--output=.test-output/production']});
  assert.notEqual(run(['dev','--lab'], {NETLIFY:'true'}).status, 0);
  assert.notEqual(run(['dev'], {CONTEXT:'branch-deploy'}).status, 0);
});
test('preview excludes fixture editions, test records and draft pages; lab retains them', () => {
  const preview = {FRAMEWORK_MODE:'preview'};
  const lab = {FRAMEWORK_MODE:'local'};
  for (const env of [preview,lab]) {
    const active = env === lab;
    assert.equal(labEnabled(env),active);
    assert.equal(shouldPublish({starterSample:true},env),active);
    assert.equal(shouldPublish({draft:true},env),active);
    assert.equal(shouldPublish({devOnly:true},env),active);
    assert.equal(shouldPublish({},env),true);
    const editions = loadEditions([2027,2028],env);
    const content = loadFestivalContent({editions,features:{cloudinary:true}},env);
    assert.equal(content.profiles.some(a=>a.id==='demo-horizon'),active);
    assert.equal(content.byYear[2027].listedArtists.some(a=>a.id==='demo-horizon'),active);
    assert.equal(content.articles.some(a=>a.id==='demo-announcement'),active);
    assert.equal(Object.hasOwn(content.byYear,'2028'),active);
    assert.equal(launchAllowed({launchReady:true},{...env,CONTEXT:'production',SITE_INDEXABLE:'true',ELEVENTY_RUN_MODE:'build'}),false);
  }
});
