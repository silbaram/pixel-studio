import test from 'node:test';
import assert from 'node:assert/strict';
import {createStagePlayer,prepareStage,castEvents,stageLink,readStageLink} from '../studio/combat/stage-playback.js';
import {sceneExample,changeTiming} from '../studio/easy/scene-model.js';
import {composeMaterials,materialRows} from '../studio/easy/material-model.js';
import {prepareLiveScene,renderRecipeScene} from '../src/core/skill-recipe.js';
import {createEasyDocument} from '../studio/easy/easy-model.js';
import {buildStagePackage} from '../studio/export/stage-package.js';
import {readEditableSource} from '../studio/export/editable-source.js';
import {parseGuidedDocument} from '../src/core/guided-authoring.js';

const origin={x:65,y:139},target={x:338,y:139},radius=13;
function runner(doc){
 const stage=prepareStage(doc),hits=[];
 const player=createStagePlayer(stage,{origin,target,radius,onHit:at=>hits.push(at)});
 const draw=prepareLiveScene(stage.recipe);
 const frame=now=>draw(player.advance(now),{width:480,height:216,pickRegions:true});
 return {stage,player,hits,frame};
}
function fire(){
 const mode={type:'new',id:'flight',name:'Flying star'},doc=createEasyDocument();
 return composeMaterials(doc,mode,materialRows(doc,mode,2)).document;
}

test('stage flight follows gameplay coordinates, scores once, and retains delayed release after the owner ends',()=>{
 const doc=fire();
 const cue=doc.cues.find(c=>c.phase==='impact');
 cue.placement={scale:1.5,rotation:12,pivotX:0,pivotY:0};
 cue.offsetY=-15;
 const {stage,player,hits,frame}=runner(doc);
 const run=castEvents(stage,4,origin,target,target,radius);
 assert.ok(run.events.every(e=>e.event.entityId===4&&e.event.origin==='gameplay'));
 assert.equal(run.events.filter(e=>e.event.type==='move').length,24);
 assert.deepEqual(run.events.slice(-2).map(e=>e.event.type),['contact','end']);
 player.cast(target,1000);
 const before=frame(1600);
 assert.equal(before.stats.regions.find(r=>r.id==='part-body-1').x,195);
 assert.equal(hits.length,0);
 const after=frame(2460);
 assert.deepEqual(hits,[2200]);
 assert.equal(after.stats.bodies,0);
 const ring=after.stats.regions.find(r=>r.id===cue.id);
 assert.equal(ring.x,325);
 assert.equal(ring.y,124);
 assert.equal(ring.scaleX,1.5);
 assert.ok(after.stats.regions.some(r=>r.id==='part-smoke-1'&&!r.empty));
 assert.deepEqual(after.rgba,renderRecipeScene(player.advance(2460),stage.recipe,{width:480,height:216}).rgba);
 frame(4700);assert.equal(player.playing,false);
 player.cast(target,5300);
 assert.ok(frame(5575).stats.colorPixels);
 assert.equal(player.advance(7600).stats.rejected,0);
 assert.equal(hits.length,2);
});

test('overlapping casts, misses and skipped animation frames do not replay or invent hits',()=>{
 const {stage,player,hits}=runner(fire());
 const miss={x:386,y:20};
 const aimed=castEvents(stage,3,origin,miss,target,radius);
 assert.equal(aimed.events.at(-1).event.reason,'expired');
 assert.ok(!aimed.events.some(e=>e.event.type==='contact'));
 assert.equal(player.cast(origin,0),false);
 player.cast(target,0);player.cast(miss,20);player.cast(target,80);
 assert.equal(player.count,3);
 assert.equal(player.advance(400).bodies.length,9);
 const after=player.advance(1510);
 assert.deepEqual(hits,[1200,1280]);
 assert.ok(after.impacts.every(c=>c.entityId!==2));
 assert.equal(after.stats.rejected,0);
 player.advance(60000);assert.equal(hits.length,2);
});

test('stationary effects pulse at the click even off target, and score only once when aimed',()=>{
 for(const type of ['burst','area','sustain']){
  const doc=type==='sustain'?changeTiming(sceneExample(type),{duration:6,interval:.75}):sceneExample(type);
  const {player,hits,stage}=runner(doc);
  const at=type==='area'?.8:0;
  player.cast({x:140,y:94},0);
  player.cast(target,0);
  if(at){player.advance(at*1000-1);assert.deepEqual(hits,[]);}
  const sample=player.advance(at*1000+80);
  assert.ok(sample.impacts.some(c=>c.x===140&&c.y===94));
  assert.equal(sample.trails.length,0);
  const late=player.advance(doc.scene.duration*1000+110);
  assert.ok(late.impacts.some(c=>c.phase==='residual'));
  assert.deepEqual(hits,[at*1000]);
  assert.equal(late.stats.rejected,0);
  assert.equal(stage.scenario.events[0].event.origin,'preview');
 }
});

test('stage link and ZIP contain portable guided data and reject missing, injected or empty stages',async()=>{
 const doc=sceneExample('area'),storage=new Map();
 const session={setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)};
 const token=stageLink(session,doc).split('=')[1];
 assert.deepEqual(readStageLink(session,token),doc);
 assert.throws(()=>readStageLink(session,'other'));
 const blob=await buildStagePackage(doc);
 const file=new File([blob],'scene.zip');
 const restored=parseGuidedDocument(await readEditableSource(file,'.guided.json'));
 assert.deepEqual(prepareStage(restored).recipe,prepareStage(doc).recipe);
 assert.throws(()=>prepareStage({...doc,source:'bad'}));
 assert.throws(()=>prepareStage({...doc,cues:[]}));
});
