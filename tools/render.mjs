import {consumerRuntimeFiles} from '../studio/export/export-runtime.js';
import {dirname,join,resolve} from 'node:path';
import {readFile,writeFile,mkdir,mkdtemp,rename,rm} from 'node:fs/promises';
import {parseArgs} from 'node:util';
import {createHash} from 'node:crypto';
import {createProject,PRESETS,renderProject,buildAtlas,createFerrumBundle,frameSchedule,compileProject,validateProject,ferrumUsageSource} from '../src/core/index.js';
import {encodePNG} from './png.mjs';
import {createParticleComposition, particleCompositionExamples} from '../src/effects/particle-compositions.js';
import {PARTICLE_LAB_SCHEMA, GROUPED_PARTICLE_SCHEMA, parseParticleLabDocument, particleOptionSpecs} from '../src/effects/particle-lab.js';
import {SKELETON_SCHEMA, validateSkeleton} from '../src/core/skeleton.js';
import {buildSkeletonReadyPackage} from '../studio/export/skeleton-ready.js';
import {buildParticleReadyPackage} from '../studio/export/particle-ready.js';

import {parseGuidedDocument,serializeGuidedDocument,GUIDED_SCHEMA,compileGuidedDocument} from '../src/core/guided-authoring.js';
import {STAGE_PARTICLE_SCHEMA,particleSource,detachParticleSource,patchEmitterOptions} from '../src/core/stage-particles.js';
import {buildStagePackage} from '../studio/export/stage-package.js';

const {values: args} = parseArgs({options: {
  cue: {type:'string'}, shared: {type:'boolean'}, 'save-guided': {type:'string'},
  effect: {type:'string'}, project: {type:'string'}, preset: {type:'string'}, out: {type:'string'},
  edits: {type:'string'}, seed: {type:'string'}, 'view-angle': {type:'string'}, describe: {type:'boolean'},
  help: {type:'boolean'}, list: {type:'boolean'}, 'list-effects': {type:'boolean'}, 'trust-source': {type:'boolean'}
}});

async function writeAtomic(path,contents){
 const dir=dirname(path);
 await mkdir(dir,{recursive:true});
 const temp=await mkdtemp(join(dir,'.vfx-'));
 try{
  const file=join(temp,'output');
  await writeFile(file,contents);
  await rename(file,path);
 }finally{await rm(temp,{recursive:true,force:true});}
}

async function renderStage(doc){
 if(args.seed!==undefined)doc.seed=Number(args.seed);
 if(args.edits!==undefined||args['view-angle']!==undefined){
  const cue=doc.cues.find(c=>c.id===args.cue);
  if(!cue||!particleSource(doc,cue.effect))throw Error('Choose a particle cue ID from --describe using --cue');
  const source=args.shared?particleSource(doc,cue.effect):detachParticleSource(doc,cue.id);
  if(args.edits!==undefined)source.document=patchEmitterOptions(source.document,JSON.parse(await readFile(args.edits,'utf8')));
  if(args['view-angle']!==undefined)source.document.viewElevation=parseViewAngle();
 }else if(args.shared||args.cue!==undefined)throw Error('--cue and --shared require --edits or --view-angle');
 compileGuidedDocument(doc);
 if(args.describe){
  const sources=(doc.particleSources??[]).map(({id,document})=>({id,name:document.name,viewElevation:document.viewElevation??0,
   layers:document.emitters.map(e=>({id:e.id,name:e.name,preset:e.preset,enabled:e.enabled,options:e.options}))}));
  console.log(JSON.stringify({id:doc.id,cues:doc.cues.map(c=>({id:c.id,stage:c.phase,effect:c.effect})),sources,options:particleOptionSpecs},null,2));
  return;
 }
 if(args['save-guided']!==undefined){
  if(args.out!==undefined)throw Error('Choose --save-guided for editable JSON or --out for the game ZIP');
  const path=resolve(args['save-guided']);await writeAtomic(path,serializeGuidedDocument(doc));console.log(JSON.stringify({path}));return;
 }
 const path=resolve(args.out??'artifacts',doc.id+'-game-handoff.zip');
 await writeAtomic(path,new Uint8Array(await (await buildStagePackage(doc)).arrayBuffer()));console.log(JSON.stringify({path}));
}

function parseViewAngle(){
 const raw=args['view-angle'],degrees=Number(raw);
 if(!raw.trim()||!Number.isFinite(degrees)||degrees<0||degrees>90)throw Error('--view-angle must be between 0 and 90 degrees');
 return degrees;
}

async function renderParticles(doc) {
  if (args.edits !== undefined) doc=patchEmitterOptions(doc, JSON.parse(await readFile(args.edits, 'utf8')));
  if (args.seed !== undefined) doc.seed = Number(args.seed);
  const {blob, filename, ...stats} = await buildParticleReadyPackage(doc);
  const dir = resolve(args.out ?? 'artifacts');
  const path=join(dir,filename);
  await writeAtomic(path,new Uint8Array(await blob.arrayBuffer()));
  console.log(JSON.stringify({id:doc.id, path, ...stats},null,2));
}

async function renderSkeleton(doc) {
  for (const flag of ['edits','view-angle','cue','shared','save-guided']) {
    if (args[flag] !== undefined) throw Error('--' + flag + ' is unsupported for skeleton projects');
  }
  if (args.seed !== undefined) doc.seed = args.seed.trim() ? Number(args.seed) : NaN;
  validateSkeleton(doc);
  if (args.describe) {
    console.log(JSON.stringify(doc, null, 2));
    return;
  }
  const {blob,filename,...stats} = await buildSkeletonReadyPackage(doc);
  const path = resolve(args.out ?? 'artifacts', filename);
  await writeAtomic(path, new Uint8Array(await blob.arrayBuffer()));
  console.log(JSON.stringify({path,...stats}, null, 2));
}

async function main() {
  if (args.help) {
    console.log([
      'node tools/render.mjs --list-effects',
      'node tools/render.mjs --effect <id> [--describe | --edits <edits.json>] [--view-angle 0..90] [--seed N] [--out <dir>]',
      'node tools/render.mjs --project <file.particles.json> [--describe | --edits <edits.json>] [--view-angle 0..90] [--out <dir>]',
      'node tools/render.mjs --project <work.guided.json> [--describe | --out <dir>]',
      'node tools/render.mjs --project <work.skeleton.json> [--seed N] [--describe | --out <dir>]',
      'node tools/render.mjs --project <work.guided.json> --cue <id> --edits <layer-edits.json> [--shared] [--save-guided <file> | --out <dir>]',
      'node tools/render.mjs --list | --preset <id> [--out <dir>]',
      'node tools/render.mjs --project <file.vfx.json> --trust-source [--out <dir>]'
    ].join('\n'));
    return;
  }
  if (args['list-effects']) {
    console.log(JSON.stringify(particleCompositionExamples,null,2));
    return;
  }
  if (args.list) {
    console.log(PRESETS.map(p=>p.id+'\t'+p.name).join('\n'));
    return;
  }
  if ([args.effect,args.preset,args.project].filter(x=>x!==undefined).length>1)
    throw Error('Choose one of --effect, --project or --preset');
  let project, particleDoc;
  if (args.effect !== undefined) {
    particleDoc = createParticleComposition(args.effect);
  } else if (args.project !== undefined) {
    const source = await readFile(args.project,'utf8');
    const input = JSON.parse(source);
    if (input?.schema === SKELETON_SCHEMA) return renderSkeleton(input);
    if(input?.schema===GUIDED_SCHEMA||input?.schema===STAGE_PARTICLE_SCHEMA)return renderStage(parseGuidedDocument(source));
    if (input?.schema===PARTICLE_LAB_SCHEMA || input?.schema===GROUPED_PARTICLE_SCHEMA) {
      particleDoc = parseParticleLabDocument(source);
    } else {
      if (!args['trust-source']) throw Error('Project contains executable JavaScript. Review its source, then explicitly pass --trust-source. Node execution is not sandboxed.');
      project = input;
    }
  }
  if(args.cue!==undefined||args.shared||args['save-guided']!==undefined)throw Error('Stage options require a .guided.json project');
  if (args['view-angle'] !== undefined) {
    if (!particleDoc) throw Error('--view-angle requires a particle effect or particle document');
    particleDoc.viewElevation = parseViewAngle();
  }
  if (args.describe) {
    if (!particleDoc) throw Error('--describe requires a particle effect or particle document');
    console.log(JSON.stringify({document:particleDoc, options:particleOptionSpecs},null,2));
    return;
  }
  if (particleDoc) return renderParticles(particleDoc);
  if (args.edits !== undefined) throw Error('--edits requires a particle effect or particle document');
  if (args.project === undefined) project = createProject(args.preset ?? 'azure-slash');
  if (args.seed !== undefined) project.seed=Number(args.seed);
  validateProject(project);
  const out=resolve(args.out ?? `artifacts/${project.id}`);
  await mkdir(out,{recursive:true});
  await renderLegacyProject(project,out);
}

async function renderLegacyProject(project,out) {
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
}

try {
  await main();
} catch (error) {
  console.error(error.message);
  process.exitCode=1;
}
