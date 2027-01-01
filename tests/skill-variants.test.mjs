import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createStarterSkill,createEasyCue,withoutRoom} from '../studio/easy/easy-model.js';
import {createStagePlayer,prepareStage} from '../studio/combat/stage-playback.js';
import {practiceTargets} from '../src/core/flight-pattern.js';
import {fireExample} from '../studio/combat/fire-example.js';
import {compileGuidedDocument,parseGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {renderRecipeScene,sampleScenario} from '../src/core/skill-recipe.js';
import {pickVariant} from '../src/core/skill-variants.js';
import {changeScene} from '../studio/easy/scene-model.js';
import {buildEngineKit,checkVariantLayout} from '../studio/export/engine-kit.js';
import {readEditableArchive} from '../studio/export/editable-source.js';

function picture(doc,time,number){
  const {recipe,scenario}=compileGuidedDocument(doc);
  if(number)scenario.events[0].event.variantNumber=number;
  const state=sampleScenario(recipe,scenario,time);
  const frame=renderRecipeScene(state,recipe,recipe.preview);
  return createHash('sha256').update(frame.rgba).digest('hex');
}

test('old skills are fixed, round trips retain settings but never preview numbers',()=>{
  const doc=createStarterSkill();
  assert.equal(picture(doc,.6,3),picture(doc,.6));
  for(const variantCount of [0,1,5,17,'8',null])
    assert.throws(()=>compileGuidedDocument({...doc,variantCount}));
  doc.variantCount=8;
  doc.cues[0].variantLocked=true;
  assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(doc)),doc);
  assert.equal(picture(doc,.6,3),picture(doc,.6));
  const copy=withoutRoom(doc);
  assert.ok(!copy.variantCount&&!copy.cues[0].variantLocked);
  delete doc.cues[0].variantLocked;
  assert.notEqual(picture(doc,.6,3),picture(doc,.6));
  doc.cues[0].options.seed=123;
  assert.ok(!compileGuidedDocument(doc).recipe.bindings[0].variantCount);
});

test('patterns, groups and static materials stay fixed in mixed documents and archives',async()=>{
  const doc={...createStarterSkill(),variantCount:4};
  const smoke=createEasyCue('part-smoke','smoke','impact',doc);
  smoke.options.patternSeed=0;
  const ring=createEasyCue('part-ring','ring','impact',doc);
  const shards=createEasyCue('part-shards','shards','impact',doc);
  shards.group={name:'Group',id:'group',seed:12};
  doc.cues.push(smoke,ring,shards);
  assert.deepEqual(prepareStage(doc).recipe.bindings.map(b=>b.variantCount),[4,undefined,undefined,undefined]);
  doc.cues[0].variantLocked=true;
  assert.equal(prepareStage(doc).variantCount,undefined);
  const scene=changeScene(doc,'burst');
  assert.ok(!scene.variantCount&&!scene.cues[0].variantLocked);
  assert.throws(()=>compileGuidedDocument({...scene,variantCount:4}));
  const kit=await buildEngineKit(doc);
  const read=async file=>JSON.parse((await readEditableArchive(kit,{suffixes:[file]})).text);
  const data=await read('events.json');
  assert.ok(!data.variantCount&&data.layers.every(l=>!l.variants));
  assert.deepEqual(await read('work.guided.json'),doc);
});

test('eight reproducible flight and explosion samples, including original',()=>{
  for(const time of [.65,1.5]){
    const doc=fireExample(),original=picture(doc,time);
    doc.variantCount=8;
    const samples=Array.from({length:8},(_,i)=>picture(doc,time,i+1));
    assert.equal(samples[0],original);
    assert.equal(new Set(samples).size,8);
    assert.equal(picture(doc,time,5),samples[4]);
  }
});

test('variant export stops above budget, deduplicates equal sheets and honors cancellation',async()=>{
  const used=3*4096*4096,sheet={width:4096,height:4096};
  checkVariantLayout(used,sheet);
  assert.throws(()=>checkVariantLayout(used+1,sheet),/256 MiB/);
  const doc={...createStarterSkill(),variantCount:4};
  // A renderer which ignores the seed must export just one real option.
  const client={renderScenario({preview:{width,height}}){
    const rgba=new Uint8Array(width*height*4),bounds={x:width/2,y:height/2,width:1,height:1};
    rgba[(bounds.y*width+bounds.x)*4+3]=255;
    return {width,height,rgba,stats:{bounds}};
  }};
  const archive=await buildEngineKit(doc,{client});
  const data=JSON.parse((await readEditableArchive(archive,{suffixes:['events.json']})).text);
  assert.ok(!data.variantCount&&!data.layers[0].variants);
  const controller=new AbortController();
  await assert.rejects(buildEngineKit(doc,{client,signal:controller.signal,onSheet:()=>controller.abort()}),
    {name:'AbortError'});
});

test('each available number except the previous is reachable exactly once',()=>{
  assert.equal(pickVariant(1,1),1);
  for(const count of [4,8,16])for(let prev=0;prev<=count;prev++){
    const choices=Array.from({length:count},(_,i)=>i+1).filter(n=>n!==prev);
    assert.deepEqual(choices.map((_,i)=>pickVariant(count,prev,()=>i/choices.length)),choices);
  }
});

const origin={x:65,y:139},target={x:338,y:139},radius=13;
test('failed and overlapping casts, automatic no-repeat, fixed fallback',()=>{
  const doc={...createStarterSkill(),variantCount:8};
  const player=createStagePlayer(prepareStage(doc),{origin,target,radius});
  assert.ok(player.cast(target,0,2));
  assert.equal(player.cast(origin,2),false);
  assert.equal(player.cast(target,3,9),false);
  assert.equal(player.variantNumber,2);
  player.cast(target,5,3);
  assert.deepEqual(player.advance(100).bodies.map(b=>b.variant),[2,3]);
  for(let n=1;n<=24;n++){
    player.advance(2000*n);
    const last=player.variantNumber;
    player.cast(target,2000*n);
    assert.notEqual(last,player.variantNumber);
  }
  doc.cues[0].variantLocked=true;
  assert.equal(prepareStage(doc).variantCount,undefined);
});

test('a burst and its chains share one choice on moving targets',()=>{
  const doc={...createStarterSkill(),variantCount:4,flight:{path:'follow',count:2,links:1,interval:.18}};
  let hits=0;
  const player=createStagePlayer(prepareStage(doc),{origin,target,radius,onHit:()=>hits++,
    targets:ms=>practiceTargets(target,2,true,ms/1000)});
  player.cast(target,0,4);
  const seen=new Set();
  for(let t=0;t<=3000;t+=25)for(const body of player.advance(t).bodies){
    assert.equal(body.variant,4);
    seen.add(body.entityId);
  }
  assert.equal(seen.size,4);
  assert.equal(hits,4);
});

test('delayed cues retain their own choice after hit, miss or cancellation',()=>{
  for(const [outcome,reason] of [['auto','hit'],['miss','expired'],['cancel','cancelled']]){
    const doc={...createStarterSkill(),variantCount:4,flight:{path:'curve',count:1,links:0,interval:.18}};
    doc.cues.push({...createEasyCue('part-smoke','tail','residual',doc),reason,delay:.2});
    let hits=0,found=false;
    const player=createStagePlayer(prepareStage(doc),{origin,target,radius,outcome,onHit:()=>hits++});
    player.cast(target,0,2);
    for(let t=0;t<=4000;t+=30){
      const state=player.advance(t);
      if(state.impacts.length){
        assert.equal(state.impacts[0].variant,2);
        found=true;
      }
    }
    assert.ok(found);
    assert.equal(hits,outcome==='auto'?1:0);
    assert.equal(player.playing,false);
  }
});
