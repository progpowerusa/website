import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
const mode = process.argv[2];
const env = { ...process.env };
delete env.FRAMEWORK_MODE; delete env.FRAMEWORK_TEST_YEAR;
if (mode === 'dev' || mode === 'fixture') {
  if (env.NETLIFY || env.CONTEXT) throw new Error('Local lab cannot run in a hosted deploy context');
  // Ordinary development previews real content; fixtures are opt-in.
  env.FRAMEWORK_MODE = mode === 'fixture' ? 'test' : process.argv.includes('--lab', 3) ? 'local' : 'preview';
  if (mode === 'fixture') env.FRAMEWORK_TEST_YEAR = process.argv[3] || '2027';
} else if (mode !== 'build') throw new Error('Unknown Eleventy runner mode');
const pkg = JSON.parse(readFileSync('node_modules/@11ty/eleventy/package.json','utf8'));
const bin = typeof pkg.bin === 'string' ? pkg.bin : pkg.bin.eleventy;
const args = [resolve('node_modules/@11ty/eleventy',bin)];
if (mode === 'dev') args.push('--serve');
if (mode === 'build' && process.argv[3] === 'isolated') args.push('--output=.test-output/production');
if (mode === 'fixture') args.push(`--output=.test-output/${env.FRAMEWORK_TEST_YEAR}`);
const result = spawnSync(process.execPath,args,{env,stdio:'inherit'});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
