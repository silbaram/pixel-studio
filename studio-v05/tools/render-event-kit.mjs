import {consumerRuntimeFiles} from '../studio/export/export-runtime.js';
import {dirname} from 'node:path';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {createProject,createEventProjects,buildAtlas,createFerrumBundle,FERRUM_TARGET,ferrumUsageSource} from '../src/core/index.js';
import {encodePNG} from './png.mjs';
const args=process.argv.slice(2),arg=(key,fallback)=>args.includes(key)?args[args.indexOf(key)+1]:fallback;
if(arg('--project')&&!args.includes('--trust-source'))throw new Error('Review executable source before using --project with --trust-source');
const impact=arg('--project')?JSON.parse(await readFile(arg('--project'),'utf8')):createProject(arg('--preset','electric-impact'));
const projects=createEventProjects(impact),out=resolve(arg('--out','artifacts/event-kit'));await mkdir(out,{recursive:true});
const kit={schema:'vfx-studio/event-kit@1',target:FERRUM_TARGET,assets:{},notes:['Runtime accepts explicit gameplay events only; no collision or damage is inferred.','Use the exported executable adapter with an already-active data scene and loaded textures.','Bodies, detached trails and impacts are separate entities with independent lifetimes.','Composite PNG is alpha-compatible; exact additive color/light still requires an isolated renderer pass.']};
for(const [role,project] of Object.entries(projects)){
 await writeFile(`${out}/${project.id}.vfx.json`,JSON.stringify(project,null,2));
 for(const pass of ['composite','color','light']){
  const atlas=buildAtlas(project,{pass});atlas.metadata.meta.vfx.sourceSha256=createHash('sha256').update(project.source).digest('hex');
  await writeFile(`${out}/${atlas.metadata.meta.image}`,encodePNG(atlas.width,atlas.height,atlas.rgba));
  await writeFile(`${out}/${project.id}.${pass}.json`,JSON.stringify(atlas.metadata,null,2));
  if(pass==='composite'){kit.assets[role]=createFerrumBundle(atlas,{role,nominalLength:role==='trail'?84:undefined});kit.assets[role].qa=atlas.stats;}
 }
}
await writeFile(`${out}/event-kit.ferrum.json`,JSON.stringify(kit,null,2));console.log(JSON.stringify({out,roles:Object.keys(kit.assets),clipped:Object.fromEntries(Object.entries(kit.assets).map(([k,v])=>[k,v.qa.clippedFrames]))},null,2));

for(const [name,source] of Object.entries(consumerRuntimeFiles())){const path=`${out}/${name}`;await mkdir(dirname(path),{recursive:true});await writeFile(path,source);}
await writeFile(`${out}/ferrum-integration.js`,ferrumUsageSource());

for(const [target,source] of Object.entries({'LICENSE.txt':'LICENSE','third-party/pixelfx-LICENSE.txt':'vendor/pixelfx/LICENSE','third-party/pixelfx-NOTICE.md':'vendor/pixelfx/NOTICE.md','docs/FERRUM.md':'docs/FERRUM.md','docs/EVENTS.md':'docs/EVENTS.md'})){const path=`${out}/${target}`;await mkdir(dirname(path),{recursive:true});await writeFile(path,await readFile(new URL(`../${source}`,import.meta.url),'utf8'));}
