import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm,open} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createParticleComposition} from '../src/effects/particle-compositions.js';
import {compileGuidedDocument,serializeGuidedDocument,parseGuidedDocument} from '../src/core/guided-authoring.js';
import {patchEmitterOptions,detachParticleSource,particleSource} from '../src/core/stage-particles.js';
import {createEasyDocument,placeParticle,placeParticleReference,replaceEffect} from '../studio/easy/easy-model.js';
import {buildStagePackage} from '../studio/export/stage-package.js';
import {renderProject} from '../src/core/runtime.js';
import {sampleScenario,renderRecipeScene} from '../src/core/skill-recipe.js';

function fixture(){
 const effect=createParticleComposition('fire-impact');effect.seed=123;effect.viewElevation=45;
 const {document:first,cueId:launch}=placeParticle({...createEasyDocument(),cues:[]},effect,'launch');
 const {document,cueId:hit}=placeParticleReference(first,first.cues[0].effect,'impact');
 return {document,launch,hit,effect};
}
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
  assert.ok(description.cues.some(c=>c.id===hit));assert.equal(description.sources[0].layers[2].id,'layer-3');
  await run(src,'--cue',hit,'--edits',edits,'--save-guided',out);
  const result=parseGuidedDocument(await readFile(out,'utf8'));
  const sourceFor=id=>particleSource(result,result.cues.find(c=>c.id===id).effect).document;
  assert.deepEqual(sourceFor(launch),effect);assert.equal(sourceFor(hit).emitters[2].options.delay,.42);assert.equal(sourceFor(hit).emitters[1].enabled,false);
  const {path}=await run(out,'--out',dir);
  assert.deepEqual(await readFile(path),Buffer.from(await (await buildStagePackage(result)).arrayBuffer()));
  await run(src,'--cue',launch,'--edits',edits,'--shared','--save-guided',out);
  const shared=parseGuidedDocument(await readFile(out,'utf8'));
  assert.equal(shared.particleSources.length,1);assert.equal(shared.particleSources[0].document.emitters[2].options.delay,.42);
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
