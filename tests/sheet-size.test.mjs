// A new VFX keeps its sheets within 4096 pixels a side by choosing the columns.
// The usual columns come first, frames are never dropped or shrunk for it, and
// whatever was saved without the setting comes out as it always did.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {atlasLayout,buildAtlas} from '../src/core/export.js';
import {SHEET_SIZE,columnsWithin,newSheet,sheetNote,sheetReport,sheetWarning} from '../src/core/sheet-size.js';
import {compileGuidedDocument,createCatalogCueProject,createDefaultGuidedDocument,createGuidedCue,parseGuidedDocument,serializeGuidedDocument,
  validateGuidedDocument} from '../src/core/guided-authoring.js';
import {compileProject,renderProject,validateProject} from '../src/core/runtime.js';
import {buildStageAtlas} from '../src/core/stage-atlas.js';
import {createParticleLabDocument} from '../src/effects/particle-lab.js';
import {newBundle,newMaterialLayer} from '../src/effects/material-parts/bundle.js';
import {addEffect,createEasyDocument,placeSource} from '../studio/easy/easy-model.js';
import {createLayerDocument} from '../studio/easy/layer-model.js';
import {placeMaterialBundle} from '../studio/easy/library-model.js';
import {namedVfx} from '../studio/easy/vfx-library.js';
import {buildCueReadyPackage,catalogSheetSettings} from '../studio/export/cue-ready.js';
import {readEditableArchive} from '../studio/export/editable-source.js';
import {buildEngineKit} from '../studio/export/engine-kit.js';
import {buildExportPackage} from '../studio/export/export-package.js';
import {buildStageReadyPackage} from '../studio/export/stage-package.js';

const cannon='pixelfx-projectiles-cannonball',sheet=newSheet();
const saved=JSON.parse(readFileSync(new URL('fixtures/shot-dirt-original.json',import.meta.url))).documents;
const same=(a,b)=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).equals(Buffer.from(b.buffer,b.byteOffset,b.byteLength));
const entry=async(blob,name)=>JSON.parse((await readEditableArchive(blob,{suffixes:[name]})).text);
const size=({width,height,columns})=>[columns,width,height];
const layout=(width,height,count,options={sheet})=>size(atlasLayout({width,height},count,options));
const without=doc=>{const {sheet:_,...rest}=structuredClone(doc);return rest;};
// The sheets below were measured with the drawing from before there were versions, which work saved
// without one still has. A shot added now starts with its confirmed version.
function withCannon(change=()=>{}){
  const {document}=addEffect(createLayerDocument(),cannon,'impact');
  assert.equal(document.cues[0].options.edition,'rolling-gunsmoke');
  delete document.cues[0].options.edition;
  change(document.cues[0],document);
  return document;
}
// Every cell of the sheet against the frame drawn on its own, at the place and time its entry says.
function checkCells(atlas,project){
  const {width,height,rgba,metadata:{frames,meta}}=atlas,compiled=compileProject(project);
  assert.deepEqual(meta.size,{w:width,h:height});
  assert.equal(rgba.length,width*height*4);
  const used=new Set();
  for(const [i,{frame:{x,y,w,h}}] of frames.entries()){
    assert.ok(x>=2&&y>=2&&x+w+2<=width&&y+h+2<=height&&!used.has(x+','+y),'F'+i);
    used.add(x+','+y);
    const cell=new Uint8ClampedArray(w*h*4);
    for(let row=0;row<h;row++)cell.set(rgba.subarray(((y+row)*width+x)*4,((y+row)*width+x+w)*4),row*w*4);
    assert.ok(same(cell,renderProject(project,i/project.fps,{pass:'composite',background:null,compiled}).rgba),'F'+i);
  }
}

test('the usual columns stay until a side is over 4096, then the fewest rows that hold every frame',()=>{
  assert.deepEqual(layout(320,300,114,{}),[8,2592,4560]);
  assert.deepEqual(layout(320,300,114),[12,3888,3040]);
  // Exactly 4096 is within, one frame or one pixel more is not.
  assert.deepEqual(layout(320,252,128),[8,2592,4096]);
  assert.deepEqual(layout(320,252,129),[12,3888,2816]);
  assert.deepEqual(layout(508,96,50),[8,4096,700]);
  assert.deepEqual(layout(509,96,50),[7,3591,800]);
  assert.deepEqual(layout(508,508,64),[8,4096,4096]);
  // The padding counts: without it the same frames need no other columns.
  assert.deepEqual(layout(512,96,50,{sheet,padding:0}),[8,4096,672]);
  assert.deepEqual(layout(512,96,50),[7,3612,800]);
  // One frame more than twelve columns and thirteen rows hold.
  assert.deepEqual(layout(320,300,156),[12,3888,3952]);
  assert.deepEqual(layout(320,300,157),layout(320,300,157,{}));
  // Columns chosen by hand win.
  assert.deepEqual(layout(320,300,114,{sheet,columns:6}),[6,1944,5776]);
});

test('over many sizes it only moves what is too large, and gives up only when no column count works',()=>{
  let moved=0,kept=0;
  for(let width=40;width<=512;width+=59)for(let height=40;height<=512;height+=43)for(let count=1;count<=256;count+=17){
    const usual=atlasLayout({width,height},count),fit=atlasLayout({width,height},count,{sheet});
    let possible=false;
    for(let n=1;n<=count;n++)possible||=n*usual.cellW<=SHEET_SIZE&&Math.ceil(count/n)*usual.cellH<=SHEET_SIZE;
    assert.equal(!!columnsWithin(count,usual.cellW,usual.cellH),possible);
    if(Math.max(usual.width,usual.height)<=SHEET_SIZE||!possible){assert.deepEqual(fit,usual);kept+=!possible;continue;}
    moved++;
    assert.ok(Math.max(fit.width,fit.height)<=SHEET_SIZE&&!fit.limitError);
    assert.ok(fit.columns*Math.ceil(count/fit.columns)>=count&&fit.width===fit.columns*fit.cellW&&fit.height===Math.ceil(count/fit.columns)*fit.cellH);
  }
  assert.ok(moved>50&&kept>50,moved+' '+kept);
});

test('a new VFX has the setting, a skill and a saved work do not, and a file keeps either',()=>{
  assert.deepEqual(createLayerDocument().sheet,{maxSize:4096});
  const bundle={...newBundle(),layers:[newMaterialLayer('projectiles/cannonball#cloud')]};
  assert.deepEqual(placeMaterialBundle(createLayerDocument(),bundle,{type:'new'}).document.sheet,sheet);
  for(const doc of [createEasyDocument(),placeMaterialBundle(createEasyDocument(),bundle,{type:'new'}).document,
    placeMaterialBundle(without(createLayerDocument()),bundle,{type:'add',stage:'impact'}).document])assert.equal(doc.sheet,undefined);
  const doc=withCannon();
  for(const kept of [parseGuidedDocument(serializeGuidedDocument(doc)),namedVfx(doc,'보관'),compileGuidedDocument(doc).handoff.guidedDocument])
    assert.deepEqual(kept.sheet,sheet);
  const old=without(doc);
  assert.ok(!serializeGuidedDocument(parseGuidedDocument(serializeGuidedDocument(old))).includes('"sheet"'));
  for(const wrong of [null,undefined,{},4096,[],{maxSize:2048},{maxSize:'4096'},{maxSize:4096,columns:12}]){
    assert.throws(()=>validateGuidedDocument({...doc,sheet:wrong}),JSON.stringify(wrong));
    if(wrong!==undefined)assert.throws(()=>validateProject({...createCatalogCueProject(doc.cues[0],1),sheet:wrong}));
  }
});

test('the cannon shot in a new VFX: every frame on a 3888×3040 sheet, drawing and package agree',async()=>{
  const doc=withCannon(cue=>{cue.options.seed=17;});
  assert.equal(doc.cues[0].options.margin,'full');
  assert.ok(!('edition' in doc.cues[0].options));
  let atlas;
  const result=await buildCueReadyPackage(doc,doc.cues[0].id,(project,options)=>atlas=buildAtlas(project,options));
  assert.deepEqual([atlas.width,atlas.height,result.frames,result.durationMs,result.fps,result.clippedFrames],[3888,3040,114,3800,30,0]);
  assert.deepEqual(result.sheet,{width:3888,height:3040,compatible:true});
  checkCells(atlas,createCatalogCueProject(doc.cues[0],doc.seed));
  assert.deepEqual((await entry(result.blob,'atlas.json')).frames,atlas.metadata.frames);
  // The embedded files make the same sheet again: the runtime project alone, and the document through the editor.
  const project=await entry(result.blob,'effect.vfx.json'),again=buildAtlas(project);
  assert.ok(same(again.rgba,atlas.rgba));
  assert.deepEqual(again.metadata.frames,atlas.metadata.frames);
  const reopened=parseGuidedDocument((await readEditableArchive(result.blob,{suffixes:['.guided.json']})).text);
  assert.deepEqual([reopened.sheet,reopened.cues],[sheet,doc.cues]);
  assert.deepEqual((await buildCueReadyPackage(reopened,doc.cues[0].id)).sheet,result.sheet);
});

test('saved work without the setting keeps its columns, with the room left out, on or off',async()=>{
  const old=saved['smoke/17'].saved;
  const cue=old.cues.find(c=>c.effect===cannon);
  assert.ok(!('sheet' in old)&&!('margin' in cue.options));
  for(const [margin,expected] of [[undefined,[2592,3120]],['full',[2592,4560]]]){
    const doc=structuredClone(old),row=doc.cues.find(c=>c.id===cue.id);
    if(margin)row.options.margin=margin;
    assert.deepEqual(parseGuidedDocument(JSON.stringify(doc)),doc);
    const result=await buildCueReadyPackage(doc,cue.id),project=await entry(result.blob,'effect.vfx.json');
    assert.deepEqual([result.sheet.width,result.sheet.height,result.frames],[...expected,114]);
    assert.ok(!('sheet' in project)&&!('sheet' in await entry(result.blob,'effect.guided.json')));
    if(!margin)continue;
    // It says what the switch would do, and the switch does that.
    assert.deepEqual(result.sheet.possible,{width:3888,height:3040});
    assert.match(sheetNote(result.sheet),/2592×4560px.*켜면.*3888×3040px/);
    const fit=await buildCueReadyPackage({...doc,sheet},cue.id);
    assert.deepEqual([fit.sheet.width,fit.sheet.height,fit.frames,fit.durationMs],[3888,3040,114,3800]);
  }
});

test('when no columns fit, the old sheet, rate and frames stay and the limit is told',async()=>{
  for(const effect of ['pixelfx-small-explosion','pixelfx-lightning-lightning-strike']){
    const cue=createGuidedCue(effect,'large'),project=createCatalogCueProject(cue,5);
    assert.deepEqual(catalogSheetSettings({...project,sheet}),catalogSheetSettings(project),effect);
  }
  const doc={...createLayerDocument(),cues:[{...createGuidedCue('pixelfx-lightning-lightning-strike','large'),phase:'impact',trigger:'contact',attachment:'snapshot'}]};
  const [on,off]=[await buildCueReadyPackage(doc,'large'),await buildCueReadyPackage(without(doc),'large')];
  assert.ok(!on.sheet.compatible&&on.sheet.possible===null);
  assert.deepEqual([on.sheet,on.frames,on.fps],[off.sheet,off.frames,off.fps]);
  assert.match(sheetNote(on.sheet),/들어가지 않아 그대로/);
  const help=async zip=>(await readEditableArchive(zip.blob,{suffixes:['start-here-ko.txt']})).text;
  assert.ok((await help(on)).includes('4096px을 넘습니다')&&!(await help(off)).includes('4096px'));
});

test('the whole sheet and each engine layer follow the setting without losing a frame',async()=>{
  const doc=withCannon(cue=>{cue.options.seed=17;cue.placement={scale:2,rotation:0,pivotX:0,pivotY:0};}),old=without(doc);
  const [a,b]=[await buildStageAtlas(compileGuidedDocument(old)),await buildStageAtlas(compileGuidedDocument(doc))];
  assert.ok(a.height>SHEET_SIZE&&b.width<=SHEET_SIZE&&b.height<=SHEET_SIZE);
  assert.deepEqual(sheetReport(a.metadata).possible,{width:b.width,height:b.height});
  assert.deepEqual([b.stats,b.metadata.meta.vfx.pivot,b.metadata.meta.vfx.stage.rect],[a.stats,a.metadata.meta.vfx.pivot,a.metadata.meta.vfx.stage.rect]);
  // The same cells at other places.
  for(const [i,{frame:p,duration}] of a.metadata.frames.entries()){
    const {frame:q,duration:later}=b.metadata.frames[i];
    assert.deepEqual([q.w,q.h,later],[p.w,p.h,duration]);
    for(let row=0;row<p.h;row++){
      const from=((p.y+row)*a.width+p.x)*4,to=((q.y+row)*b.width+q.x)*4;
      assert.ok(same(a.rgba.subarray(from,from+p.w*4),b.rgba.subarray(to,to+q.w*4)),'F'+i);
    }
  }
  const whole=await buildStageReadyPackage(doc);
  assert.deepEqual([whole.sheet.width,whole.sheet.height,whole.frameCount],[b.width,b.height,114]);
  for(const [input,large] of [[old,true],[doc,false]]){
    const seen=[],kit=await buildEngineKit(input,{onSheet:(report,cue)=>seen.push([cue.id,report])});
    const [layer]=(await entry(kit,'events.json')).layers;
    assert.deepEqual([seen.length,seen[0][0],seen[0][1].compatible],[1,input.cues[0].id,!large]);
    assert.equal(layer.frames.length,114);
    assert.ok(layer.frames.every(({x,y,w,h})=>x+w<=seen[0][1].width&&y+h<=seen[0][1].height));
  }
});

test('a placed particle follows the VFX it is in, and the advanced editor keeps its own columns',async()=>{
  const source=createParticleLabDocument();
  Object.assign(source,{width:320,height:400,fps:60});
  const {document,cueId}=placeSource(createLayerDocument(),source,'impact');
  const on=await buildCueReadyPackage(document,cueId),off=await buildCueReadyPackage(without(document),cueId);
  assert.equal(on.frames,off.frames);
  assert.ok(on.sheet.compatible&&!off.sheet.compatible,JSON.stringify([on.sheet,off.sheet,on.frames]));
  assert.deepEqual(off.sheet.possible,{width:on.sheet.width,height:on.sheet.height});
  const project={...createCatalogCueProject(withCannon().cues[0],1),sheet};
  let options;
  await buildExportPackage(project,{columns:6,padding:1,client:{atlasPng:async(input,given)=>{
    options=given;
    const {rgba,...atlas}=buildAtlas(input,given);
    assert.deepEqual([atlas.width,atlas.height],[6*322,19*302]);
    return {...atlas,png:new Uint8Array([1])};
  }}});
  assert.equal(options.columns,6);
});

test('every export tells the size it is going to have before the sheet is made',async()=>{
  const doc=withCannon(),cue=doc.cues[0],told=[],plain=({width,height,compatible})=>({width,height,compatible});
  const onLayout=(report,cue)=>{told.push([report,cue?.id]);};
  const whole=await buildStageReadyPackage(doc,{onLayout}),one=await buildCueReadyPackage(doc,cue.id,undefined,{onLayout});
  let engine;await buildEngineKit(doc,{onLayout,onSheet:report=>{engine=report;}});
  assert.deepEqual(told.map(([report])=>plain(report)),[whole.sheet,one.sheet,engine].map(plain));
  assert.deepEqual(told.map(([report,id])=>[report.frameCount,report.requestedFrames,id]),[[114,114,undefined],[114,114,undefined],[114,114,cue.id]]);
});

// Stops at the hook, so nothing large is allocated here either.
const expected=async(id,options)=>{
  const cue=createGuidedCue('pixelfx-moves-'+id),stop=new AbortController();Object.assign(cue.options,options);
  let report;
  await assert.rejects(buildStageReadyPackage({...createDefaultGuidedDocument(),cues:[cue],sheet},{signal:stop.signal,onLayout:r=>{report=r;stop.abort();}}),{name:'AbortError'});
  return report;
};
test('three combat moves fit no columns at their own size, whichever version they show, and keep every frame at the scale the warning gives',async()=>{
  for(const [id,edition,smaller] of [['rocket-launcher','sagging-rocket',.75],['rocket-launcher','piercing-blast',.75],['fireball-throw','splashing-fire',.7],['fireball-throw','tempered-fire',.7],['meteor-call','opened-rift',.7],['meteor-call','lone-meteor',.7],['meteor-call','driven-boulder',.7]]){
    const own=await expected(id,{edition});
    assert.ok(!own.compatible&&own.possible===null&&own.frameCount===own.requestedFrames,id);
    const text=sheetWarning(own,'전체 조립');
    assert.ok(text.includes(own.width+'×'+own.height+'px')&&text.includes(own.frameCount+'장을 모두')&&!text.includes('장만 담깁니다'),text);
    for(const options of [{edition,studioScale:.75},{studioScale:smaller}]){
      const fits=await expected(id,options);
      assert.ok(fits.compatible,id+JSON.stringify([options,fits]));
      assert.equal(fits.frameCount,own.frameCount);
      assert.equal(fits.requestedFrames,own.requestedFrames);
    }
  }
  assert.match(sheetWarning({width:6000,height:8000,frameCount:150,requestedFrames:206},'x'),/206장 가운데 150장만/);
});
