// Incremental source-only -> verified adapter connection. No original source files are changed.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {spawn} from 'node:child_process';
import {upstreamInventory} from '../src/effects/upstream-inventory.js';
import {upstreamBundles as initialBundles} from '../src/effects/upstream-bundles.js';
import {originalPaths,upstreamReports,writeBundles} from './build-upstream-options.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const research=fileURLToPath(upstreamReports),out=resolve(research,'effect-checks');
await mkdir(out,{recursive:true});
const currentBundles=[...initialBundles];const connected=new Set(currentBundles.map(b=>b.provenance.path.replace('src/fx/','').replace('.js','')));
// Resume older runs without rewriting or removing their original reports.
let old;
for(const dir of [research,resolve(root,'research')]){
  try{
    old=JSON.parse(await readFile(resolve(dir,'effect-status.json'),'utf8'));
    break;
  }catch(error){
    if(error.code!=='ENOENT')throw error;
  }
}
const prior=new Map(old?.effects.map(e=>[e.id,e])??[]),stage=(status='not-run',extra={})=>({status,...extra});
const effects=[];
for(const item of upstreamInventory){
 const raw=await readFile(resolve(root,'upstream',item.sourcePath),'utf8');const actor=/\bo\.actor\b|\{[^}]*\bactor\b[^}]*\}\s*=\s*o\b/.test(raw),compound=item.category==='moves'||/\bchain\(/.test(raw);const isConnected=connected.has(item.id);
 effects.push(prior.get(item.id)??{id:item.id,adapterId:currentBundles.find(b=>b.provenance.path===item.sourcePath)?.id??null,rawImported:true,connection:isConnected?'connected':'source-only',bundling:stage(isConnected?'pass':'not-run'),defaultsParity:stage(isConnected?'prior-verification':'not-run'),options:stage(isConnected?'prior-verification':'not-run'),restoreSeek:stage(isConnected?'prior-verification':'not-run'),visualReview:stage('pending'),actorComposite:stage(actor||compound?'excluded':'not-required',{detail:actor?'Original draw/create directly requires actor input':compound?'Compound move/chain with actor choreography is outside standalone primitive scope':undefined}),...(actor||compound?{failureReason:actor?'Actor-dependent original retained source-only':'Compound move/chain retained source-only'}:{})});
}
for(const item of effects)if(item.automatedChecksPassed&&connected.has(item.id))delete item.failureReason;
async function save(){const report={schema:'vfx-studio/effect-verification@1',updatedAt:new Date().toISOString(),constraints:{sourceCharacters:100000,dimension:512,guidedDuration:8,sourceHz:30,simulationHz:120,visualReview:'pending; automated checks do not establish visual quality'},counts:{imported:effects.length,connected:currentBundles.length,newlyConnected:currentBundles.length-originalPaths.length,sourceOnly:effects.length-currentBundles.length,automatedPassed:effects.filter(e=>e.automatedChecksPassed).length,excluded:effects.filter(e=>e.actorComposite.status==='excluded').length},effects};await writeFile(resolve(research,'effect-status.json'),JSON.stringify(report,null,2)+'\n');await writeFile(resolve(root,'src/effects/effect-status.js'),'// Generated data only. Automated checks do not imply visual approval.\nexport const effectStatusReport='+JSON.stringify(report)+';\n');}
await save();let completed=0;
for(const item of effects){
 if(connected.has(item.id)||item.actorComposite.status==='excluded')continue;
 if(item.bundling.status==='fail'||item.defaultsParity.status==='fail'||item.options.status==='fail'||item.restoreSeek.status==='fail'){if(!process.argv.includes('--retry-failed'))continue;}
 const path=resolve(out,item.id.replace('/','--')+'.json');
 const result=await new Promise(resolveResult=>{const child=spawn(process.execPath,[resolve(root,'tools/verify-upstream-candidate.mjs'),item.id,path],{stdio:['ignore','pipe','pipe']});let stdout='',stderr='';child.stdout.on('data',x=>stdout+=x);child.stderr.on('data',x=>stderr+=x);const timer=setTimeout(()=>child.kill('SIGTERM'),180000);child.on('close',code=>{clearTimeout(timer);resolveResult({code,stdout,stderr});});});
 let check;try{check=JSON.parse(await readFile(path,'utf8'));}catch{check={...item,automatedChecksPassed:false,failureReason:result.stderr||'Worker did not produce a report'};}
 if(check.bundle&&check.automatedChecksPassed){currentBundles.push(check.bundle);connected.add(item.id);check.connection='connected';delete check.bundle;await writeBundles(currentBundles);await writeFile(resolve(root,'tools/upstream-approved.json'),JSON.stringify([...connected],null,2)+'\n');}
 else if(result.code!==0){check.automatedChecksPassed=false;check.failureReason=result.stderr||`Worker exceeded time budget or exited ${result.code}`;for(const key of ['bundling','defaultsParity','options','restoreSeek'])if(check[key]?.status==='running')check[key]={...check[key],status:'fail',detail:check.failureReason};}
 if(check.automatedChecksPassed)delete item.failureReason;Object.assign(item,check);await save();completed++;console.log(result.stdout.trim()||JSON.stringify({id:item.id,reason:item.failureReason}));if(completed%25===0)console.log('MILESTONE',JSON.stringify({checked:completed,connected:currentBundles.length}));
}
await save();console.log('COMPLETE',JSON.stringify({connected:currentBundles.length,new:currentBundles.length-originalPaths.length,sourceOnly:effects.length-currentBundles.length}));
