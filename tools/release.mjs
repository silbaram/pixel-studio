import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, mkdtemp, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';

const env={...process.env,TZ:'UTC'};
function git(...args) {
  return execFileSync('git',['-c','core.autocrlf=false',...args],{env,encoding:'utf8'}).trim();
}
const commit=git('rev-parse','--verify','--end-of-options',(process.argv[2]??'HEAD')+'^{commit}');
const {version}=JSON.parse(git('show',commit+':package.json'));
if(!/^\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(version))throw Error('Invalid release version');
const name='pixel-studio-'+version, file=name+'.zip';
const directory=resolve('artifacts/releases');
await mkdir(directory,{recursive:true});
const temp=await mkdtemp(join(directory,'.pack-'));
try {
  const zip=join(temp,file);
  git('archive','--format=zip','-9','--prefix='+name+'/', '--output='+zip,commit,'--',
    '01-START-WINDOWS.cmd','01-START-LINUX.sh','01-START-MAC.command','CHANGELOG.md','LICENSE','README.md',
    'package.json','package-lock.json','index.html','docs','pages','plans','src','studio','tools','tests','qa','upstream','vendor');
  const sha256=createHash('sha256').update(await readFile(zip)).digest('hex');
  // Keep distinct revisions of the same candidate addressable.
  const output=join(directory,commit);
  await mkdir(output,{recursive:true});
  await rename(zip,join(output,file));
  await writeFile(join(output,file+'.sha256'),sha256+'  '+file+'\n');
  console.log(JSON.stringify({version,commit,sha256,zip:join(output,file)},null,2));
} finally {
  await rm(temp,{recursive:true,force:true});
}
