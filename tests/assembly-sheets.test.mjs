// The sheets of an assembly that lasts longer than the 256 frames of every other effect: all frames where they fit, a smaller picture or
// fewer frames only as an answer, and nothing else changed by it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {MODULES,lengthOf} from '../src/effects/assembly/generated/kit.js';
import {effectOf,momentsOf,recommended,setAssembly,usualOf} from '../src/effects/assembly/model.js';
import {compileGuidedDocument,createCatalogCueProject,createDefaultCue,guidedEffect,parseGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {LIMITS,compileProject,frameLimit,renderProject,validateProject} from '../src/core/runtime.js';
import {atlasLayout,buildAtlas,frameSchedule} from '../src/core/export.js';
import {bakeFrames} from '../src/core/frame-source.js';
import {buildStageAtlas} from '../src/core/stage-atlas.js';
import {clipOf,keptFrames,largestScale,scaledCue,scaledWork} from '../src/core/sheet-fit.js';
import {createFerrumBundle} from '../src/adapters/ferrum.js';
import {createLayerDocument} from '../studio/easy/layer-model.js';
import {addEffect} from '../studio/easy/easy-model.js';
import {sheetChoices,sheetLine,sheetQuestion} from '../studio/easy/sheet-choice.js';
import {buildCueReadyPackage,catalogSheetSettings,planCueSheet} from '../studio/export/cue-ready.js';
import {readEditableArchive,readCompositeArchive} from '../studio/export/editable-source.js';
import {buildStageReadyPackage} from '../studio/export/stage-package.js';

const durationOf=id=>guidedEffect({cues:[]},id).upstream.duration;
const layered=(stage,document,scale=1)=>{const doc=addEffect(createLayerDocument(),effectOf(stage),'impact').document,cue=doc.cues[0];cue.options.seed=1;cue.options.studioScale=scale;setAssembly(cue,document,durationOf(cue.effect));return doc;};
// Everything as late and as long as it can be: launch F63, hit F80, 324 frames.
const late=(stage,only)=>{const d=usualOf(stage);return {...d,name:'긴 조립',slots:d.slots.filter(s=>!only||only.includes(s.id)).map(s=>({...s,knobs:{delay:45,...(MODULES.get(s.module).knobs.includes('life')?{life:1.6}:{})}}))};};
// The same length with three modules, which is quick to draw.
const quick=['cast-rocket','strike-rocket','stones-rocket','scorch-rocket'];
const same=(a,b)=>Buffer.compare(Buffer.from(a.buffer,a.byteOffset,a.byteLength),Buffer.from(b.buffer,b.byteOffset,b.byteLength))===0;
const cell=({rgba,width},{x,y,w,h})=>{const out=new Uint8Array(w*h*4);for(let row=0;row<h;row++)out.set(rgba.subarray(((y+row)*width+x)*4,((y+row)*width+x+w)*4),row*w*4);return out;};
const times=frames=>{let t=0;return frames.map(f=>{const at=t;t+=f.duration;return Math.round(at*.03);});};
const stop=Error('stop');
const planned=(build)=>new Promise((resolve,reject)=>{let plan;build(p=>{plan=p;throw stop;}).then(()=>reject(Error('not asked')),e=>e===stop?resolve(plan):reject(e));});

test('which frames stay: all that matter, the others evenly over the whole length',()=>{
  const firm=[63,80,315,316],keep=keptFrames(324,270,firm,[40,41,42]);
  assert.equal(keep.length,270);assert.equal(keep[0],0);
  for(const n of [...firm,40,41,42])assert.ok(keep.includes(n),String(n));
  const gone=Array.from({length:324},(_,n)=>n).filter(n=>!keep.includes(n));
  assert.ok(gone.every((n,i)=>!i||n-gone[i-1]>1),'never two in a row while more than half stay');
  for(const [from,to] of [[0,108],[108,216],[216,324]])assert.ok(Math.abs(gone.filter(n=>n>=from&&n<to).length-18)<=2,'a third of them in each third');
  assert.deepEqual(keptFrames(5,9,[1]),[0,1,2,3,4]);
  assert.deepEqual(keptFrames(20,3,[7,12]),[0,7,12]);assert.equal(keptFrames(20,2,[7,12]),null);
  // Without room for all beginnings, still those that must not be missed.
  const tight=keptFrames(100,12,[50,60],Array.from({length:30},(_,n)=>2*n+1));assert.equal(tight.length,12);assert.ok(tight.includes(50)&&tight.includes(60));
});

test('only an assembly has the longer limit, and it keeps its 30 frames a second',()=>{
  const long=createCatalogCueProject(layered('rocket',late('rocket')).cues[0],0);
  assert.equal(long.fps,30);assert.equal(frameSchedule(validateProject(long)).length,324);assert.equal(frameLimit(long),512);
  assert.throws(()=>validateProject({...long,duration:17.1}),/512/);
  const other=createCatalogCueProject(createDefaultCue('pixelfx-moves-rocket-launcher','c'),0);
  assert.equal(frameLimit(other),LIMITS.frames);assert.equal(LIMITS.frames,256);
  assert.throws(()=>validateProject({...other,duration:8.6}),/256/);
  // The shorter schedule belongs to one length. After a change of the time it says nothing.
  const thin={...long,sheetFrames:{of:324,keep:[0,63,80,315,316]}},s=frameSchedule(thin);
  assert.deepEqual(s.map(f=>Math.round(f.time*30)),[0,63,80,315,316]);assert.ok(Math.abs(s.reduce((n,f)=>n+f.durationMs,0)-10800)<1e-6);
  assert.equal(frameSchedule({...thin,duration:4}).length,120);
  for(const wrong of [{of:324,keep:[1,2]},{of:324,keep:[0,5,5]},{of:10,keep:[0,10]},{of:513,keep:[0]},{of:324,keep:[]},{keep:[0]}])assert.throws(()=>validateProject({...long,sheetFrames:wrong}),/sheetFrames/);
  assert.deepEqual(momentsOf(layered('rocket',late('rocket')).cues[0].options.assembly,1,324).firm,[63,80,315,316]);
});

test('the plan of the layer ZIP: what fits, and the largest scale at which everything does',()=>{
  const doc=layered('rocket',late('rocket')),cue=doc.cues[0],plan=planCueSheet(doc,cue);
  assert.deepEqual([plan.frameCount,plan.requestedFrames,plan.fps,plan.whole,plan.durationMs],[270,324,30,false,10800]);
  const {scale,width,height}=plan.scaled;assert.ok(width<=4096&&height<=4096&&scale===.62);
  // It is that of the project drawn at this size, and one hundredth more has no place.
  const at=k=>{const c=structuredClone(cue);c.options.studioScale=k;return planCueSheet(doc,c);};
  assert.deepEqual([at(scale).width,at(scale).height,at(scale).frameCount,at(scale).whole],[width,height,324,true]);assert.equal(at(scale+.01).whole,false);
  assert.deepEqual([at(.6).width,at(.6).height],[3822,3900]);
  // Without the setting for 4096 the limits are those of the area and of 8192 pixels.
  const free={...doc};delete free.sheet;const wide=planCueSheet(free,cue).scaled;assert.ok(wide.scale>scale&&Math.max(wide.width,wide.height)<=8192&&wide.width*wide.height<=2*LIMITS.atlasPixels);
  // The recommended rocket is not long, only large. It loses nothing either way.
  const rec=layered('rocket',recommended('rocket')),r=planCueSheet(rec,rec.cues[0]);assert.deepEqual([r.frameCount,r.requestedFrames,r.whole],[197,197,false]);assert.ok(r.scaled.height<=4096);
  const ground=layered('ground',recommended('ground'));assert.equal(planCueSheet(ground,ground.cues[0]).whole,true);
  // What it was before for all others.
  const usual=createCatalogCueProject(createDefaultCue(effectOf('rocket'),'c'),0);assert.equal(catalogSheetSettings(usual).fps,30);
});

test('what the window and the question say are the numbers of the plan, with every way out',()=>{
  const doc=layered('rocket',late('rocket')),plan=planCueSheet(doc,doc.cues[0]);
  const line=sheetLine(plan,'선택 ZIP','모든 층 ZIP');assert.ok(line.bold);assert.match(line.text,/「모든 층 ZIP」은 보이는 부분만/);
  for(const part of ['324장 가운데 270장만','62% 크기','324장이 30fps','3952×4050px'])assert.ok(line.text.includes(part),part+' · '+line.text);
  const [scaled,here]=sheetChoices(plan);
  assert.equal(scaled.id,'scaled');assert.match(scaled.title,/62% 크기로 324장 모두/);assert.match(scaled.detail,/3952×4050px · 30fps/);
  assert.equal(here.id,'same');assert.match(here.title,/270장만/);assert.match(here.detail,/4840×6912px.*4096px까지만.*54장이 빠지고.*마지막 장면/);
  assert.match(sheetQuestion(plan,'로켓'),/324장\(30fps, 10\.80초\).*바뀌지 않습니다/);
  assert.deepEqual(sheetChoices(plan,{kit:true}).map(c=>c.id),['same']);assert.match(sheetChoices(plan,{about:true})[0].detail,/^최대 /);
  assert.equal(sheetLine({...plan,whole:true,frameCount:324,width:3822,height:3900,compatible:true},'선택 ZIP').text,'「선택 ZIP」은 324장 · 30fps · 3822×3900px입니다.');
  assert.ok(!JSON.stringify([line,scaled,here]).includes('0.75')&&!JSON.stringify([line,scaled,here]).includes('고르게'));
});

test('a smaller copy moves everything towards the one centre and leaves the work alone',()=>{
  const doc=layered('ground',recommended('ground')),before=structuredClone(doc);
  Object.assign(doc.cues[0],{offsetX:40,offsetY:-30,motion:[{time:0,x:10,y:-20,angle:5,scale:1,opacity:1,tint:'#ffffff',easing:'linear'}]});
  const kept=structuredClone(doc),small=scaledWork(doc,.5);
  assert.deepEqual(doc,kept);assert.deepEqual([small.cues[0].offsetX,small.cues[0].offsetY,small.cues[0].options.studioScale,small.cues[0].motion[0].x,small.cues[0].motion[0].scale],[20,-15,.5,5,1]);
  assert.deepEqual(small.cues[0].options.assembly,before.cues[0].options.assembly);assert.equal(small.cues[0].duration,before.cues[0].duration);parseGuidedDocument(serializeGuidedDocument(small));
  assert.equal(scaledCue(doc.cues[0],.2),null,'smaller than the setting goes');
  // A projectile keeps the length of its way.
  const flight={...doc};delete flight.scene;assert.equal(scaledWork(flight,.5),null);
  // Other effects have no such setting and are placed smaller.
  assert.equal(scaledCue(createDefaultCue('flash','f'),.5).placement.scale,.5);
  assert.equal(largestScale(()=>null),null);assert.equal(largestScale(s=>({width:1,height:1,fits:s<=.37})).scale,.37);assert.equal(largestScale(s=>s<.4?null:{width:1,height:1,fits:false}),null);
});

test('the layer ZIP with every frame: 324 cells at their old times, and the work inside at its own size',async()=>{
  const doc=layered('rocket',late('rocket',quick),.9),cue=doc.cues[0];let atlas;
  const plan=planCueSheet(doc,cue);assert.equal(plan.whole,false);
  const result=await buildCueReadyPackage(doc,cue.id,(p,o)=>atlas=buildAtlas(p,o),{sheetScale:plan.scaled.scale}),{metadata}=atlas;
  assert.deepEqual([result.frames,result.fps,result.requestedFrames,result.sheetScale,result.sheet.compatible],[324,30,324,plan.scaled.scale,true]);
  assert.deepEqual([atlas.width,atlas.height],[plan.scaled.width,plan.scaled.height]);
  assert.deepEqual(times(metadata.frames),Array.from({length:324},(_,n)=>n));assert.ok(metadata.frames.every(f=>Math.abs(f.duration-1000/30)<1e-6));
  assert.equal(metadata.meta.vfx.sheetScale,plan.scaled.scale);assert.deepEqual(metadata.meta.vfx.keyFrames.slice(0,2),[63,80]);assert.equal(Object.hasOwn(metadata.meta.vfx,'omittedAtMs'),false);
  // Each cell is the picture the layer has with this size set by hand.
  const own=structuredClone(cue);own.options.studioScale=Math.round(own.options.studioScale*plan.scaled.scale*1e4)/1e4;
  const project=createCatalogCueProject(own,0),compiled=compileProject(project);
  for(const n of [0,62,63,79,80,81,200,315,316,323])assert.ok(same(cell(atlas,metadata.frames[n].frame),new Uint8Array(renderProject(project,n/30,{background:null,compiled}).rgba.buffer)),'F'+n);
  const reopened=parseGuidedDocument((await readEditableArchive(result.blob,{suffixes:['.guided.json']})).text);
  assert.deepEqual(reopened.cues,doc.cues);assert.deepEqual(reopened.sheet,doc.sheet);
  assert.deepEqual((await readCompositeArchive(result.blob)).atlas.frames,metadata.frames);
});

test('the layer ZIP with fewer frames keeps the launch, the hit and the last picture, and its project gives the same again',async()=>{
  const doc=layered('rocket',late('rocket',quick)),cue=doc.cues[0],kept=structuredClone(doc);let atlas;
  const result=await buildCueReadyPackage(doc,cue.id,(p,o)=>atlas=buildAtlas(p,o)),{frames,meta:{vfx}}=atlas.metadata,shown=times(frames);
  assert.deepEqual(doc,kept);assert.deepEqual([result.frames,result.requestedFrames],[270,324]);assert.equal(vfx.requestedFrames,324);assert.equal(vfx.omittedAtMs.length,54);
  const {firm}=momentsOf(cue.options.assembly,1,324);assert.deepEqual(vfx.keyFrames.map(i=>shown[i]),firm);assert.ok(firm.includes(63)&&firm.includes(80));
  assert.ok(Math.abs(frames.reduce((n,f)=>n+f.duration,0)-10800)<1e-6);
  assert.deepEqual([...shown,...vfx.omittedAtMs.map(t=>Math.round(t*.03))].sort((a,b)=>a-b),Array.from({length:324},(_,n)=>n));
  const embedded=JSON.parse((await readEditableArchive(result.blob,{suffixes:['.vfx.json']})).text),again=buildAtlas(embedded);
  assert.deepEqual(again.metadata.frames,frames);assert.ok(same(again.rgba,atlas.rgba));
});

test('the scene sheet draws all 324 frames, also smaller, and an engine with shorter clips gets a list of its own',async()=>{
  const doc=layered('rocket',late('rocket',quick)),plan=await planned(onLayout=>buildStageAtlas(compileGuidedDocument(doc),{onLayout}));
  assert.deepEqual([plan.frameCount,plan.requestedFrames,plan.whole,plan.durationMs],[324,324,false,10800]);assert.ok(plan.scaled.width<=4096&&plan.scaled.height<=4096);
  const result=await buildStageReadyPackage(doc,{sheetScale:plan.scaled.scale}),{metadata}=result.preview;
  assert.deepEqual([result.frameCount,result.requestedFrames,result.sheet.compatible,metadata.meta.vfx.sheetScale],[324,324,true,plan.scaled.scale]);
  assert.ok(result.sheet.width<=plan.scaled.width&&result.sheet.height<=plan.scaled.height,'no larger than it was said');
  assert.deepEqual(times(metadata.frames),Array.from({length:324},(_,n)=>n));for(const n of [63,80])assert.ok(metadata.meta.vfx.keyFrames.includes(n),'F'+n);
  assert.deepEqual(parseGuidedDocument((await readEditableArchive(result.blob,{suffixes:['.guided.json']})).text).cues,doc.cues);
  assert.match(result.skipping,/324장 가운데 68장을 건너뜁니다/);
  const clip=clipOf(result.preview).metadata.frames,listed=times(clip);assert.equal(clip.length,256);
  for(const i of metadata.meta.vfx.keyFrames)assert.ok(listed.includes(i),'F'+i);
  assert.ok(Math.abs(clip.reduce((n,f)=>n+f.duration,0)-10800)<1e-6);createFerrumBundle(clipOf(result.preview));
  assert.throws(()=>createFerrumBundle(result.preview),/256/);
});

test('a frame source made of a long assembly stays within the limit of a source',async()=>{
  const project=createCatalogCueProject(layered('rocket',late('rocket',quick)).cues[0],0),size=project.width*project.height;
  const source=await bakeFrames({...project,sheetFrames:{of:324,keep:[0,1]}},async()=>{const color=new Uint32Array(size);color[0]=0xffffffff;return {frame:{color,light:new Uint32Array(size)},stats:{colorPixels:1,lightPixels:0}};});
  const made=source.document??source;assert.ok(made.frames.length<=256&&made.fps<30);
});

test('the command line never leaves out frames or shrinks a picture on its own',()=>{
  const folder=mkdtempSync(join(tmpdir(),'assembly-sheets-'));
  try{
    const file=join(folder,'long.guided.json');writeFileSync(file,serializeGuidedDocument(layered('rocket',late('rocket',quick))));
    const run=(...args)=>spawnSync(process.execPath,['tools/render.mjs','--project',file,'--cue',JSON.parse(readFileSync(file,'utf8')).cues[0].id,'--export-cue','--out',folder,...args],{encoding:'utf8',cwd:new URL('../',import.meta.url)});
    const refused=run();assert.notEqual(refused.status,0);assert.match(refused.stderr,/324장 가운데 270장만.*--sheet-scale 0\.62.*--fewer-frames/);assert.deepEqual(readdirSync(folder),['long.guided.json']);
    const small=run('--sheet-scale','.4');assert.equal(small.status,0,small.stderr);const said=JSON.parse(small.stdout);assert.deepEqual([said.frames,said.fps,said.sheetScale],[324,30,.4]);
    assert.notEqual(run('--sheet-scale','2').status,0);
  }finally{rmSync(folder,{recursive:true,force:true});}
});
