import test from 'node:test';
import assert from 'node:assert/strict';
import {createLayerDocument,changeLayer,setKey} from '../studio/easy/layer-model.js';
import {neutralKey,sampleMotion,cycleFraction} from '../src/core/layer-playback.js';
import {applyStage,createEasyDocument,addEffect} from '../studio/easy/easy-model.js';
import {expandAssembly} from '../studio/easy/assembly-vfx.js';
import {sceneExample} from '../studio/easy/scene-model.js';
import {validateGuidedDocument,serializeGuidedDocument,parseGuidedDocument,compileGuidedDocument} from '../src/core/guided-authoring.js';
import {createSkillRuntime,prepareRecipePreview,parseSkillRecipe,serializeSkillRecipe} from '../src/core/skill-recipe.js';
import {createStagePlayer,prepareStage,castEvents} from '../studio/combat/stage-playback.js';
import {trackWindow} from '../studio/easy/stage-edit-model.js';
import {buildStageAtlas} from '../src/core/stage-atlas.js';

function effect(){
 const doc=addEffect(addEffect(createLayerDocument(),'flash','impact').document,'smoke','impact').document;
 doc.cues[1].delay=.12;
 const first=doc.cues[0];
 first.duration=1;
 first.cycle=.4;
 first.blend='add';
 setKey(first,{...neutralKey,x:-16});
 setKey(first,{...neutralKey,time:1,x:16,scale:1.4,tint:'#11bcff',opacity:.2,angle:40});
 return doc;
}
function view(doc){
 const {recipe,scenario}=compileGuidedDocument(doc);
 const run=prepareRecipePreview(parseSkillRecipe(serializeSkillRecipe(recipe)));
 return time=>run(scenario.id,time,{...recipe.preview,pickRegions:true});
}

test('free layers are independent, ordered, editable and isolated from skill phase selection',()=>{
 const doc=effect(),original=structuredClone(doc);
 const id=doc.cues[0].id;
 const front=changeLayer(doc,id,'front').document;
 assert.equal(front.cues[1].id,id);
 const copied=changeLayer(doc,id,'duplicate').document;
 assert.equal(copied.cues.length,3);
 copied.cues[1].motion[0].x=90;
 assert.equal(copied.cues[0].motion[0].x,-16);
 assert.deepEqual(doc,original);
 assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(doc)),doc);
 applyStage(doc.cues[0],'travel',createEasyDocument());
 assert.throws(()=>validateGuidedDocument(doc),/레이어/);
});

test('key replacement, deletion, normalized interpolation and malformed playback inputs',()=>{
 const doc=effect(),c=doc.cues[0];
 const midway=sampleMotion(c.motion,.5);
 assert.equal(midway.x,0);
 assert.equal(midway.angle,20);
 assert.equal(midway.opacity,.6);
 assert.equal(cycleFraction(.6,.2),0);
 setKey(c,{...neutralKey,time:1,x:100});
 assert.equal(c.motion.length,2);
 assert.equal(c.motion[1].x,100);
 setKey(c,{time:1},true);
 assert.equal(c.motion.length,1);
 for(const props of [{cycle:0},{cycle:Infinity},{untilEnd:true},{blend:'bad'},{motion:[]},
  {motion:[{...neutralKey,bad:1}]},{motion:[{...neutralKey,tint:'red'}]},
  {motion:[{...neutralKey,opacity:-1}]},{motion:[neutralKey,neutralKey]}]){
  const bad=effect();Object.assign(bad.cues[0],props);
  assert.throws(()=>validateGuidedDocument(bad));
 }
 const recipe=compileGuidedDocument(doc).recipe;
 recipe.bindings[0].cycle=-1;
 assert.throws(()=>createSkillRuntime(recipe));
});

test('layer cycle, additive light, interpolated position and sheet pixels match the runtime',async()=>{
 const doc=effect();doc.cues[1].enabled=false;
 const frame=view(doc);
 const a=frame(.1),b=frame(.5);
 assert.equal(a.stats.colorPixels,0);
 assert.ok(a.stats.lightPixels>0);
 assert.equal(a.stats.regions[0].x,376);
 assert.ok(Buffer.from(a.rgba).equals(Buffer.from(b.rgba)));
 const atlas=await buildStageAtlas(compileGuidedDocument(doc));
 const {rect}=atlas.metadata.meta.vfx.stage;
 const cell=atlas.metadata.frames[3].frame;
 for(let i=0;i<rect.height;i++){
  const start=((cell.y+i)*atlas.width+cell.x)*4;
  const offset=((rect.y+i)*a.width+rect.x)*4;
  assert.ok(Buffer.from(atlas.rgba.subarray(start,start+rect.width*4)).equals(Buffer.from(a.rgba.subarray(offset,offset+rect.width*4))));
 }
});

test('a local burst stays together on contact, including its relative release and independent keys',()=>{
 const burst=sceneExample('burst'),target=createEasyDocument();
 const placed=expandAssembly(target,burst,{atStage:'impact'}).document;
 assert.deepEqual(placed.cues.slice(1).map(c=>c.delay),[0,0,0,0,.35]);
 assert.ok(placed.cues.slice(1).every(c=>c.trigger==='contact'));
 const source=effect();source.seed=75;
 const added=expandAssembly(target,source,{atStage:'impact'}).document;
 const again=expandAssembly(added,source,{atStage:'launch'}).document;
 assert.notEqual(again.cues[1].group.id,again.cues[3].group.id);
 assert.equal(again.cues[1].group.seed,75);
 const next=changeLayer(again,again.cues[1].id,'shift',.25).document;
 assert.deepEqual(next.cues.slice(1).map(c=>c.delay),[.25,.37,0,.12]);
 assert.throws(()=>changeLayer(next,next.cues[1].id,'shift',-1));
 next.cues[1].motion[0].x=100;
 assert.equal(source.cues[0].motion[0].x,-16);
 assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(next)),next);
 assert.equal(target.cues.length,1);
});

const origin={x:65,y:139},radius=13;
test('a delayed flight may begin after the editor example would have ended',()=>{
 const doc=createEasyDocument();
 Object.assign(doc.cues[0],{untilEnd:true,delay:1.5,cycle:.4});
 const stage=prepareStage(doc);
 const target={x:origin.x+radius+360,y:origin.y};
 const player=createStagePlayer(stage,{origin,target,radius,speed:100});
 player.cast(target,0);
 assert.equal(player.advance(1499).bodies.length,0);
 assert.equal(player.advance(1501).bodies.length,1);
 assert.equal(player.advance(3599).bodies.length,1);
 assert.equal(player.advance(3600).bodies.length,0);
 assert.throws(()=>prepareStage({...doc,cues:[{...doc.cues[0],enabled:false}]}));
});

test('distance controls contact time and follow cycles stay alive until the owner ends',()=>{
 for(const [seconds,speed] of [[.3,200],[2,160],[1.8,200],[3.6,100]]){
  const target={x:origin.x+radius+seconds*speed,y:139};
  const doc=expandAssembly(createEasyDocument(),effect(),{atStage:'impact'}).document;
  Object.assign(doc.cues[0],{untilEnd:true,cycle:.4,duration:.4});
  const stage=prepareStage(doc),hits=[];
  assert.equal(trackWindow(doc.cues[0],stage.scenario).finish,1.2);
  const player=createStagePlayer(stage,{origin,target,radius,speed,onHit:at=>hits.push(at)});
  player.cast(target,0);
  assert.equal(player.advance(seconds*1000-1).bodies.length,1);
  const at=player.advance(seconds*1000);
  assert.equal(at.bodies.length,0);
  assert.equal(at.impacts.length,1);
  assert.equal(at.impacts[0].x,target.x-radius);
  assert.equal(at.impacts[0].age,0);
  assert.deepEqual(hits,[seconds*1000]);
  assert.equal(player.advance(seconds*1000+119).impacts.length,1);
  assert.equal(player.advance(seconds*1000+120).impacts.length,2);
 }
});
test('miss and cancel avoid contact, emit the correct release and preserve detached trails',()=>{
 for(const [outcome,reason] of [['miss','expired'],['cancel','cancelled']]){
  const target={x:338,y:139},speed=200;
  const doc=addEffect(addEffect(createEasyDocument(),'smoke','residual').document,'flash','impact').document;
  doc.cues[1].reason=reason;
  const trail=structuredClone(doc.cues[0]);
  doc.cues.push({...trail,id:'tail',trigger:'move',attachment:'detached',duration:.25});
  const stage=prepareStage(doc),run=castEvents(stage,1,origin,target,target,radius,{speed,outcome});
  assert.ok(!run.contact);
  const last=run.events.at(-1);
  assert.equal(last.event.reason,reason);
  const player=createStagePlayer(stage,{origin,target,radius,speed,outcome,onHit:()=>assert.fail('unexpected hit')});
  player.cast(target,0);
  const after=player.advance(last.at*1000+20);
  assert.ok(after.trails.length);
  assert.equal(after.bodies.length,0);
  assert.deepEqual(after.impacts.map(c=>c.reason),[reason]);
 }
});

test('a separate startup VFX can end before a piercing skill triggers the same group on two contacts',()=>{
 const create=doc=>{
  const runtime=createSkillRuntime(compileGuidedDocument(doc).recipe,{allowedOrigins:['gameplay']});
  let sequence=0;
  const send=(type,payload={})=>{
   sequence++;
   const result=runtime.dispatch({origin:'gameplay',entityId:1,generation:1,eventId:'demo-'+sequence,sequence,type,...payload});
   assert.ok(result.accepted,result.reason);
  };
  return {send,runtime};
 };
 const circle=sceneExample('sustain');
 for(const c of circle.cues)if(c.phase==='travel'){c.untilEnd=true;c.cycle=.6;}
 const prep=create(circle);
 prep.send('shot',origin);
 prep.runtime.advance(6);
 assert.ok(prep.runtime.snapshot().bodies.length>0);
 prep.send('end',{reason:'completed'});
 assert.equal(prep.runtime.snapshot().bodies.length,0);
 assert.ok(prep.runtime.snapshot().impacts.some(c=>c.phase==='residual'));

 const doc=expandAssembly(createEasyDocument(),effect(),{atStage:'impact'}).document;
 doc.cues[0].untilEnd=true;
 const {send,runtime}=create(doc);
 send('shot',origin);
 for(const x of [125,245]){
  runtime.advance(.2);
  send('move',{x,y:139});
  send('contact',{confirmed:true,x,y:139});
  assert.equal(runtime.snapshot().bodies[0].x,x);
 }
 send('end',{reason:'hit'});
 runtime.advance(.13);
 assert.equal(runtime.snapshot().bodies.length,0);
 assert.deepEqual(runtime.snapshot().impacts.map(c=>c.x),[125,125,245,245]);
});

test('saved layers can be nested as editable copies with isolated delays and seed',()=>{
 const original=effect(),destination=createLayerDocument();
 const {document,cueId}=expandAssembly(destination,original,{atStage:'impact'});
 assert.equal(document.scene.type,'layers');
 const shifted=changeLayer(document,cueId,'shift',.7).document;
 const skill=expandAssembly(createEasyDocument(),shifted,{atStage:'impact'}).document;
 assert.deepEqual(skill.cues.slice(1).map(c=>c.delay),[.7,.82]);
 assert.equal(skill.cues[1].group.seed,original.seed);
 assert.deepEqual(original.cues.map(c=>c.delay),[0,.12]);
 assert.equal(destination.cues.length,0);
});
