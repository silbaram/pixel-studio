import {basename,dirname,join,resolve} from 'node:path';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {protectInputs, writeAtomic, writeBundle} from './render-output.mjs';
import {parseArgs} from 'node:util';
import {inspectParticleCanvas} from '../src/effects/particle-canvas-fit.js';
import {gamePackageFilename} from '../studio/export/game-package-filename.js';
import {createHash} from 'node:crypto';
import {editableSchemas,SKELETON_SCHEMA,PARTICLE_LAB_SCHEMA,GROUPED_PARTICLE_SCHEMA} from '../src/core/document-schemas.js';

const {values: args} = parseArgs({options: {
  search: {type:'string'}, compare: {type:'boolean'}, scan: {type:'boolean'}, times: {type:'string'},
  cue: {type:'string'}, shared: {type:'boolean'}, 'save-guided': {type:'string'}, 'export-cue': {type:'boolean'},
  'export-stage': {type:'boolean'}, 'sheet-scale': {type:'string'}, 'fewer-frames': {type:'boolean'},
  effect: {type:'string'}, project: {type:'string'}, preset: {type:'string'}, out: {type:'string'},
  edits: {type:'string'}, seed: {type:'string'}, 'view-angle': {type:'string'}, describe: {type:'boolean'},
  'inspect-canvas': {type:'boolean'}, 'fit-canvas': {type:'boolean'}, 'split-depth': {type:'boolean'},
  help: {type:'boolean'}, list: {type:'boolean'}, 'list-effects': {type:'boolean'}, 'trust-source': {type:'boolean'}
}});
const particleExportOptions=args['fit-canvas']||args['split-depth'];

let checkOutput;
function writeResult(path, contents) {
  return writeAtomic(path, contents, checkOutput);
}

async function readEdits() {
  if (args.edits !== '-') return JSON.parse(await readFile(args.edits,'utf8'));
  const {text} = await import('node:stream/consumers');
  return JSON.parse(await text(process.stdin));
}

async function compare(before,after,document,suffix) {
  const {writeComparison} = await import('./compare-effects.mjs');
  const result = await writeComparison({before,after,document,suffix,out:args.out,times:args.times,scan:args.scan});
  console.log(JSON.stringify(result,null,2));
}

function applySeed(doc){
 if(args.seed===undefined)return;
 const seed=Number(args.seed);
 if(!args.seed.trim()||!Number.isInteger(seed)||seed<0||seed>4294967295)throw Error('--seed must be an unsigned 32-bit integer');
 doc.seed=seed;
}

async function applySourceOptions(doc,patchOptions){
 if(args.edits!==undefined){
  const edits=await readEdits();
  doc=patchOptions(doc,edits);
 }
 if(args['view-angle']!==undefined){
  if(![PARTICLE_LAB_SCHEMA,GROUPED_PARTICLE_SCHEMA].includes(doc.schema))throw Error('--view-angle requires a particle effect or particle document');
  doc.viewElevation=parseViewAngle();
 }
 return doc;
}

async function renderStage(text,isCuePackage=false){
 if(args.compare)throw Error('--compare accepts a standalone effect. For a stage, compare its original particle or skeleton document.');
 const {parseGuidedDocument,serializeGuidedDocument,validateGuidedDocument,compileGuidedDocument,guidedEffect}=await import('../src/core/guided-authoring.js');
 const {stageSources,stageSource,detachStageSource,stageFormat}=await import('../src/core/stage-sources.js');
 const {putOptions}=await import('../src/effects/weather-size.js');
 const doc=parseGuidedDocument(text);
 applySeed(doc);
 if(isCuePackage && doc.cues.length!==1)throw Error('선택 효과 ZIP에는 구간이 하나만 있어야 합니다.');
 const cueId=args.cue??(isCuePackage?doc.cues[0].id:undefined);
 const cue=doc.cues.find(c=>c.id===cueId);
 const exportCue=args['export-cue']||(isCuePackage&&!args['export-stage']);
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
   const edits=await readEdits();
   if(!edits||typeof edits!=='object'||Array.isArray(edits))throw Error('Expected a JSON object of cue options');
   putOptions(cue,edits);
  }
 }else if(args.shared||(args.cue!==undefined&&!exportCue))throw Error('--cue requires --edits, --view-angle or --export-cue; --shared requires a source edit');
 validateGuidedDocument(doc);
 if((args['sheet-scale']!==undefined||args['fewer-frames'])&&!exportCue&&!args['export-stage'])throw Error('--sheet-scale and --fewer-frames belong to --export-cue or --export-stage');
 if(particleExportOptions){
  const source=cue&&stageSource(doc,cue.effect);
  if(!exportCue||!source||stageFormat(source.document).kind!=='particle')throw Error('Choose a particle cue with --cue <id> --export-cue for particle export options');
  return writeParticleGame({...source.document,stageSourceId:source.id});
 }
 if(args.describe){
  const sources=stageSources(doc).map(({id,document})=>{
   const format=stageFormat(document);
   return {id,kind:format.kind,name:document.name,...format.describe(document),
    ...(args['inspect-canvas'] && format.kind==='particle' && {canvasFit:inspectParticleCanvas(document)})};
  });
  if(args['inspect-canvas']&&!sources.some(source=>source.kind==='particle'))throw Error('--inspect-canvas requires a particle source');
  // Keep the old top-level options when every source uses the same option definitions.
  const options=sources.every(s=>s.options===sources[0].options)?sources[0]?.options:undefined;
  const cues=doc.cues.map(({phase,options,...cue})=>{
   const item={...cue,stage:phase};
   if(stageSource(doc,cue.effect))return item;
   return {...item,editScope:'cue',values:options,options:guidedEffect(doc,cue.effect).options};
  });
  console.log(JSON.stringify({id:doc.id,seed:doc.seed,cues,sources,options},null,2));
  return;
 }
 if(args['save-guided']!==undefined){
  compileGuidedDocument(doc);
  const path=resolve(args['save-guided']);await writeResult(path,serializeGuidedDocument(doc));console.log(JSON.stringify({path}));return;
 }
 if(exportCue){
  const {buildCueReadyPackage}=await import('../studio/export/cue-ready.js');
  const {blob,filename,...stats}=await buildCueReadyPackage(doc,cue.id,undefined,sheetOptions());
  const path=resolve(args.out??'artifacts',filename);
  await writeResult(path,new Uint8Array(await blob.arrayBuffer()));
  console.log(JSON.stringify({path,...stats}));return;
 }
 const {buildStagePackage,buildStageReadyPackage}=await import('../studio/export/stage-package.js');
 if(args['export-stage']){
  const {blob,filename,frameCount,requestedFrames,durationMs,sheet,clippedFrames,cutFrames}=await buildStageReadyPackage(doc,sheetOptions());
  const path=resolve(args.out??'artifacts',filename);
  await writeResult(path,new Uint8Array(await blob.arrayBuffer()));
  console.log(JSON.stringify({path,frames:frameCount,requestedFrames,durationMs,sheet,clippedFrames,cutFrames}));return;
 }
 const path=resolve(args.out??'artifacts',gamePackageFilename(doc));
 await writeResult(path,new Uint8Array(await (await buildStagePackage(doc)).arrayBuffer()));console.log(JSON.stringify({path}));
}

// Frames of an assembly, or of a separate material with room for every seed, are left out, and its picture is made smaller, only when the command says so.
function sheetOptions(){
 const scale=args['sheet-scale']===undefined?1:Number(args['sheet-scale']);
 return {sheetScale:scale,onLayout({frameCount,requestedFrames,whole,scaled}){
  if(whole===undefined||frameCount===requestedFrames||args['fewer-frames'])return;
  throw Error(requestedFrames+'장 가운데 '+frameCount+'장만 시트 한 장에 들어갑니다. '+
   (scaled?'--sheet-scale '+Math.floor(scale*scaled.scale*100)/100+'로 줄이면 모두 담을 수 있고, ':'')+'--fewer-frames를 붙이면 크기를 두고 장수를 줄입니다.');
 }};
}

function parseViewAngle(){
 const raw=args['view-angle'],degrees=Number(raw);
 if(!raw.trim()||!Number.isFinite(degrees)||degrees<0||degrees>90)throw Error('--view-angle must be between 0 and 90 degrees');
 return degrees;
}

async function renderParticles(doc) {
  const original=args.compare?structuredClone(doc):undefined;
  const {inspectParticleLabDocument,particleEditOptionSpecs,patchEmitterOptions}=await import('../src/effects/particle-lab.js');
  doc=await applySourceOptions(doc,patchEmitterOptions);
  applySeed(doc);
  if(args.compare) {
    const {createParticleLabPreview,createParticleLabProject}=await import('../src/effects/particle-lab.js');
    // The editor may lower preview FPS on over-budget documents. Scan at export FPS.
    const build=args.scan ? d=>createParticleLabProject(d,{checkAtlas:false}) : createParticleLabPreview;
    const after=build(doc);
    return compare(build(original),after,after.particleLab,'.particles.json');
  }
  if(args.describe){
    console.log(JSON.stringify({...inspectParticleLabDocument(doc),...(args['inspect-canvas']&&{canvasFit:inspectParticleCanvas(doc)}),options:particleEditOptionSpecs},null,2));
    return;
  }
  return writeParticleGame(doc);
}

async function writeParticleGame(source) {
  const {buildParticleReadyPackage}=await import('../studio/export/particle-ready.js');
  let doc=args['split-depth']?{...source,splitDepth:true}:source;
  const canvasFit=args['fit-canvas']?inspectParticleCanvas(doc):undefined;
  if(canvasFit?.recommended){
    const {width,height}=canvasFit.recommended;
    doc={...doc,width,height};
  }
  const dir = resolve(args.out ?? 'artifacts');
  // A suffix after the effect ID is a source ID in legacy stage ZIP names.
  const path=join(dir,(canvasFit?'fit-':'')+gamePackageFilename(doc));
  await checkOutput(path);
  const {blob,frames,durationMs,clippedFrames,cutFrames}=await buildParticleReadyPackage(doc);
  await writeResult(path,new Uint8Array(await blob.arrayBuffer()));
  console.log(JSON.stringify({id:doc.id, path, canvasFit, frames, durationMs, clippedFrames, cutFrames},null,2));
}

async function renderSkeleton(doc) {
  if(particleExportOptions)throw Error('--fit-canvas and --split-depth require a particle effect');
  for (const flag of ['cue','shared','save-guided','export-cue','export-stage','sheet-scale','fewer-frames']) {
    if (args[flag] !== undefined) throw Error('--' + flag + ' is unsupported for skeleton projects');
  }
  const {validateSkeleton,patchSkeletonOptions}=await import('../src/core/skeleton.js');
  validateSkeleton(doc);
  const original=args.compare?structuredClone(doc):undefined;
  doc=await applySourceOptions(doc,patchSkeletonOptions);
  applySeed(doc);
  validateSkeleton(doc);
  if (args.compare) {
    const {createSkeletonProject}=await import('../src/core/skeleton.js');
    return compare(createSkeletonProject(original),createSkeletonProject(doc),doc,'.skeleton.json');
  }
  if (args.describe) {
    if(args['inspect-canvas'])throw Error('--inspect-canvas requires a particle document');
    console.log(JSON.stringify(doc, null, 2));
    return;
  }
  const {buildSkeletonReadyPackage}=await import('../studio/export/skeleton-ready.js');
  const {blob,filename,...stats} = await buildSkeletonReadyPackage(doc);
  const path = resolve(args.out ?? 'artifacts', filename);
  await writeResult(path, new Uint8Array(await blob.arrayBuffer()));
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
  const file=await openAsBlob(path), createInflater=()=>Duplex.toWeb(createInflateRaw());
  let entry;
  try { entry=await readEditableArchive(file,{createInflater}); }
  catch(error) {
    if(error.code!=='VFX_ZIP_NO_MATCH')throw error;
    entry=await readEditableArchive(file,{suffixes:['.vfx.json'],createInflater});
  }
  const {text, suffix, isCuePackage}=entry;
  const input = JSON.parse(text);
  const schemas=suffix==='.vfx.json'?['vfx-studio/project@1']:editableSchemas.get(suffix);
  if (!schemas.includes(input?.schema))
    throw Error(`ZIP 원본 ${suffix}의 문서 형식이 확장자와 일치하지 않습니다.`);
  return {source: text, input, archiveName: basename(path), isCuePackage};
}

async function main() {
  if (args['inspect-canvas'] && !args.describe) throw Error('--inspect-canvas requires --describe');
  if (args.search !== undefined) {
    if (Object.keys(args).length !== 1) throw Error('Use --search <query> on its own');
    const {searchEffects} = await import('./effect-search.mjs');
    console.log(JSON.stringify(searchEffects(args.search),null,2));
    return;
  }
  if (args.scan && !args.compare) throw Error('--scan requires --compare');
  if (args.scan && args.times!==undefined) throw Error('Choose --scan for automatic selection or --times for specific timestamps');
  if (args.times !== undefined && !args.compare) throw Error('--times requires --compare');
  if (args.compare) {
    const allowed=['compare','scan','effect','preset','project','edits','view-angle','seed','times','out','trust-source'];
    const unsupported=Object.keys(args).find(key=>!allowed.includes(key));
    if(unsupported) throw Error('--'+unsupported+' cannot be combined with --compare');
    if([args.effect,args.preset,args.project].every(v=>v===undefined)) throw Error('Choose a --preset, --effect or --project to compare');
    if([args.edits,args.seed,args['view-angle']].every(v=>v===undefined)) throw Error('Choose a change with --edits, --seed or --view-angle');
  }
  const outputs=['help','list','list-effects','describe','out','save-guided'].filter(flag=>args[flag]!==undefined);
  if(outputs.length>1)throw Error('Choose one output: '+outputs.map(flag=>'--'+flag).join(' or '));
  if(particleExportOptions&&outputs.some(flag=>flag!=='out'))throw Error('--fit-canvas and --split-depth write a game ZIP. Use --out to choose the directory.');
  if(args['export-cue']&&outputs.some(flag=>flag!=='out'))
    throw Error('--export-cue writes a game ZIP. Use --out <dir> to choose the directory.');
  if(args['export-stage']&&(args['export-cue']||particleExportOptions||outputs.some(flag=>flag!=='out')))
    throw Error('--export-stage writes a complete stage sheet. Use --out <dir> to choose the directory.');
  if (args.help) {
    console.log([
      'node tools/render.mjs --search <keywords> (pass an empty string to list all presets and particle examples)',
      'node tools/render.mjs --preset <id> | --effect <id> | --project <file> --compare --edits <file or -> [--scan | --times 0.5,1.0] [--out <parent dir>]',
      '--describe lists editable metadata. Add --inspect-canvas to measure all frames of particle sources.',
      '--scan checks every output frame and highlights the first and largest pixel changes.',
      'Use --edits - to read a JSON object from stdin. Comparison prints the image and editable project paths.',
      'node tools/render.mjs --list-effects',
      'node tools/render.mjs --effect <id> | --project <particle.json or .zip> [--fit-canvas] [--split-depth] [--out <dir>]',
      'node tools/render.mjs --preset ice-pillar-burst [--edits <params.json>] [--describe | --out <dir>]',
      'node tools/render.mjs --project <studio.zip> [--describe | --out <dir>] (supports the same edits as the embedded original)',
      'node tools/render.mjs --effect <id> [--edits <edits.json>] [--view-angle 0..90] [--seed N] [--describe | --out <dir>]',
      'node tools/render.mjs --project <file.particles.json> [--edits <edits.json>] [--view-angle 0..90] [--describe | --out <dir>]',
      'node tools/render.mjs --project <work.guided.json> [--describe | --out <dir>]',
      'node tools/render.mjs --project <work.skeleton.json> [--edits <rig-edits.json>] [--seed N] [--describe | --out <dir>]',
      'node tools/render.mjs --project <work.guided.json> --cue <id> --edits <layer-edits.json> [--shared] [--save-guided <file> | --out <dir>]',
      'node tools/render.mjs --project <stage.zip> --cue <id> [--edits <options.json>] --export-cue [--out <dir>]',
      'node tools/render.mjs --project <work.guided.json or stage.zip> --export-stage [--out <dir>]',
      'node tools/render.mjs --project <cue.zip> [--edits <options.json>] [--export-cue] [--out <dir>]',
      'A long assembly of modules, or a large separate material, that does not fit on one sheet needs --sheet-scale <0..1> (all frames, drawn smaller) or --fewer-frames with either export.',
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
  checkOutput=await protectInputs([args.project, args.edits==='-' ? undefined : args.edits].filter(path=>path!==undefined));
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
  if(args.cue!==undefined||args.shared||args['export-cue']||args['export-stage']||args['sheet-scale']!==undefined||args['fewer-frames']||args['save-guided']!==undefined)throw Error('Stage options require a guided stage or cue project');
  if (particleDoc) return renderParticles(particleDoc);
  if(particleExportOptions)throw Error('--fit-canvas and --split-depth require a particle effect');
  if (args['view-angle'] !== undefined) throw Error('--view-angle requires a particle effect or particle document');
  if (args.project === undefined) {
    const {createProject}=await import('../src/effects/presets.js');
    project=createProject(args.preset ?? 'azure-slash');
  }
  const {validateProject}=await import('../src/core/runtime.js');
  const original=args.compare?structuredClone(project):undefined;
  applySeed(project);
  validateProject(project);
  const {applyEffectEdits,editableEffectControls}=await import('../src/core/effect-controls.js');
  if (args.edits !== undefined) {
    applyEffectEdits(project, await readEdits());
  }
  if (args.compare) return compare(original,project,project,'.vfx.json');
  if (args.describe) {
    if(args['inspect-canvas'])throw Error('--inspect-canvas requires a particle document');
    console.log(JSON.stringify({id:project.id, name:project.name, duration:project.duration, fps:project.fps,
      params:project.params, controls:editableEffectControls(project)},null,2));
    return;
  }
  const out=resolve(args.out ?? `artifacts/${project.id}`);
  await checkOutput(join(out,project.id+'.vfx.json'));
  const report=await writeBundle(out,stage=>renderLegacyProject(project,stage),checkOutput);
  console.log(JSON.stringify({out,...report},null,2));
}

async function renderLegacyProject(project,out) {
  const {buildAtlas,clipOf,createFerrumBundle,FERRUM_TARGET,ferrumUsageSource}=await import('../src/core/index.js');
  const {atlasContactSheet}=await import('./contact-sheet.mjs');
  const {consumerRuntimeFiles}=await import('../studio/export/export-runtime.js');
  const {encodePNG}=await import('./png.mjs');
  const {gameNotices,rendererNotice}=await import('../studio/export/game-notices.js');
  const sourceSha256=createHash('sha256').update(project.source).digest('hex');
  await writeFile(`${out}/${project.id}.vfx.json`,JSON.stringify(project,null,2));
  let combined;
  for(const pass of ['composite','color','light']) {
   const atlas=buildAtlas(project,{pass});atlas.metadata.meta.vfx.renderer.notice=rendererNotice;atlas.metadata.meta.vfx.sourceSha256=sourceSha256;atlas.metadata.meta.vfx.options=project.params;
   await writeFile(`${out}/${project.id}.${pass}.png`,encodePNG(atlas.width,atlas.height,atlas.rgba));
   await writeFile(`${out}/${project.id}.${pass}.json`,JSON.stringify(atlas.metadata,null,2));
   if(pass==='composite')combined=atlas;
  }
  await writeFile(`${out}/${project.id}.ferrum.json`,JSON.stringify(createFerrumBundle(clipOf(combined)),null,2));
  const sheet=atlasContactSheet(combined);
  await writeFile(`${out}/${project.id}.contact.png`,encodePNG(sheet.width,sheet.height,sheet.rgba));
  const report={project:project.id,sourceSha256,target:'ferrum2d @ '+FERRUM_TARGET.commit,frames:combined.metadata.frames.length,atlas:combined.stats,files:[`${project.id}.vfx.json`,...['composite','color','light'].flatMap(p=>[`${project.id}.${p}.png`,`${project.id}.${p}.json`]),`${project.id}.ferrum.json`,`${project.id}.contact.png`]};
  await writeFile(`${out}/report.json`,JSON.stringify(report,null,2));

  for(const [name,source] of Object.entries(consumerRuntimeFiles())){const path=`${out}/${name}`;await mkdir(dirname(path),{recursive:true});await writeFile(path,source);}
  await writeFile(`${out}/ferrum-integration.js`,ferrumUsageSource());

  const files={...gameNotices};
  for(const name of ['FERRUM','EVENTS']){
    const path='docs/'+name+'.md';
    files[path]=await readFile(new URL('../'+path,import.meta.url),'utf8');
  }
  for(const [name,contents] of Object.entries(files)){
    const path=join(out,name);
    await mkdir(dirname(path),{recursive:true});
    await writeFile(path,contents);
  }
  return report;
}

try {
  await main();
} catch (error) {
  console.error(args.compare || args.scan || args.times!==undefined || args.search!==undefined ? JSON.stringify({error:error.message}) : error.message);
  process.exitCode=1;
}
