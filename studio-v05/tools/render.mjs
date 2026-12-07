import {consumerRuntimeFiles} from '../studio/export/export-runtime.js';
import {dirname} from 'node:path';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {createProject,PRESETS,renderProject,buildAtlas,createFerrumBundle,frameSchedule,compileProject,validateProject,ferrumUsageSource} from '../src/core/index.js';
import {encodePNG} from './png.mjs';
const args=process.argv.slice(2),value=(flag,fallback)=>{const i=args.indexOf(flag);return i<0?fallback:args[i+1];};
if(args.includes('--list')) {console.log(PRESETS.map(p=>`${p.id}\t${p.name}`).join('\n'));process.exit(0);}
if(value('--project')&&!args.includes('--trust-source'))throw new Error('Project contains executable JavaScript. Review its source, then explicitly pass --trust-source. Node execution is not sandboxed.');
const project=value('--project')?JSON.parse(await readFile(value('--project'),'utf8')):createProject(value('--preset','azure-slash'));
if(value('--seed')!==undefined)project.seed=Number(value('--seed'));
validateProject(project);
const out=resolve(value('--out',`artifacts/${project.id}`));await mkdir(out,{recursive:true});
const sourceSha256=createHash('sha256').update(project.source).digest('hex');
await writeFile(`${out}/${project.id}.vfx.json`,JSON.stringify(project,null,2));
let combined;
for(const pass of ['composite','color','light']) {
 const atlas=buildAtlas(project,{pass});atlas.metadata.meta.vfx.sourceSha256=sourceSha256;atlas.metadata.meta.vfx.options=project.params;
 await writeFile(`${out}/${project.id}.${pass}.png`,encodePNG(atlas.width,atlas.height,atlas.rgba));
 await writeFile(`${out}/${project.id}.${pass}.json`,JSON.stringify(atlas.metadata,null,2));
 if(pass==='composite')combined=atlas;
}
await writeFile(`${out}/${project.id}.ferrum.json`,JSON.stringify(createFerrumBundle(combined),null,2));
// Contact sheet on dark + light backgrounds, identical time samples and nearest-neighbor pixels.
const samples=8,w=project.width*samples,h=project.height*2,rgba=new Uint8ClampedArray(w*h*4),compiled=compileProject(project);
for(let row=0;row<2;row++)for(let i=0;i<samples;i++){
 const result=renderProject(project,(i+.3)/samples*project.duration,{background:row?'#e8edf2':'#101827',compiled});
 for(let y=0;y<project.height;y++)rgba.set(result.rgba.subarray(y*project.width*4,(y+1)*project.width*4),((row*project.height+y)*w+i*project.width)*4);
}
await writeFile(`${out}/${project.id}.contact.png`,encodePNG(w,h,rgba));
const report={project:project.id,sourceSha256,target:'ferrum2d @ 3f023427208f7a04eacc7dea3d402df7e13dc451',frames:frameSchedule(project).length,atlas:combined.stats,files:[`${project.id}.vfx.json`,...['composite','color','light'].flatMap(p=>[`${project.id}.${p}.png`,`${project.id}.${p}.json`]),`${project.id}.ferrum.json`,`${project.id}.contact.png`]};
await writeFile(`${out}/report.json`,JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report},null,2));

for(const [name,source] of Object.entries(consumerRuntimeFiles())){const path=`${out}/${name}`;await mkdir(dirname(path),{recursive:true});await writeFile(path,source);}
await writeFile(`${out}/ferrum-integration.js`,ferrumUsageSource());

for(const [target,source] of Object.entries({'LICENSE.txt':'LICENSE','third-party/pixelfx-LICENSE.txt':'vendor/pixelfx/LICENSE','third-party/pixelfx-NOTICE.md':'vendor/pixelfx/NOTICE.md','docs/FERRUM.md':'docs/FERRUM.md','docs/EVENTS.md':'docs/EVENTS.md'})){const path=`${out}/${target}`;await mkdir(dirname(path),{recursive:true});await writeFile(path,await readFile(new URL(`../${source}`,import.meta.url),'utf8'));}
