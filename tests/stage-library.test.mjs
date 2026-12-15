import test from 'node:test';
import assert from 'node:assert/strict';
import {partEffect,partEffectId,nativePlacement} from '../src/effects/material-parts/stage.js';
import {createPart,materialFrame} from '../src/effects/material-parts/index.js';
import {materialCatalog,getMaterial} from '../src/effects/material-parts/catalog.js';
import {qualityDescription} from '../src/effects/material-parts/quality.js';
import {newBundle,fps,createBundlePlayer,newMaterialLayer} from '../src/effects/material-parts/bundle.js';
import {createGuidedCue,createCatalogCueProject,compileGuidedDocument,parseGuidedDocument,
  serializeGuidedDocument,validateGuidedDocument} from '../src/core/guided-authoring.js';
import {renderProject} from '../src/core/runtime.js';
import {prepareRecipePreview} from '../src/core/skill-recipe.js';
import {createEasyDocument,cueFocusTime,replaceEffect} from '../studio/easy/easy-model.js';
import {placeMaterialBundle} from '../studio/easy/library-model.js';
import {shiftTiming} from '../studio/easy/stage-edit-model.js';
import {sendSelection,receiveSelection} from '../studio/materials/transfer.js';
import {materialGroups,tintGroup,materialColor} from '../studio/advanced/material-groups.js';
import {composeProjects} from '../src/core/composition.js';
import {createProject} from '../src/core/index.js';

const bolt='lightning/lightning-strike#bolt',wave='explosions/big-explosion#wave',tail='fire/fireball#tail';
const selection=(...ids)=>({...newBundle(),name:'원본 선택',layers:ids.map(id=>({id,delay:0,hidden:false}))});
const fresh={type:'new'},add={type:'add',stage:'impact'};
const current=()=>createEasyDocument();
function matches(item,project,time,frame,options){
  const actual=renderProject(project,time).frame;
  if(project.params.settings.quality){
    const player=createBundlePlayer({...newBundle(),timing:'original',options,layers:[newMaterialLayer(item.id)]});
    const expected=player.render(frame);
    for(const plane of ['color','light'])assert.deepEqual(actual[plane],expected[plane]);
    return;
  }
  const ref=materialFrame(item.source,{size:[actual.w,actual.h],
    origin:item.origin.map((v,i)=>v+([actual.w,actual.h][i]-item.size[i])/2)});
  const player=createPart(item.source,item.key,options);
  for(let i=0;i<frame;i++)player.update(1/fps);
  player.draw(ref);
  for(const plane of ['color','light'])
    assert.ok(Buffer.from(ref[plane].buffer).equals(Buffer.from(actual[plane].buffer)),item.id+' '+plane+' '+frame);
}
test('every stage material matches native poster and last frame color and light buffers',()=>{
  assert.equal(materialCatalog.length,1890);
  for(const item of materialCatalog){
    const cue=createGuidedCue(partEffectId(item),'part-1');
    assert.equal(!!cue.options.quality,!!qualityDescription(item.id));
    // Explicitly bypass grading for this native extraction parity check.
    delete cue.options.quality;
    const project=createCatalogCueProject(cue,42);
    assert.deepEqual(cue.placement,nativePlacement(item));
    matches(item,project,(item.poster-item.first)/fps,item.poster);
    matches(item,project,(item.last-item.first)/fps,item.last);
  }
});
test('one-shot transfer and atomic insertion preserve the saved clock, options, visibility and order',()=>{
  const doc=current(),bundle=selection(wave,bolt,tail);
  bundle.timing='original';
  bundle.options={seed:22,palette:['#ffffff','#ff00dd']};
  bundle.layers[0].hidden=true;
  bundle.layers[1].delay=300;
  const storage=new Map();
  storage.setItem=storage.set;storage.getItem=storage.get;storage.removeItem=storage.delete;
  const token=sendSelection(storage,bundle,'easy').split('=')[1];
  assert.throws(()=>receiveSelection(storage,'expired'));
  const sent=receiveSelection(storage,token);
  assert.throws(()=>receiveSelection(storage,token));
  const {document:next,cueId}=placeMaterialBundle(doc,sent,add);
  assert.deepEqual(doc,current());
  const [,first,second,third]=next.cues;
  assert.equal(first.enabled,false);
  assert.equal(cueId,second.id);
  assert.equal(second.delay,10);
  assert.equal(second.duration,getMaterial(bolt).frames/fps);
  assert.equal(second.options.timing,'original');
  assert.deepEqual(second.options.palette,bundle.options.palette);
  assert.notEqual(second.options.palette,third.options.palette);
  const text=serializeGuidedDocument(next);
  assert.ok(!text.includes('partSource'));
  assert.deepEqual(parseGuidedDocument(text),next);
  const {recipe,scenario}=compileGuidedDocument(next);
  assert.equal(recipe.bindings.length,3);
  const p=getMaterial(bolt);
  matches(p,recipe.assets.find(a=>a.id===cueId).project,p.poster/fps,p.poster,bundle.options);
  const time=cueFocusTime(second,scenario);
  assert.ok(time>=11.2);
  const result=prepareRecipePreview(recipe)(scenario.id,time,{...recipe.preview,pickRegions:true});
  assert.ok(result.stats.regions.some(r=>r.id===cueId));
  assert.equal(shiftTiming(second,partEffect(second.effect),'delay',-.3).delay,9.7);
});
test('new burst, cue replacement, per-layer speed, repeat, tint and alpha',()=>{
  const {document:next,cueId}=placeMaterialBundle(current(),selection(bolt,tail),fresh);
  const [cue,other]=next.cues;
  assert.equal(next.scene.type,'burst');
  assert.equal(next.name,'원본 선택');
  cue.duration=4;cue.delay=6;cue.offsetX=9;cue.placement.scale=2;cue.placement.rotation=45;
  cue.options.speed=2;
  const item=getMaterial(bolt),span=item.last-item.first+1;
  const t=(item.poster-item.first+span)/(fps*2);
  matches(item,createCatalogCueProject(cue,1),t,item.poster);
  cue.options.repeat=false;
  const render=at=>renderProject(createCatalogCueProject(cue,1),at).frame;
  assert.ok(!render(t).color.some(Boolean)&&!render(t).light.some(Boolean));
  cue.options.color='#ff0000';cue.options.opacity=.5;
  const result=render(t-span/(fps*2));
  assert.ok(result.color.some(v=>v>>>24===128));
  assert.ok(['color','light'].every(k=>!result[k].some(v=>v&0xffff00)));
  assert.equal(other.options.color,'#ffffff');
  const replaced=placeMaterialBundle(next,selection(wave),{type:'replace',cueId}).document;
  const after=replaced.cues[0];
  assert.deepEqual(after.placement,{...nativePlacement(getMaterial(wave)),scale:2,rotation:45});
  assert.equal(after.delay,6);assert.equal(after.offsetX,9);assert.equal(after.duration,4);
  assert.equal(replaceEffect(replaced,cueId,'flash').document.cues[0].delay,3);
});
test('limits and invalid data reject the whole edit before it can change the assembly',()=>{
  const doc=current(),bundle=selection(...materialCatalog.slice(0,16).map(p=>p.id));
  assert.throws(()=>placeMaterialBundle(doc,bundle,add),/16/);
  assert.throws(()=>placeMaterialBundle(doc,bundle,{type:'replace',cueId:doc.cues[0].id}));
  assert.throws(()=>placeMaterialBundle(doc,selection(bolt,'unknown'),fresh));
  assert.deepEqual(doc,current());
  const {document:next}=placeMaterialBundle(doc,bundle,fresh);
  assert.equal(compileGuidedDocument(next).recipe.bindings.length,16);
  for(const patch of [{speed:0},{repeat:'false'},{source:'script'},{seed:1.1},{color:'bad'},{timing:'bad'}]){
    const bad=structuredClone(next);
    Object.assign(bad.cues[0].options,patch);
    assert.throws(()=>validateGuidedDocument(bad));
  }
});
test('advanced groups share an anchor, retain independent transforms and honor composition limits',()=>{
  const original=createProject('azure-slash');
  const bundle=selection(bolt,wave,tail);
  bundle.layers[1].delay=12;
  bundle.layers[2].hidden=true;
  const {inputs,selectId,options,focusTime}=materialGroups(original,bundle,true);
  const mix=composeProjects(inputs,options);
  assert.equal(inputs.length,3);
  assert.equal(mix.layers.part2.start,.4);
  assert.equal(mix.layers.part3.enabled,false);
  assert.equal(new Set(inputs.map(g=>g.y+nativePlacement(getMaterial(g.project.provenance.material)).pivotY)).size,1);
  mix.layers.part1.scale=.8;mix.layers.part1.angle=14;mix.layers.part1.timeScale=1.4;
  const red=tintGroup(mix,selectId,'#ff0000');
  assert.equal(materialColor(mix,selectId),'#ffffff');
  assert.equal(materialColor(red,selectId),'#ff0000');
  assert.deepEqual(mix.layers,red.layers);
  assert.equal(materialColor(red,'part2'),'#ffffff');
  const pixels=renderProject(JSON.parse(JSON.stringify(red)),focusTime).rgba;
  assert.ok(pixels.some((v,i)=>i%4===0&&v));
  assert.ok(!pixels.some((v,i)=>(i%4===1||i%4===2)&&v));
  const extra=materialGroups(red,selection(bolt));
  assert.equal(extra.inputs.length,4);
  assert.equal(extra.inputs[0].angle,14);
  assert.equal(extra.selectId,'part4');
  assert.throws(()=>materialGroups(original,selection(...materialCatalog.slice(0,8).map(p=>p.id))),/8/);
  bundle.layers[0].delay=300;
  const long=materialGroups(original,bundle,true);
  assert.ok(long.reduced);
  const project=composeProjects(long.inputs,long.options);
  assert.ok(renderProject(project,long.focusTime).stats.colorPixels>0);
});
test('native frame clocks extend beyond 256 frames and wide groups stay aligned within the canvas',()=>{
  const long=selection('weather/aurora#plane-light','moves/fireball-throw#cue-fireball');
  long.options={palette:['#eeeeff','#ffaa11'],seed:72};
  const stage=placeMaterialBundle(current(),long,fresh).document;
  const [aurora,move]=stage.cues;
  assert.equal(aurora.duration,12);
  assert.ok(!('palette' in move.options));
  const project=createCatalogCueProject(aurora,1);
  assert.equal(project.fps,21);
  matches(getMaterial(long.layers[0].id),project,359/30,359,long.options);
  const wide=materialGroups(current(),selection('projectiles/rocket#cloud','transitions/iris#plane-color'),true);
  const mix=composeProjects(wide.inputs,wide.options);
  assert.equal(mix.width,512);
  assert.ok(wide.fit<1);
  for(const group of wide.inputs){
    assert.ok(Math.abs(group.x)+group.project.width*group.scale/2<=mix.width/2+1e-6);
    assert.equal(group.scale,wide.fit);
  }
});
