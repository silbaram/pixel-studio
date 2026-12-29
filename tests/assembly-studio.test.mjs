// Taking the three confirmed effects apart in the Studio itself: src/effects/assembly and the layers that carry an assembly.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import * as pilot from '../tools/assembly-kit/kit/document.js';
import {MODULES,MATERIALS,RECIPES,EXAMPLES,addModule,applySteps,halvesOf,lengthOf,parseAssembly,prepare,serializeAssembly,swapModule,tidy,validateAssembly,wholeOf} from '../src/effects/assembly/generated/kit.js';
import {LABELS,RECOMMENDED,STORED_SCHEMA,assembledEffects,assemblyFor,cutStart,drawAssembly,effectOf,fromStored,hiddenFrames,isUsual,naturalDuration,recommended,setAssembly,studioPlanes,toStored,usualOf} from '../src/effects/assembly/model.js';
import {compileGuidedDocument,createCatalogCueProject,createDefaultCue,cueDurationLimit,guidedEffect,parseGuidedDocument,serializeGuidedDocument,validateGuidedDocument} from '../src/core/guided-authoring.js';
import {compileProject,renderProject,validateProject} from '../src/core/runtime.js';
import {buildStageAtlas} from '../src/core/stage-atlas.js';
import {createLayerDocument} from '../studio/easy/layer-model.js';
import {addEffect,replaceEffect} from '../studio/easy/easy-model.js';
import {buildCueReadyPackage} from '../studio/export/cue-ready.js';

const stages=['fireball','rocket','ground'],frames={ground:115};
const durationOf=id=>guidedEffect({cues:[]},id).upstream.duration;
const layered=(stage,document,seed=1)=>{const added=addEffect(createLayerDocument(),effectOf(stage),'impact'),cue=added.document.cues[0];cue.options.seed=seed;if(document)setAssembly(cue,document,durationOf(cue.effect));return added.document;};
// The usual assembly said in full. The Studio itself never stores it, for it is the confirmed drawing.
// Every frame of it is compared in assembly-studio-frames.test.mjs.
const spelled=stage=>{const {name,slots}=usualOf(stage);return {schema:STORED_SCHEMA,name,stage,slots};};
const longest=stage=>({...usualOf(stage),slots:usualOf(stage).slots.map(s=>({...s,knobs:Object.fromEntries(MODULES.get(s.module).knobs.includes('life')?[['life',1.6],['delay',20]]:[['delay',20]])}))});
const differing=(x,y)=>{let n=x.w===y.w&&x.h===y.h?0:1e9;for(const p of ['color','light'])for(let i=0;i<x[p].length;i++)if(x[p][i]!==y[p][i])n++;return n;};

test('the packed kit is the reviewed one',()=>{
  const r=spawnSync(process.execPath,['tools/pack-assembly-kit.mjs','--check'],{encoding:'utf8',cwd:new URL('../',import.meta.url)});
  assert.equal(r.status,0,r.stderr);
  assert.equal(MODULES.size,41);assert.equal(MATERIALS.size,17);
});

test('the window draws the picture the scene draws',()=>{
  for(const stage of stages){
    const seed=5,d={...recommended(stage),seed},plan=prepare(d),cue=layered(stage,d,seed).cues[0],project=createCatalogCueProject(cue,0),compiled=compileProject(project);
    let at=null;
    for(const n of [plan.stage.events.hit.frame,plan.stage.events.hit.frame+5]){
      const own=studioPlanes(wholeOf(halvesOf(plan,n))),{frame}=renderProject(project,n/30+1e-6,{compiled});
      const box=({w,h,color,light})=>{let a=w,b=-1,c=h,e=-1;for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++)if(color[i]>>>24||light[i]&0xffffff){a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);e=y;}return [a,c,b-a+1,e-c+1];};
      const [x,y,w,h]=box(own),[X,Y,W,H]=box(frame);assert.deepEqual([W,H],[w,h],stage+' F'+n);assert.ok(w>20);
      if(at)assert.deepEqual([X-x,Y-y],at);at=[X-x,Y-y];
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){const p=(y+j)*own.w+x+i,q=(Y+j)*frame.w+X+i;assert.equal(own.color[p],frame.color[q]);assert.equal(own.light[p],frame.light[q]&0xffffff);}
    }
  }
});

test('ready combinations are choices: valid, within sixteen modules, unlike the confirmed drawing and never what an effect starts with',()=>{
  assert.deepEqual(stages.map(s=>RECOMMENDED[s].name),['용암 바위','부드러운 꼬리 연기','푸른빛·화염']);
  assert.deepEqual(assembledEffects,stages.map(effectOf));assert.deepEqual(Object.keys(LABELS),stages);
  for(const stage of stages){
    const d=recommended(stage);validateAssembly(d);assert.ok(d.slots.length<=16&&!isUsual(d),stage);assert.deepEqual(lengthOf(d).early,[]);
    assert.deepEqual(usualOf(stage),RECIPES[stage]);assert.equal(toStored(usualOf(stage)),null);assert.equal(toStored({...usualOf(stage),name:'다른 이름'}),null);
    const doc=layered(stage,d);validateGuidedDocument(doc);assert.equal(doc.cues[0].options.assembly.name,RECOMMENDED[stage].name);assert.equal(hiddenFrames(doc.cues[0]),0);
    const hit=prepare(d).stage.events.hit.frame,a=drawAssembly(hit+5,1,{assembly:toStored(d)}),b=drawAssembly(hit+5,1,{assembly:spelled(stage)});assert.ok(differing(a,b)>200,stage);
    for(const e of EXAMPLES[stage])validateGuidedDocument(layered(stage,applySteps(RECIPES[stage],e.steps)));
  }
});

test('a layer keeps its assembly in the document, and a file of the trial opens as it is',()=>{
  for(const stage of stages){
    const d={...recommended(stage),seed:9},doc=layered(stage,d,9),again=parseGuidedDocument(serializeGuidedDocument(doc)),{options}=again.cues[0];
    assert.deepEqual(again,doc);assert.deepEqual(tidy(fromStored(options.assembly,options.seed)),tidy(d));
    const file=serializeAssembly(fromStored(options.assembly,options.seed));
    assert.deepEqual(parseAssembly(file),pilot.parseAssembly(file));assert.equal(pilot.serializeAssembly(pilot.parseAssembly(file)),file);
  }
});

test('what does not belong to a layer is refused',()=>{
  const doc=layered('fireball',recommended('fireball')),wrong=(change,words)=>{const d=structuredClone(doc);change(d.cues[0].options,d.cues[0]);assert.throws(()=>validateGuidedDocument(d),words);};
  wrong(o=>{o.assembly.stage='rocket';},/다른 효과/);
  wrong(o=>{delete o.edition;},/그림에서만/);
  wrong(o=>{o.assembly.schema='x';},/지원하지 않는/);
  wrong(o=>{o.assembly.more=1;},/형식/);
  wrong(o=>{o.assembly=null;},/형식/);
  wrong(o=>{o.assembly.slots=[...o.assembly.slots,{...o.assembly.slots[0],id:'one-more'}];},/16개까지/);
  wrong(o=>{o.assembly.slots[0].module='none';},/./);
  wrong(o=>{o.assembly.slots[0].knobs={size:99};},/./);
  wrong((o,c)=>{c.duration=8.5;},/./);
  const other=addEffect(createLayerDocument(),'flash','impact').document;other.cues[0].options.assembly=doc.cues[0].options.assembly;assert.throws(()=>validateGuidedDocument(other));
});

test('the time of a layer follows a longer assembly and comes back, but a time that was chosen stays',()=>{
  const id=effectOf('ground'),usual=durationOf(id),long=longest('ground'),l=lengthOf(long),doc=layered('ground'),cue=doc.cues[0];
  assert.equal(cue.duration,usual);assert.ok(l.frames>frames.ground+40);
  assert.equal(setAssembly(cue,long,usual),0);assert.equal(Math.ceil(cue.duration*30-1e-7),l.frames);assert.equal(cue.duration,naturalDuration(cue.options.assembly,usual));
  validateGuidedDocument(doc);
  setAssembly(cue,null,usual);assert.equal(cue.duration,usual);assert.equal(Object.hasOwn(cue.options,'assembly'),false);
  assert.deepEqual(doc.cues,layered('ground').cues,'restored: the same layer as before');
  cue.duration=2;assert.equal(setAssembly(cue,long,usual),l.frames-60);assert.equal(cue.duration,2);validateGuidedDocument(doc);
  // The confirmed drawing back again: 8 seconds are the limit of an effect without an assembly.
  const r=layered('rocket',longest('rocket')).cues[0];assert.ok(r.duration>8&&r.duration<=cueDurationLimit(guidedEffect({cues:[]},r.effect),r));
  r.duration-=.5;setAssembly(r,null,durationOf(r.effect));assert.equal(r.duration,durationOf(r.effect));
  // An old save without a version takes the confirmed one with the assembly.
  const old=createDefaultCue(id,'c');delete old.options.edition;setAssembly(old,recommended('ground'),usual);assert.equal(old.options.edition,assemblyFor(id).edition);
});

test('another effect in its place takes nothing of the assembly along',()=>{
  const doc=layered('rocket',recommended('rocket')),next=replaceEffect(doc,doc.cues[0].id,effectOf('ground')).document;
  assert.equal(Object.hasOwn(next.cues[0].options,'assembly'),false);validateGuidedDocument(next);
});

test('the longest assembly is a valid project of 30 frames a second, and what one sheet leaves out is reported with what begins before F0',async()=>{
  for(const stage of ['fireball','rocket']){
    const cue=layered(stage,longest(stage)).cues[0],project=validateProject(createCatalogCueProject(cue,0)),n=lengthOf(longest(stage)).frames;
    assert.ok(n>256);assert.equal(project.fps,30,stage);assert.equal(Math.ceil(project.duration*30-1e-7),n);
  }
  // Small and quick to draw: one module of a second, moved before the first frame.
  const {slots}=usualOf('ground'),slot=slots.find(s=>s.id==='leap-ground');
  const doc=layered('ground',{...usualOf('ground'),slots:[{...slot,knobs:{delay:-15}},...slots.filter(s=>s!==slot).slice(0,1)]});
  const {assembly}=doc.cues[0].options,cut=cutStart(assembly);assert.equal(cut.slots[0].slot,slot.id);assert.ok(cut.slots[0].frames>0&&/F0 이전/.test(cut.text));
  doc.cues[0].duration=.4;const told=[];
  const atlas=await buildStageAtlas(compileGuidedDocument(doc),{onLayout:r=>{told.push(r);}});
  assert.deepEqual(atlas.metadata.meta.vfx.stage.beforeFirstFrame,[{cue:doc.cues[0].id,...cut.slots[0]}]);
  assert.equal(told[0].frameCount,12);assert.equal(told[0].requestedFrames,12);
  const project=createCatalogCueProject(doc.cues[0],0);assert.deepEqual(project.provenance.assembly,{name:assembly.name,frames:lengthOf(fromStored(assembly,0)).frames,beforeFirstFrame:cut.slots});
  const plain=await buildStageAtlas(compileGuidedDocument((()=>{const d=layered('ground');d.cues[0].duration=.2;return d;})()));
  assert.equal(Object.hasOwn(plain.metadata.meta.vfx.stage,'beforeFirstFrame'),false);
  // One layer on its own. The cells and the smaller picture are in assembly-sheets.test.mjs.
  const long=layered('rocket',longest('rocket')),stop=Error('stop');let report;
  await assert.rejects(buildCueReadyPackage(long,long.cues[0].id,undefined,{onLayout:r=>{report=r;throw stop;}}),stop);
  assert.equal(report.requestedFrames,lengthOf(longest('rocket')).frames);assert.ok(report.frameCount<report.requestedFrames&&!report.whole&&report.scaled.scale<1);
});

test('hand-made: sixteen modules, nothing in it, one more, swapped',()=>{
  let d={...usualOf('ground'),name:'빈 것',slots:[]};const list=[...MODULES.keys()];
  for(let i=0;d.slots.length<16;i++)try{d=addModule(d,list[i%list.length]).document;}catch{}
  validateGuidedDocument(layered('ground',d));
  assert.throws(()=>addModule(d,list[0]));
  const s=usualOf('rocket').slots.find(s=>s.id==='trail-rocket'),t=swapModule(usualOf('rocket'),s.id,'trail.fireball');
  assert.ok(t.slots.some(x=>x.module==='trail.fireball'));validateGuidedDocument(layered('rocket',t));
});

test('the Studio does not load anything from tools',()=>{
  for(const f of ['src/effects/assembly/model.js','src/effects/assembly/generated/kit.js','studio/easy/assembly-editor.js','studio/easy/assembly-player.js','studio/easy/assembly-worker.js'])
    assert.doesNotMatch(readFileSync(new URL('../'+f,import.meta.url),'utf8'),/(?:from|import\()\s*['"][^'"]*tools\//,f);
});
