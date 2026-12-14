import test from 'node:test';
import assert from 'node:assert/strict';
import {createLayerDocument} from '../studio/easy/layer-model.js';
import {addEffect,createStarterSkill,placeSource,placeSourceReference} from '../studio/easy/easy-model.js';
import {copyLayers,editLayers,pasteLayers} from '../studio/easy/layer-batch.js';
import {createParticleComposition} from '../src/effects/particle-compositions.js';
import {stageSources} from '../src/core/stage-sources.js';
import {changeScene} from '../studio/easy/scene-model.js';
import {parseGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {castSequence,createStagePlayer,prepareStage} from '../studio/combat/stage-playback.js';
import {practiceTargets,defaultFlight} from '../src/core/flight-pattern.js';
import {projectEntries,projectText,parseProject,restoreProject} from '../studio/project.js';
import {frameToRGBA} from '../src/core/runtime.js';
import {prepareLiveScene} from '../src/core/skill-recipe.js';
import {createVfxPlayer} from '../studio/export/particle-player.js';

test('batch preserves source sharing internally, disabled rows and timing, not links to originals',()=>{
  const first=placeSource(createLayerDocument(),createParticleComposition('ice-shatter'),'impact').document;
  const doc=placeSourceReference(first,first.cues[0].effect,'impact').document;
  doc.cues[1].enabled=false;
  doc.cues[1].delay=.12;
  doc.cues[1].offsetX=18;
  for(const cue of doc.cues)cue.group={id:'batch-1',name:'불꽃',seed:123};
  const ids=doc.cues.map(c=>c.id);
  const clip=copyLayers(doc,ids);
  const pasted=pasteLayers(doc,clip);
  const rows=pasted.document.cues;
  assert.equal(stageSources(pasted.document).length,2);
  assert.notEqual(rows[0].effect,rows[2].effect);
  assert.equal(rows[2].effect,rows[3].effect);
  assert.equal(rows[2].group.id,rows[3].group.id);
  assert.notEqual(rows[0].group.id,rows[2].group.id);
  assert.equal(rows[3].enabled,false);
  const aligned=editLayers(pasted.document,pasted.ids,'offsetX');
  assert.deepEqual(aligned.cues.map(c=>c.offsetX),[0,18,18,18]);
  const shifted=editLayers(aligned,pasted.ids,'shift',.2);
  assert.deepEqual(shifted.cues.map(c=>c.delay),[0,.12,.2,.32]);
  assert.throws(()=>editLayers(shifted,pasted.ids,'shift',-.21),/시간/);
  assert.deepEqual(editLayers(shifted,pasted.ids,'delete'),doc);
  let full=doc;
  while(full.cues.length<16)full=addEffect(full,'flash','impact').document;
  assert.throws(()=>pasteLayers(full,clip),/16/);
});

const origin={x:65,y:139},target={x:338,y:139},radius=13;
const targets=at=>practiceTargets(target,3,true,at);
function skill(pattern){
  const doc=createStarterSkill();
  doc.flight={...defaultFlight,...pattern};
  return parseGuidedDocument(serializeGuidedDocument(doc));
}
test('flight is opt-in, round-trips and cannot be attached to a stationary scene',()=>{
  const legacy=createStarterSkill();
  assert.ok(!Object.hasOwn(parseGuidedDocument(serializeGuidedDocument(legacy)),'flight'));
  for(const invalid of [{path:'unknown'},{interval:0},{count:5},{links:-1},{links:1.5},{unknown:'x'}])
    assert.throws(()=>skill(invalid));
  assert.equal(changeScene(skill({count:3}),'area').flight,undefined);
  const straight=castSequence(prepareStage(skill({})),1,origin,target,target,radius,{speed:260});
  const curve=castSequence(prepareStage(skill({path:'curve'})),1,origin,target,target,radius,{speed:260});
  assert.ok(Math.abs(straight.until-1)<.0001);
  assert.ok(curve.until>straight.until);
  assert.ok(curve.events.some(e=>e.event.y<origin.y-30));
  assert.equal(curve.events.at(-1).event.reason,'hit');
});

test('free aim keeps curves, detects targets between samples and chains from the actual hit',()=>{
  const stage=prepareStage(skill({links:2}));
  const options={speed:1200,targets:()=>practiceTargets(target,3,false,0)};
  for(const x of [430,460]){
    const run=castSequence(stage,1,origin,{x,y:139},target,radius,options);
    assert.deepEqual(run.events.filter(a=>a.score).map(a=>a.targetIndex),[0,2,1]);
    assert.ok(Math.abs(run.first.events.at(-1).event.x-325)<.001);
  }
  const secondary=castSequence(stage,1,origin,{x:457,y:60},target,radius,options);
  assert.equal(secondary.events.find(a=>a.score)?.targetIndex,1);
  const curve=castSequence(prepareStage(skill({path:'curve'})),1,origin,{x:260,y:139},target,radius,options);
  assert.ok(curve.events.some(a=>a.event.y<110));
  assert.equal(curve.contact,false);
});

test('independent casts follow moving targets, chain only on contact and end without residual owners',()=>{
  const stage=prepareStage(skill({path:'follow',count:4,links:2}));
  for(const outcome of ['auto','cancel','miss']){
    const run=castSequence(stage,3,origin,target,target,radius,{speed:260,targets,outcome});
    const owners=new Map();
    for(const {event,at,targetIndex} of run.events){
      assert.equal(event.sequence,(owners.get(event.entityId)??0)+1);
      owners.set(event.entityId,event.sequence);
      if(event.type==='contact'){
        const p=targets(at)[targetIndex];
        assert.ok(Math.hypot(event.x-p.x,event.y-p.y)<=radius+.001);
      }
    }
    assert.equal(owners.size,outcome==='auto'?12:4);
    assert.equal(run.events.filter(e=>e.score).length,outcome==='auto'?12:0);
  }
  // Fast, short homing casts still cancel before reaching the target.
  const near={x:origin.x+43,y:origin.y};
  let forecast;
  const cancelled=createStagePlayer(stage,{origin,target:near,radius,speed:1200,outcome:'cancel',onCast:first=>forecast=first});
  assert.ok(cancelled.cast(near,0));
  assert.equal(forecast.events.at(-1).event.x,origin.x+21.5);
  assert.equal(forecast.events.at(-1).event.reason,'cancelled');
  let hits=0;
  const player=createStagePlayer(stage,{origin,target,radius,targets:ms=>targets(ms/1000),onHit:()=>hits++});
  player.cast(target,0);
  const result=player.advance(20000);
  assert.equal(hits,12);
  assert.equal(result.projectiles.length+result.bodies.length+player.count,0);
});

function storage(){
  const map=new Map();
  return {get length(){return map.size;},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,
    setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
}
test('project replacement refuses foreign keys, stale writes and rolls back partial writes',()=>{
  const db=storage(),a='pixel-vfx-studio.easy.v1',b='pixel-vfx-studio.layers.v1';
  const d=serializeGuidedDocument(createStarterSkill()),l=serializeGuidedDocument(createLayerDocument());
  db.setItem(a,d);db.setItem('other','leave alone');
  const before=projectEntries(db);
  assert.equal(before.length,1);
  const broken=addEffect(createStarterSkill(),'flash','residual').document;
  broken.cues.shift();
  broken.cues[0].reason='broken';
  const key='pixel-vfx-studio.skill-library.v1.'+crypto.randomUUID();
  const invalid=projectText('invalid',[[key,JSON.stringify(broken)]]);
  assert.throws(()=>restoreProject(db,invalid,before),/내 스킬/);
  assert.deepEqual(projectEntries(db),before);
  for(const bad of [[[a,l]],[[b,d]],[['other',d]],[[a,d],[a,d]],[[a,'{']]])
    assert.throws(()=>parseProject(projectText('test',bad)));
  const text=projectText('test',[[b,l],[a,serializeGuidedDocument(skill({count:3}))]]);
  assert.throws(()=>restoreProject(db,text,[]),/다른 탭/);
  const write=db.setItem;
  db.setItem=(k,v)=>{if(k===a&&v!==d)throw Error('quota');write(k,v);};
  assert.throws(()=>restoreProject(db,text,before),/되돌렸습니다/);
  assert.deepEqual(projectEntries(db),before);
  db.setItem=write;
  restoreProject(db,text,before);
  assert.equal(parseGuidedDocument(db.getItem(a)).flight.count,3);
  assert.equal(db.getItem('other'),'leave alone');
});

test('switching away from a single effect removes playing and scheduled flashes',()=>{
  const player=createVfxPlayer({frames:[],meta:{vfx:{durationMs:1000}}},{});
  player.play(20,30,0);
  player.play(40,80,400);
  player.clear();
  assert.equal(player.draw(null,500),0);
});

test('worker planes preserve the composite at the same time as full RGBA rendering',()=>{
  const stage=prepareStage(skill({path:'curve'})),draw=prepareLiveScene(stage.recipe);
  const player=createStagePlayer(stage,{origin,target,radius});
  player.cast(target,0);
  const snapshot=player.advance(500);
  const full=draw(snapshot),compact=draw(snapshot,{planesOnly:true});
  assert.equal(compact.rgba,undefined);
  assert.deepEqual(frameToRGBA(compact.frame),full.rgba);
});
