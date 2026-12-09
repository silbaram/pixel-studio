import {basename,dirname,join,resolve} from 'node:path';
import {readFile,writeFile,mkdir,mkdtemp,rename,rm} from 'node:fs/promises';
import {parseArgs} from 'node:util';
import {gamePackageFilename} from '../studio/export/game-package-filename.js';
import {createHash} from 'node:crypto';
import {editableSchemas,SKELETON_SCHEMA} from '../src/core/document-schemas.js';

const {values: args} = parseArgs({options: {
  cue: {type:'string'}, shared: {type:'boolean'}, 'save-guided': {type:'string'}, 'export-cue': {type:'boolean'},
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

function applySeed(doc){
 if(args.seed===undefined)return;
 const seed=Number(args.seed);
 if(!args.seed.trim()||!Number.isInteger(seed)||seed<0||seed>4294967295)throw Error('--seed must be an unsigned 32-bit integer');
 doc.seed=seed;
}

async function applySourceOptions(doc,patchOptions){
 if(args.edits!==undefined){
  const edits=JSON.parse(await readFile(args.edits,'utf8'));
  doc=patchOptions(doc,edits);
 }
 if(args['view-angle']!==undefined){
  if(doc.schema===SKELETON_SCHEMA)throw Error('--view-angle requires a particle effect or particle document');
  doc.viewElevation=parseViewAngle();
 }
 return doc;
}

async function renderStage(text,isCuePackage=false){
 const {parseGuidedDocument,serializeGuidedDocument,validateGuidedDocument,compileGuidedDocument,guidedEffect}=await import('../src/core/guided-authoring.js');
 const {stageSources,stageSource,detachStageSource,stageFormat}=await import('../src/core/stage-sources.js');
 const doc=parseGuidedDocument(text);
 applySeed(doc);
 if(isCuePackage && doc.cues.length!==1)throw Error('선택 효과 ZIP에는 구간이 하나만 있어야 합니다.');
 const cueId=args.cue??(isCuePackage?doc.cues[0].id:undefined);
 const cue=doc.cues.find(c=>c.id===cueId);
 const exportCue=args['export-cue']||isCuePackage;
 const editing=args.edits!==undefined||args['view-angle']!==undefined;
 if((editing||exportCue||args.cue!==undefined)&&!cue)throw Error('Choose an existing --cue ID from --describe');
 if(editing){
  const source=stageSource(doc,cue.effect);
  if(source){
   const target=args.shared?source:detachStageSource(doc,cue.id);
   target.document=await applySourceOptions(target.document,stageFormat(target.document).patchOptions);
  }else{
   if(args.shared)throw Error('Catalog options belong to one cue. Remove --shared.');
   if(args['view-angle']!==undefined)throw Error('--view-angle requires a particle source');
   const edits=JSON.parse(await readFile(args.edits,'utf8'));
   if(!edits||typeof edits!=='object'||Array.isArray(edits))throw Error('Expected a JSON object of cue options');
   cue.options={...cue.options,...edits};
  }
 }else if(args.shared||(args.cue!==undefined&&!exportCue))throw Error('--cue requires --edits, --view-angle or --export-cue; --shared requires a source edit');
 validateGuidedDocument(doc);
 if(args.describe){
  const sources=stageSources(doc).map(({id,document})=>{
   const format=stageFormat(document);
   return {id,kind:format.kind,name:document.name,...format.describe(document)};
  });
  // Keep the old top-level options when every source uses the same option definitions.
  const options=sources.every(s=>s.options===sources[0].options)?sources[0]?.options:undefined;
  const cues=doc.cues.map(c=>{
   const item={id:c.id,stage:c.phase,effect:c.effect};
   if(stageSource(doc,c.effect))return item;
   return {...item,editScope:'cue',values:c.options,options:guidedEffect(doc,c.effect).options};
  });
  console.log(JSON.stringify({id:doc.id,seed:doc.seed,cues,sources,options},null,2));
  return;
 }
 if(args['save-guided']!==undefined){
  compileGuidedDocument(doc);
  const path=resolve(args['save-guided']);await writeAtomic(path,serializeGuidedDocument(doc));console.log(JSON.stringify({path}));return;
 }
 if(exportCue){
  const {buildCueReadyPackage}=await import('../studio/export/cue-ready.js');
  const {blob,filename,...stats}=await buildCueReadyPackage(doc,cue.id);
  const path=resolve(args.out??'artifacts',filename);
  await writeAtomic(path,new Uint8Array(await blob.arrayBuffer()));
  console.log(JSON.stringify({path,...stats}));return;
 }
 const {buildStagePackage}=await import('../studio/export/stage-package.js');
 const path=resolve(args.out??'artifacts',gamePackageFilename(doc));
 await writeAtomic(path,new Uint8Array(await (await buildStagePackage(doc)).arrayBuffer()));console.log(JSON.stringify({path}));
}

function parseViewAngle(){
 const raw=args['view-angle'],degrees=Number(raw);
 if(!raw.trim()||!Number.isFinite(degrees)||degrees<0||degrees>90)throw Error('--view-angle must be between 0 and 90 degrees');
 return degrees;
}

async function renderParticles(doc) {
  const {inspectParticleLabDocument,particleEditOptionSpecs,patchEmitterOptions}=await import('../src/effects/particle-lab.js');
  doc=await applySourceOptions(doc,patchEmitterOptions);
  applySeed(doc);
  if(args.describe){
    console.log(JSON.stringify({...inspectParticleLabDocument(doc),options:particleEditOptionSpecs},null,2));
    return;
  }
  const {buildParticleReadyPackage}=await import('../studio/export/particle-ready.js');
  const {blob, filename, ...stats} = await buildParticleReadyPackage(doc);
  const dir = resolve(args.out ?? 'artifacts');
  const path=join(dir,filename);
  await writeAtomic(path,new Uint8Array(await blob.arrayBuffer()));
  console.log(JSON.stringify({id:doc.id, path, ...stats},null,2));
}

async function renderSkeleton(doc) {
  for (const flag of ['cue','shared','save-guided','export-cue']) {
    if (args[flag] !== undefined) throw Error('--' + flag + ' is unsupported for skeleton projects');
  }
  const {validateSkeleton,patchSkeletonOptions}=await import('../src/core/skeleton.js');
  validateSkeleton(doc);
  doc=await applySourceOptions(doc,patchSkeletonOptions);
  applySeed(doc);
  validateSkeleton(doc);
  if (args.describe) {
    console.log(JSON.stringify(doc, null, 2));
    return;
  }
  const {buildSkeletonReadyPackage}=await import('../studio/export/skeleton-ready.js');
  const {blob,filename,...stats} = await buildSkeletonReadyPackage(doc);
  const path = resolve(args.out ?? 'artifacts', filename);
  await writeAtomic(path, new Uint8Array(await blob.arrayBuffer()));
  console.log(JSON.stringify({path,...stats}, null, 2));
}

async function readProjectInput(path) {
  if (!/\.zip$/i.test(path)) {
    const source = await readFile(path,'utf8');
    return {source, input: JSON.parse(source)};
  }
  const {openAsBlob} = await import('node:fs');
  const {Duplex} = await import('node:stream');
  const {createInflateRaw} = await import('node:zlib');
  const {readEditableArchive} = await import('../studio/export/editable-source.js');
  const {text, suffix, isCuePackage} = await readEditableArchive(await openAsBlob(path), {
    createInflater: () => Duplex.toWeb(createInflateRaw())
  });
  const input = JSON.parse(text);
  if (!editableSchemas.get(suffix).includes(input?.schema))
    throw Error(`ZIP 원본 ${suffix}의 문서 형식이 확장자와 일치하지 않습니다.`);
  return {source: text, input, archiveName: basename(path), isCuePackage};
}

async function main() {
  const outputs=['help','list','list-effects','describe','out','save-guided'].filter(flag=>args[flag]!==undefined);
  if(outputs.length>1)throw Error('Choose one output: '+outputs.map(flag=>'--'+flag).join(' or '));
  if(args['export-cue']&&outputs.some(flag=>flag!=='out'))
    throw Error('--export-cue writes a game ZIP. Use --out <dir> to choose the directory.');
  if (args.help) {
    console.log([
      'node tools/render.mjs --list-effects',
      'node tools/render.mjs --project <studio.zip> [--describe | --out <dir>] (supports the same edits as the embedded original)',
      'node tools/render.mjs --effect <id> [--edits <edits.json>] [--view-angle 0..90] [--seed N] [--describe | --out <dir>]',
      'node tools/render.mjs --project <file.particles.json> [--edits <edits.json>] [--view-angle 0..90] [--describe | --out <dir>]',
      'node tools/render.mjs --project <work.guided.json> [--describe | --out <dir>]',
      'node tools/render.mjs --project <work.skeleton.json> [--edits <rig-edits.json>] [--seed N] [--describe | --out <dir>]',
      'node tools/render.mjs --project <work.guided.json> --cue <id> --edits <layer-edits.json> [--shared] [--save-guided <file> | --out <dir>]',
      'node tools/render.mjs --project <stage.zip> --cue <id> [--edits <options.json>] --export-cue [--out <dir>]',
      'node tools/render.mjs --project <cue.zip> [--edits <options.json>] [--export-cue] [--out <dir>]',
      'node tools/render.mjs --list | --preset <id> [--out <dir>]',
      'node tools/render.mjs --project <file.vfx.json> --trust-source [--out <dir>]'
    ].join('\n'));
    return;
  }
  if (args['list-effects']) {
    const {particleCompositionExamples}=await import('../src/effects/particle-compositions.js');
    console.log(JSON.stringify(particleCompositionExamples,null,2));
    return;
  }
  if (args.list) {
    const {PRESETS}=await import('../src/effects/presets.js');
    console.log(PRESETS.map(p=>p.id+'\t'+p.name).join('\n'));
    return;
  }
  if ([args.effect,args.preset,args.project].filter(x=>x!==undefined).length>1)
    throw Error('Choose one of --effect, --project or --preset');
  let project, particleDoc;
  if (args.effect !== undefined) {
    const {createParticleComposition}=await import('../src/effects/particle-compositions.js');
    particleDoc = createParticleComposition(args.effect);
  } else if (args.project !== undefined) {
    const {source, input, archiveName, isCuePackage} = await readProjectInput(args.project);
    if (input?.schema === SKELETON_SCHEMA) return renderSkeleton(input);
    if(editableSchemas.get('.guided.json').includes(input?.schema))return renderStage(source,isCuePackage);
    if (editableSchemas.get('.particles.json').includes(input?.schema)) {
      const {parseParticleFile}=await import('../studio/particles/particles-import.js');
      particleDoc = parseParticleFile(source, archiveName);
    } else {
      if (!args['trust-source']) throw Error('Project contains executable JavaScript. Review its source, then explicitly pass --trust-source. Node execution is not sandboxed.');
      project = input;
    }
  }
  if(args.cue!==undefined||args.shared||args['export-cue']||args['save-guided']!==undefined)throw Error('Stage options require a guided stage or cue project');
  if (particleDoc) return renderParticles(particleDoc);
  if (args['view-angle'] !== undefined) throw Error('--view-angle requires a particle effect or particle document');
  if (args.describe) throw Error('--describe requires an editable source or stage project');
  if (args.edits !== undefined) throw Error('--edits requires a particle effect or particle document');
  if (args.project === undefined) {
    const {createProject}=await import('../src/effects/presets.js');
    project=createProject(args.preset ?? 'azure-slash');
  }
  const {validateProject}=await import('../src/core/runtime.js');
  applySeed(project);
  validateProject(project);
  const out=resolve(args.out ?? `artifacts/${project.id}`);
  await mkdir(out,{recursive:true});
  await renderLegacyProject(project,out);
}

async function renderLegacyProject(project,out) {
  const {renderProject,compileProject,buildAtlas,createFerrumBundle,frameSchedule,ferrumUsageSource}=await import('../src/core/index.js');
  const {consumerRuntimeFiles}=await import('../studio/export/export-runtime.js');
  const {encodePNG}=await import('./png.mjs');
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
