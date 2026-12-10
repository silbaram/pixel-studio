import {spawnSync} from 'node:child_process';
import {readdirSync} from 'node:fs';

const tests = readdirSync(new URL('../tests/',import.meta.url))
  .filter(name=>name.endsWith('.test.mjs')).sort().map(name=>'tests/'+name);
const result = spawnSync(process.execPath, ['--test','--test-concurrency=2', ...process.argv.slice(2), ...tests], {
  cwd:new URL('..', import.meta.url), stdio:'inherit'
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
