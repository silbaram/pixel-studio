import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm,open} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createParticleComposition} from '../src/effects/particle-compositions.js';
import {GUIDED_LIMIT,catalog,createGuidedCue,createCatalogCueProject,compileGuidedDocument,serializeGuidedDocument,parseGuidedDocument} from '../src/core/guided-authoring.js';
import {patchEmitterOptions,detachParticleSource,particleSource} from '../src/core/stage-particles.js';
import {detachStageSource,stageSources} from '../src/core/stage-sources.js';
import {createEasyDocument,placeSource,placeSourceReference,placeParticle,placeParticleReference,replaceEffect,previewEndTime} from '../studio/easy/easy-model.js';
import {skeletonNode} from '../studio/easy/skeleton-node.js';
import {readEditableArchive,readEditableSource} from '../studio/export/editable-source.js';
import {buildStagePackage} from '../studio/export/stage-package.js';
import {buildCueReadyPackage,catalogSheetSettings} from '../studio/export/cue-ready.js';
import {atlasLayout,frameSchedule} from '../src/core/export.js';
import {renderProject} from '../src/core/runtime.js';
import {sampleScenario,renderRecipeScene,validateScenario} from '../src/core/skill-recipe.js';

function fixture(){
 const effect=createParticleComposition('fire-impact');effect.seed=123;effect.viewElevation=45;
 const {document:first,cueId:launch}=placeParticle({...createEasyDocument(),cues:[]},effect,'launch');
 const {document,cueId:hit}=placeParticleReference(first,first.cues[0].effect,'impact');
 return {document,launch,hit,effect};
}

test('all default catalog cues fit one game sheet, preserving the native FPS when rearranging cells suffices',()=>{
 for(const effect of catalog.effects){
  const doc=createEasyDocument();
  doc.cues=[createGuidedCue(effect.id,'selected')];
  const project=compileGuidedDocument(doc).recipe.assets[0].project;
  assert.deepEqual(createCatalogCueProject(doc.cues[0],doc.seed),project,effect.id);
  const {columns,fps}=catalogSheetSettings(project);
  const schedule=frameSchedule({...project,fps});
  assert.ok(!atlasLayout(project,schedule.length,{columns}).limitError,effect.id);
  assert.ok(Math.abs(schedule.reduce((sum,frame)=>sum+frame.durationMs,0)-project.duration*1000)<1e-6,effect.id);
  if(fps<project.fps){
   const count=frameSchedule({...project,fps:fps+1}).length;
   for(let c=1;c<=count;c++)assert.ok(atlasLayout(project,count,{columns:c}).limitError,effect.id);
  }
 }
});

test('a muted catalog cue still produces a standalone project with the stage seed and validates draft options',()=>{
 const cue=createGuidedCue('flash','selected');
 const stage={...createEasyDocument(),seed:27,cues:[cue]};
 const expected=compileGuidedDocument(stage).recipe.assets[0].project;
 cue.enabled=false;
 assert.deepEqual(createCatalogCueProject(cue,stage.seed),expected);
 assert.throws(()=>createCatalogCueProject({...cue,options:{...cue.options,size:-1}},stage.seed),/size/);
});

test('CLI edits catalog options on only the chosen cue and rejects conflicting outputs before writing',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'catalog-edit-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const doc=createEasyDocument(),cue=doc.cues[0];
 doc.cues.push({...structuredClone(cue),id:'second'});
 const project=join(dir,'stage.zip'),edits=join(dir,'edits.json'),out=join(dir,'edited.guided.json');
 await writeFile(project,new Uint8Array(await (await buildStagePackage(doc)).arrayBuffer()));
 const cli=fileURLToPath(new URL('../tools/render.mjs',import.meta.url));
 const run=(...args)=>spawnSync(process.execPath,[cli,'--project',project,...args],{stdio:'ignore'}).status;
 await writeFile(edits,JSON.stringify({studioScale:1.4}));
 const modify=['--cue','second','--edits',edits];
 assert.equal(run(...modify,'--save-guided',out),0);
 const original=await readFile(project), originalEdits=await readFile(edits);
 for(const input of [project,edits])assert.equal(run(...modify,'--save-guided',input),1);
 assert.deepEqual(await readFile(project),original);
 assert.deepEqual(await readFile(edits),originalEdits);
 const good=await readFile(out,'utf8'),changed=parseGuidedDocument(good);
 assert.deepEqual(changed.cues[0],cue);
 assert.deepEqual(changed.cues[1].options,{...cue.options,studioScale:1.4});
 for(const invalid of [
  ['--describe','--save-guided',out],['--describe','--out',dir],['--save-guided',out,'--out',dir],
  [...modify,'--shared','--save-guided',out],['--cue','missing','--export-cue','--out',dir],['--export-cue','--out',dir]
 ])assert.equal(run(...invalid),1);
 for(const patch of [{studioScale:5},{unknown:0},null,[]]){
  await writeFile(edits,JSON.stringify(patch));
  assert.equal(run(...modify,'--save-guided',out),1);
 }
 assert.equal(await readFile(out,'utf8'),good);
});

test('re-exporting a renamed catalog game ZIP preserves the parent stage and reproduces the atlas from the runtime project',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'cue-roundtrip-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const doc={...createEasyDocument(),id:'effect',cues:[createGuidedCue('pixelfx-fire-flame-pillar','pillar'),createGuidedCue('flash','flash')]};
 const cli=fileURLToPath(new URL('../tools/render.mjs',import.meta.url));
 const run=(input,...args)=>assert.equal(spawnSync(process.execPath,[cli,'--project',input,...(args.includes('--out')?[]:['--out',dir]),...args],{stdio:['ignore','ignore','inherit']}).status,0);
 const stage=join(dir,'stage-effect.zip'),original=Buffer.from(await (await buildStagePackage(doc)).arrayBuffer());
 await writeFile(stage,original);
 assert.equal(spawnSync(process.execPath,[cli,'--project',stage,'--seed','78','--out',dir],{stdio:'ignore'}).status,1);
 run(stage,'--out',join(dir,'roundtrip')); // Stage and cue archives both carry effect.guided.json.
 assert.deepEqual(await readFile(join(dir,'roundtrip','stage-effect.zip')),original);
 assert.deepEqual(await readFile(stage),original);
 const pack=await buildCueReadyPackage(doc,'pillar');
 const renamed=join(dir,'renamed.zip');
 await writeFile(renamed,new Uint8Array(await pack.blob.arrayBuffer()));
 run(renamed);
 assert.deepEqual(await readFile(stage),original);
 const exportedCue=join(dir,'cue-effect.pillar.zip'), cueBytes=await readFile(exportedCue);
 assert.equal(spawnSync(process.execPath,[cli,'--project',exportedCue,'--seed','78','--out',dir],{stdio:'ignore'}).status,1);
 assert.deepEqual(await readFile(exportedCue),cueBytes);
 const reexport=new Blob([cueBytes]);
 const readEntry=async(zip,name)=>(await readEditableArchive(zip,{suffixes:[name]})).text;
 const atlas=JSON.parse(await readEntry(pack.blob,'atlas.json'));
 assert.deepEqual(JSON.parse(await readEntry(reexport,'atlas.json')),atlas);
 const runtime=await readEntry(reexport,'effect.vfx.json');
 const path=join(dir,'effect.vfx.json');
 await writeFile(path,runtime);
 run(path,'--trust-source');
 const project=JSON.parse(runtime);
 const regenerated=JSON.parse(await readFile(join(dir,project.id+'.composite.json'),'utf8'));
 assert.equal(project.fps,30);
 assert.equal(atlas.frames.length,150);
 assert.equal(atlas.frames.filter(f=>f.frame.y===atlas.frames[0].frame.y).length,19);
 assert.deepEqual(regenerated.meta.size,atlas.meta.size);
 assert.deepEqual(regenerated.frames,atlas.frames);
});

test('dense rig data round-trips through guided JSON and the stage ZIP under the byte limit',async()=>{
 const rig=JSON.parse(await readFile(new URL('../docs/examples/sword-swing.skeleton.json',import.meta.url)));
 rig.frameCount=120;
 rig.bones=Array.from({length:8},(_,i)=>({
  ...rig.bones[0],id:'bone'+i,parent:i?'bone'+(i-1):null,length:6,
  tracks:{angle:Array.from({length:64},(_,j)=>({time:j/24,value:j-i,easing:[.25,.1,.25,1]}))}
 }));
 rig.attachment={bone:'bone7',along:1};
 let doc={...createEasyDocument(),cues:[]};
 for(let i=0;i<9;i++)doc=placeSource(doc,{...rig,name:'Swing '+i,seed:i},'impact').document;
 const compact=JSON.stringify(doc);
 assert.ok(Buffer.byteLength(compact)>256*1024);
 assert.ok(Buffer.byteLength(compact)<GUIDED_LIMIT);
 assert.ok(Buffer.byteLength(JSON.stringify(doc,null,2))>GUIDED_LIMIT);
 const reopened=parseGuidedDocument(compact);
 assert.equal(serializeGuidedDocument(reopened),compact);
 const zip=new File([await buildStagePackage(reopened)],'stage.zip');
 assert.deepEqual(parseGuidedDocument(await readEditableSource(zip,'.guided.json')),doc);

 // Padding cannot make a genuinely oversized document fit. Use legal, full-precision keyframes.
 doc.sources=Array.from({length:16},(_,i)=>({...structuredClone(doc.sources[i%8]),id:'rig-'+i}));
 for(const {document} of doc.sources)for(const bone of document.bones)for(const key of bone.tracks.angle){
  key.value+=.123456789012345;
  key.easing=[.123456789012345,.234567890123456,.345678901234567,.456789012345678];
 }
 doc.cues.forEach((cue,i)=>{cue.effect=doc.sources[i].id;});
 assert.ok(Buffer.byteLength(JSON.stringify(doc))>GUIDED_LIMIT);
 assert.throws(()=>serializeGuidedDocument(doc),/1024 KiB/);
});

test('a delayed final hit is visible past the scenario event window',async()=>{
 const rig=JSON.parse(await readFile(new URL('../docs/examples/sword-swing.skeleton.json',import.meta.url)));
 rig.bones.forEach(bone=>{delete bone.tracks;});
 Object.assign(rig,{fps:4,frameCount:120,impact:{frame:119}});
 const doc=placeSource({...createEasyDocument(),cues:[]},rig,'impact').document;
 doc.cues[0].delay=3;
 const {scenario,recipe,handoff}=compileGuidedDocument(doc);
 const start=scenario.events.find(e=>e.event.type==='contact').at+3;
 assert.equal(scenario.duration,start+30);
 assert.equal(previewEndTime(doc,scenario),scenario.duration);
 const hit=sampleScenario(recipe,scenario,start+119/4);
 assert.equal(hit.impacts.length,1);
 const rigOnly=structuredClone(recipe);
 rigOnly.assets[0].project.layers.flash.enabled=false;
 assert.notDeepEqual(renderRecipeScene(hit,recipe,handoff.preview).rgba,renderRecipeScene(hit,rigOnly,handoff.preview).rgba);
 assert.equal(sampleScenario(recipe,scenario,scenario.duration).impacts.length,0);
 const late=structuredClone(scenario);
 late.events.at(-1).at=31;
 assert.throws(()=>validateScenario(late),/Event time/);
});

test('one authored source renders on two events, detached changes and disabled edges persist',()=>{
 const {document,launch,hit,effect}=fixture();
 assert.equal(document.particleSources.length,1);
 const {recipe,scenario,handoff}=compileGuidedDocument(parseGuidedDocument(serializeGuidedDocument(document)));
 assert.equal(recipe.assets.length,1);assert.equal(recipe.assets[0].project.params.viewElevation,45);
 assert.equal(recipe.bindings.find(b=>b.id===launch).assetId,recipe.bindings.find(b=>b.id===hit).assetId);
 const source=recipe.assets[0].project;
 assert.deepEqual(renderProject(source,.4).rgba,renderProject({...source,seed:5},.4).rgba);
 for(const time of [.2,1.4])assert.ok(renderRecipeScene(sampleScenario(recipe,scenario,time),recipe,handoff.preview).rgba.some(Boolean));
 const local=detachParticleSource(document,hit);
 local.document.emitters.forEach(e=>{e.enabled=false;});
 const after=compileGuidedDocument(document).recipe;
 assert.equal(after.assets.length,2);
 const changed=after.assets.find(a=>a.id===after.bindings.find(b=>b.id===hit).assetId);
 assert.ok(renderProject(changed.project,.4).rgba.every(v=>v===0));
 assert.deepEqual(document.particleSources[0].document,effect);
 const replaced=replaceEffect(document,hit,'smoke').document;
 assert.equal(replaced.particleSources.length,1);
 assert.throws(()=>patchEmitterOptions(effect,{'missing':{delay:.8}}),/Unknown emitter/);
 assert.throws(()=>patchEmitterOptions(effect,{'layer-3':{delay:99}}));
});
test('placing a reopened stage ZIP reuses its matching source, including an identical local copy',()=>{
 const {document,hit}=fixture();
 const copy=detachParticleSource(document,hit);
 const restored={...copy.document,stageSourceId:copy.id};
 const placed=placeParticle(document,restored,'residual');
 assert.equal(placed.document.particleSources.length,2);
 assert.equal(placed.document.cues.at(-1).effect,copy.id);
 restored.viewElevation=22;
 const edited=placeParticle(document,restored,'residual');
 assert.equal(edited.document.particleSources.length,3);
 assert.notEqual(edited.document.cues.at(-1).effect,copy.id);
 assert.equal(copy.document.viewElevation,45);
});
test('AI cue and emitter IDs edit the same document and produce the same ZIP as the UI',async()=>{
 const {document,launch,hit,effect}=fixture(),dir=await mkdtemp(join(tmpdir(),'stage-graph-'));
 const cli=fileURLToPath(new URL('../tools/render.mjs',import.meta.url)),src=join(dir,'input.guided.json');
 try{
  await writeFile(src,serializeGuidedDocument(document));
  const out=join(dir,'edited.guided.json'),edits=join(dir,'edits.json'),log=join(dir,'stdout');
  await writeFile(edits,JSON.stringify({'layer-3':{delay:.42},'layer-2':{enabled:false}}));
  async function run(input,...args){
   const stdout=await open(log,'w');
   try{assert.equal(spawnSync(process.execPath,[cli,'--project',input,...args],{stdio:['ignore',stdout.fd,'inherit']}).status,0);}
   finally{await stdout.close();}
   return JSON.parse(await readFile(log,'utf8'));
  }
  const description=await run(src,'--describe');
  assert.ok(!Object.hasOwn(description.sources[0],'canvasFit'));
  assert.ok((await run(src,'--describe','--inspect-canvas')).sources[0].canvasFit.current);
  assert.ok(description.cues.some(c=>c.id===hit));assert.equal(description.sources[0].layers[2].id,'layer-3');
  const archive=join(dir,'renamed.ZIP');
  await writeFile(archive,new Uint8Array(await (await buildStagePackage(document)).arrayBuffer()));
  assert.deepEqual(await run(archive,'--describe'),description);
  const optimized=await run(archive,'--cue',hit,'--export-cue','--fit-canvas','--split-depth','--out',dir);
  const optimal=optimized.canvasFit.recommended;
  assert.ok(optimal && optimized.canvasFit.sheetCount===3);
  const fitted=await readEditableSource(new File([await readFile(optimized.path)],'cue.zip'),'.particles.json');
  assert.deepEqual(JSON.parse(fitted),{...effect,width:optimal.width,height:optimal.height,splitDepth:true,stageSourceId:document.cues.find(c=>c.id===hit).effect});
  await run(archive,'--cue',hit,'--edits',edits,'--save-guided',out);
  const result=parseGuidedDocument(await readFile(out,'utf8'));
  const sourceFor=id=>particleSource(result,result.cues.find(c=>c.id===id).effect).document;
  assert.deepEqual(sourceFor(launch),effect);assert.equal(sourceFor(hit).emitters[2].options.delay,.42);assert.equal(sourceFor(hit).emitters[1].enabled,false);
  const {path}=await run(out,'--out',dir);
  assert.deepEqual(await readFile(path),Buffer.from(await (await buildStagePackage(result)).arrayBuffer()));
  await run(src,'--cue',launch,'--edits',edits,'--shared','--save-guided',out);
  const shared=parseGuidedDocument(await readFile(out,'utf8'));
  assert.equal(shared.particleSources.length,1);assert.equal(shared.particleSources[0].document.emitters[2].options.delay,.42);

  const rig=JSON.parse(await readFile(new URL('../docs/examples/sword-swing.skeleton.json',import.meta.url)));
  const first=placeSource(document,rig,'impact');
  const rigId=first.document.cues.at(-1).effect;
  const second=placeSourceReference(first.document,rigId,'launch');
  await writeFile(src,serializeGuidedDocument(second.document));
  await writeFile(edits,JSON.stringify({bone:'hand',along:.5,frame:9,seed:234}));
  const flags=['--cue',second.cueId,'--edits',edits];
  const described=await run(src,...flags,'--describe');
  assert.equal(described.options,undefined);
  const skeletonSpec=described.sources.find(s=>s.id===rigId);
  assert.equal(skeletonSpec.editScope,'document');
  assert.deepEqual(skeletonSpec.options,skeletonNode(rig,first.document.cues.at(-1)).options);
  assert.deepEqual(skeletonSpec.options.map(s=>s.key),['bone','along','frame','seed']);
  assert.deepEqual(skeletonSpec.options[0].values,rig.bones.map(b=>b.id));
  assert.equal(skeletonSpec.options.find(s=>s.key==='frame').max,rig.frameCount-1);
  const particleSpec=described.sources.find(s=>s.kind==='particle');
  assert.equal(particleSpec.editScope,'emitter');
  assert.ok(particleSpec.options.some(s=>s.key==='count'));
  assert.ok(particleSpec.options.some(s=>s.key==='enabled'));
  const variantId=described.cues.find(c=>c.id===second.cueId).effect;
  assert.notEqual(variantId,rigId);
  await run(src,...flags,'--save-guided',out);
  const variant=parseGuidedDocument(await readFile(out,'utf8')).sources.find(s=>s.id===variantId).document;
  assert.deepEqual(variant,described.sources.find(s=>s.id===variantId).document);
  assert.deepEqual(variant,{...rig,attachment:{bone:'hand',along:.5},impact:{frame:9},seed:234});
  const all=await run(src,...flags,'--shared','--describe');
  assert.equal(all.sources.filter(s=>s.kind==='skeleton').length,1);
  assert.deepEqual(all.sources.find(s=>s.id===rigId).document,variant);
  const solo=placeSource({...createEasyDocument(),cues:[]},rig,'impact').document;
  await writeFile(src,serializeGuidedDocument(solo));
  const soloDescription=await run(src,'--describe');
  assert.deepEqual(soloDescription.options,skeletonSpec.options);
  assert.deepEqual(soloDescription.sources[0].options,skeletonSpec.options);
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('stage imports reject dangling references, duplicate sources and executable fields',()=>{
 const {document}=fixture();
 for(const change of [
  d=>{d.particleSources=[];},
  d=>d.particleSources.push(structuredClone(d.particleSources[0])),
  d=>{d.particleSources[0].document.source='custom-code';},
  d=>{d.particleSources[0].id='smoke';},
  d=>{d.schema='vfx-studio/guided-authoring@1';}
 ]){
  const invalid=structuredClone(document);change(invalid);assert.throws(()=>parseGuidedDocument(JSON.stringify(invalid)));
 }
});

test('source reuse ignores object key order and respects emitter order and detached identities',()=>{
 const {document,hit}=fixture();
 const local=detachParticleSource(document,hit);
 const reverseKeys=value=>Array.isArray(value)?value.map(reverseKeys):
  value&&typeof value==='object'?Object.fromEntries(Object.entries(value).reverse().map(([k,v])=>[k,reverseKeys(v)])):value;
 const reopened=reverseKeys({...local.document,stageSourceId:local.id});
 const saved=parseGuidedDocument(serializeGuidedDocument(document));
 const same=placeSource(saved,reopened,'impact').document;
 assert.equal(stageSources(same).length,2);
 assert.equal(same.cues.at(-1).effect,local.id);
 reopened.emitters.reverse();
 const different=placeSource(same,reopened,'residual').document;
 assert.equal(stageSources(different).length,3);
 assert.deepEqual(stageSources(different).at(-1).document.emitters.map(e=>e.id),reopened.emitters.map(e=>e.id));
});

test('mixed stage preserves rig animation, seed, references and detached edits in game and editable data',async()=>{
 const rig=JSON.parse(await readFile(new URL('../docs/examples/sword-swing.skeleton.json',import.meta.url)));
 rig.attachment.along=.64;
 const {document:old}=fixture();
 const added=placeSource(old,rig,'impact');
 const sourceId=added.document.cues.at(-1).effect;
 const {document,cueId}=placeSourceReference(added.document,sourceId,'launch');
 assert.equal(old.schema,'vfx-studio/guided-authoring@2');
 assert.equal(document.schema,'vfx-studio/guided-authoring@3');
 assert.deepEqual(stageSources(document)[0],old.particleSources[0]);
 const reopened=parseGuidedDocument(serializeGuidedDocument(document));
 const {recipe,scenario,handoff}=compileGuidedDocument(reopened);
 const contact=recipe.bindings.find(b=>b.id===added.cueId);
 assert.equal(contact.trigger,'contact');
 assert.equal(recipe.bindings.find(b=>b.id===cueId).assetId,contact.assetId);
 assert.equal(recipe.assets.length,2);
 const snapshot=sampleScenario(recipe,scenario,1.2+(rig.impact.frame+2)/rig.fps);
 snapshot.impacts=snapshot.impacts.filter(v=>v.bindingId===added.cueId);
 snapshot.bodies=[];snapshot.trails=[];
 const rendered=renderRecipeScene(snapshot,recipe,handoff.preview);
 assert.ok(rendered.stats.colorPixels>0);
 snapshot.impacts[0].seed=rig.seed+1;
 assert.deepEqual(renderRecipeScene(snapshot,recipe,handoff.preview).rgba,rendered.rgba);
 const shortest={...rig,fps:60,frameCount:2,bones:rig.bones.map(({tracks,...bone})=>bone),impact:{frame:1},trail:{...rig.trail,startFrame:0,endFrame:1}};
 const placed=placeSource(old,shortest,'impact');
 assert.equal(placed.document.cues.at(-1).duration,2/60);
 assert.equal(replaceEffect(placed.document,placed.cueId,'smoke').document.cues.at(-1).duration,.05);
 const copy=detachStageSource(reopened,cueId);
 copy.document.impact.frame=5;
 const local=parseGuidedDocument(serializeGuidedDocument(reopened));
 assert.deepEqual(stageSources(local).find(s=>s.id===sourceId).document,rig);
 assert.equal(stageSources(local).find(s=>s.id===copy.id).document.impact.frame,5);
 assert.equal(compileGuidedDocument(local).recipe.assets.length,3);
 const invalid=structuredClone(local);invalid.sources[1].document.source='invalid';
 assert.throws(()=>parseGuidedDocument(JSON.stringify(invalid)));
});
