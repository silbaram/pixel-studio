import {spawnSync} from 'node:child_process';

const scripts = new Map([
  ['package','tools/package-windows.py'],
  ['source','qa/verify-release.py'],
  ['windows','qa/verify-windows.py']
]);
const [job,...args]=process.argv.slice(2);
if(!scripts.has(job))throw Error('Choose package, source or windows.');
const python=process.env.PYTHON || (process.platform==='win32'?'python':'python3');
const result=spawnSync(python,['-B',scripts.get(job),...args],{
  cwd:new URL('..',import.meta.url),stdio:'inherit',windowsHide:true,
  env:{...process.env,PYTHONUTF8:'1'}
});
if(result.error)throw result.error;
process.exitCode=result.status??1;
