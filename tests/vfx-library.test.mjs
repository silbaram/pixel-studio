import test from 'node:test';
import assert from 'node:assert/strict';
import {createProject,PRESETS} from '../src/effects/presets.js';
import {createParticleComposition} from '../src/effects/particle-compositions.js';
import {composeProjects} from '../src/core/composition.js';
import {renderProject} from '../src/core/runtime.js';
import {parseGuidedDocument,serializeGuidedDocument,compileGuidedDocument} from '../src/core/guided-authoring.js';
import {renderRecipeScene,sampleScenario} from '../src/core/skill-recipe.js';
import {studioSource,studioProject,patchStudioOptions} from '../src/core/studio-source.js';
import {stageSources} from '../src/core/stage-sources.js';
import {createEasyDocument,applySource,placeSource,applyStage} from '../studio/easy/easy-model.js';
import {buildCueReadyPackage} from '../studio/export/cue-ready.js';
import {readEditableArchive} from '../studio/export/editable-source.js';
import {listVfx,saveVfx,removeVfx} from '../studio/easy/vfx-library.js';
import {assemblyPreview,expandAssembly,prepareAssembly,applyAssembly} from '../studio/easy/assembly-vfx.js';
import {prepareRecipePreview} from '../src/core/skill-recipe.js';
import {newBundle} from '../src/effects/material-parts/bundle.js';
import {placeMaterialBundle} from '../studio/easy/library-model.js';

function local(){
 const data=new Map();
 return {
  key:i=>[...data.keys()][i],get length(){return data.size;},
  getItem:key=>data.get(key)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)
 };
}

test('library snapshots isolate stage references and tolerate a damaged neighbor',()=>{
 const storage=local();
 const particle=createParticleComposition('ice-shatter');
 particle.stageSourceId='particle-3';
 const snapshot=saveVfx(storage,particle,'  얼음  ');
 assert.equal(snapshot.name,'얼음');
 assert.equal(snapshot.stageSourceId,undefined);
 particle.seed++;
 assert.notEqual(snapshot.seed,particle.seed);
 assert.throws(()=>saveVfx(storage,particle,'얼음'),/다른 이름/);
 assert.throws(()=>saveVfx(storage,particle,'  '),/이름/);
 const [item]=listVfx(storage).items;
 assert.deepEqual(item.document,snapshot);
 saveVfx(storage,particle,'눈');
 storage.setItem(storage.key(1),'broken');
 assert.equal(listVfx(storage).unreadable,1);
 assert.equal(listVfx(storage).items.length,1);
 storage.setItem(storage.key(0),'changed');
 assert.throws(()=>removeVfx(storage,item),/다른 탭/);
});

function assembled(){
 const layers=[
  {id:'fire/campfire#flame-tongue',hidden:false,delay:0},
  {id:'holy/heal#heart',hidden:false,delay:5},
  {id:'explosions/big-explosion#wave',hidden:true,delay:4}
 ];
 const doc=placeMaterialBundle(null,{...newBundle(),layers},{type:'new'}).document;
 doc.cues[1].offsetX=15;
 return doc;
}

function previewClient(){
 let preview;
 return {renderScenario(recipe,...args){
  preview??=prepareRecipePreview(recipe);
  return preview(...args);
 }};
}

test('shelf shows conditional releases and delayed travel without rewriting the skill',async()=>{
 for(const reason of ['expired','cancelled','broken','completed',null]){
  const doc=createEasyDocument(),cue=doc.cues[0];
  if(reason){
   applyStage(cue,'residual',doc);
   cue.reason=reason;
  }else Object.assign(cue,{delay:1.5,untilEnd:true,cycle:.4});
  const storage=local(),snapshot=saveVfx(storage,doc,doc.name);
  const {recipe,scenario,condition}=assemblyPreview(snapshot);
  assert.ok(condition);
  const end=scenario.events.at(-1);
  assert.equal(end.event.reason,reason??'hit');
  assert.equal(scenario.events.some(e=>e.event.type==='contact'),!reason);
  const frame=prepareRecipePreview(recipe)(scenario.id,reason?end.at+.1:1.6,{...recipe.preview,pass:'composite'});
  assert.ok(frame.stats.colorPixels+frame.stats.lightPixels>0);
  if(reason==='cancelled')assert.equal((await prepareAssembly(snapshot,previewClient())).condition,condition);
  const result=expandAssembly(createEasyDocument(),snapshot);
  assert.deepEqual(result.document.cues[1],{...cue,id:result.cueId});
  assert.deepEqual(listVfx(storage).items[0].document,doc);
  assert.deepEqual(snapshot,doc);
  assert.equal(compileGuidedDocument(snapshot).scenario.events.at(-1).event.reason,'hit');
 }
});

test('a damaged name cannot shadow another shelf item or redirect deletion',()=>{
 const storage=local(),doc=createEasyDocument();
 saveVfx(storage,doc,'불꽃');
 const key=storage.key(0);
 storage.setItem(key+' ',storage.getItem(key));
 const {items,unreadable}=listVfx(storage);
 assert.equal(unreadable,1);
 assert.equal(items.length,1);
 removeVfx(storage,items[0]);
 assert.equal(storage.getItem(key),null);
 assert.ok(storage.getItem(key+' '));
});

test('whole assembly snapshots retain hidden rows, reject invalid documents and never overwrite names',()=>{
 const storage=local(),doc=assembled(),copy=structuredClone(doc);
 const saved=saveVfx(storage,doc,'  원본 조립  ');
 assert.deepEqual(doc,copy);
 assert.deepEqual(saved,{...copy,name:'원본 조립'});
 saveVfx(storage,doc,saved.name);
 assert.equal(storage.length,1);
 doc.cues[1].enabled=false;
 assert.throws(()=>saveVfx(storage,doc,saved.name),/다른 이름/);
 assert.throws(()=>saveVfx(storage,{...doc,cues:[]},'빈 조립'),/효과/);
 assert.throws(()=>saveVfx(storage,{...doc,source:'untrusted'},'코드'));
 assert.throws(()=>saveVfx({...storage,setItem(){throw Error('quota');}},doc,'추가'),/저장 공간/);
 const [item]=listVfx(storage).items;
 assert.deepEqual(item.document,saved);
 item.document.cues[0].enabled=false;
 assert.deepEqual(listVfx(storage).items[0].document,saved);
 removeVfx(storage,item);
 assert.equal(storage.length,0);
});

test('expansion maps stages to the current scene and isolates the incoming source graph',()=>{
 const particle=createParticleComposition('ice-shatter');
 const target=placeSource(createEasyDocument(),particle,'launch').document;
 const original=placeSource(placeSource(assembled(),particle,'residual').document,particle,'impact').document;
 const saved=saveVfx(local(),original,'편집 조립');
 const before=structuredClone(target);
 const {document}=expandAssembly(target,saved);
 assert.deepEqual(target,before);
 assert.deepEqual(document.cues.slice(0,target.cues.length),before.cues);
 assert.equal(document.cues[4].enabled,false);
 assert.equal(document.cues.at(-2).reason,'hit');
 assert.equal(document.cues.at(-1).effect,document.cues.at(-2).effect);
 assert.notEqual(document.cues.at(-1).effect,target.cues.at(-1).effect);
 assert.equal(stageSources(document).length,2);
 assert.equal(new Set(document.cues.map(c=>c.id)).size,document.cues.length);
 assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(document)),document);
 stageSources(document)[1].document.seed++;
 assert.deepEqual(stageSources(saved),stageSources(original));
 const full={...target,cues:Array.from({length:16},(_,i)=>({...target.cues[0],id:'cue-'+i}))};
 assert.throws(()=>expandAssembly(full,saved),/16/);
 assert.equal(full.cues.length,16);
});

test('one-row reuse preserves timing, color, additive light and authored offsets after shelf removal',async()=>{
 const storage=local(),original=assembled(),saved=saveVfx(storage,original,'한 줄');
 const prepared=await prepareAssembly(saved,previewClient());
 assert.equal(prepared.document.fps,30);
 assert.equal(prepared.document.duration,3);
 const target={...original,cues:[]};
 const mode={type:'add',stage:'impact'};
 const placed=applyAssembly(target,prepared,mode);
 removeVfx(storage,listVfx(storage).items[0]);
 assert.equal(target.cues.length,0);
 const restored=parseGuidedDocument(serializeGuidedDocument(placed.document));
 const second=applyAssembly(restored,prepared,mode).document;
 assert.equal(second.cues.length,2);
 assert.equal(stageSources(second).length,1);
 const repeated=applyAssembly(restored,prepared,{type:'replace',cueId:placed.cueId}).document;
 assert.deepEqual(repeated,restored);
 assert.ok(prepared.focusTime>=prepared.firstVisible&&prepared.focusTime<prepared.document.duration);
 const view=doc=>{
  const {recipe,scenario}=compileGuidedDocument(doc);
  const preview=prepareRecipePreview(recipe);
  return time=>preview(scenario.id,time,{...recipe.preview,includeFrame:true});
 };
 const before=view(original),after=view(restored);
 let color=0,light=0;
 for(const i of [0,3,8,10,22,65]){
  const a=before(i/30),b=after(i/30);
  color+=a.stats.colorPixels;light+=a.stats.lightPixels;
  for(const key of ['color','light'])assert.ok(Buffer.from(a.frame[key].buffer).equals(Buffer.from(b.frame[key].buffer)),key+' frame '+i);
 }
 assert.ok(color>0&&light>0);
 const destination=createEasyDocument(),cue=destination.cues[0];
 const replaced=applyAssembly(destination,prepared,{type:'replace',cueId:cue.id}).document;
 assert.equal(replaced.cues.length,1);
 assert.equal(replaced.cues[0].duration,cue.duration);
 assert.equal(replaced.cues[0].attachment,cue.attachment);
});

test('invalid or cancelled conversion never changes the saved stage',async()=>{
 const doc=assembled(),copy=structuredClone(doc);
 await assert.rejects(prepareAssembly(doc,previewClient(),()=>{throw Error('cancelled');}),/cancelled/);
 assert.deepEqual(doc,copy);
 for(const cue of doc.cues)cue.enabled=false;
 await assert.rejects(prepareAssembly(doc,previewClient()),/재생/);
});

test('built-in Studio effects preserve pixels and never import custom source',()=>{
 for(const {id} of PRESETS){
  const project=createProject(id);
  project.params.scale=.85;project.seed=731;
  const source=studioSource(project);
  assert.ok(!('source' in source));
  const restored=studioProject(source);
  assert.deepEqual(renderProject(restored,.32).rgba,renderProject(project,.32).rgba);
  assert.throws(()=>studioSource({...project,source:project.source+'\n// arbitrary change'}),/코드/);
  assert.throws(()=>studioProject({...source,source:project.source}));
  assert.throws(()=>studioProject({...source,params:{...source.params,unsupported:12}}));
  assert.throws(()=>studioProject({...source,preset:undefined}));
 }
});

test('mixed stage retains composed preset groups, keyframes, custom timing and authored seed',()=>{
 const ice=createProject('ice-pillar-burst'),flash=createProject('electric-impact');
 ice.params.burstTime=1.14;
 flash.layers.burst={tracks:{x:[{time:0,value:-5,easing:[.5,.1,.5,.8]},{time:.5,value:6}]}};
 const mix=composeProjects([{project:ice},{project:flash,start:.1,x:4}]);
 mix.layerOrder.reverse();
 const input=studioSource(mix);
 const stage=placeSource(createEasyDocument(),createParticleComposition('fire-impact'),'launch').document;
 const added=applySource(stage,input,{type:'add',stage:'impact'});
 const stored=parseGuidedDocument(serializeGuidedDocument(added.document));
 const doc=stageSources(stored)[1].document;
 assert.deepEqual(doc,input);
 assert.ok(!JSON.stringify(input).includes('"source"'));
 const restored=studioProject(doc);
 assert.deepEqual(restored.layerOrder,mix.layerOrder);
 assert.deepEqual(restored.composition.inputs[1].project.layers,flash.layers);
 assert.equal(restored.composition.inputs[0].project.params.burstTime,1.14);
 assert.deepEqual(renderProject(restored,.5).rgba,renderProject(mix,.5).rgba);
 const bad=structuredClone(stored);
 bad.sources[1].document.inputs[1].effect.source='untrusted';
 assert.throws(()=>parseGuidedDocument(JSON.stringify(bad)));
 assert.throws(()=>studioSource(composeProjects([{project:{...ice,source:'custom()'}}])),/코드/);
});

test('advanced stage keeps its own seed and exposes editable parameters in a standalone cue ZIP',async()=>{
 const base=createProject('ice-pillar-burst');
 base.fps=6;
 const input=studioSource(base);
 const updated=patchStudioOptions(input,{burstTime:1.14});
 assert.equal(input.params.burstTime,.94);
 assert.throws(()=>patchStudioOptions(updated,{burstTime:-1}));
 const {document,cueId}=placeSource({...createEasyDocument(),cues:[]},updated,'impact');
 const scene=seed=>{
  const {recipe,scenario,handoff}=compileGuidedDocument({...document,seed});
  return renderRecipeScene(sampleScenario(recipe,scenario,2.5),recipe,handoff.preview);
 };
 const first=scene(8);
 assert.ok(first.stats.colorPixels>0);
 assert.deepEqual(first.rgba,scene(900).rgba);
 const pack=await buildCueReadyPackage(document,cueId);
 const result=await readEditableArchive(new File([pack.blob],pack.filename));
 assert.ok(result.isCuePackage);
 const reopened=parseGuidedDocument(result.text);
 assert.deepEqual(reopened,document);
 assert.equal(reopened.sources[0].document.params.burstTime,1.14);
});

test('a library replacement retains timing and frees the previous source even at the 16 cue limit',()=>{
 let stage={...createEasyDocument(),cues:[]};
 for(let i=0;i<16;i++)stage=placeSource(stage,{...createParticleComposition('holy-rise'),seed:i},'impact').document;
 const input=studioSource(createProject());
 const cue=stage.cues[0];
 cue.delay=.23;cue.offsetX=-4;
 assert.throws(()=>applySource(stage,input,{type:'add',stage:'impact'}),/16/);
 const result=applySource(stage,input,{type:'replace',cueId:cue.id});
 assert.equal(result.document.sources.length,16);
 assert.equal(result.document.cues[0].delay,.23);
 assert.equal(result.document.cues[0].offsetX,-4);
 assert.equal(result.document.cues[0].effect,'studio-1');
 assert.equal(stage.particleSources.length,16);
});
