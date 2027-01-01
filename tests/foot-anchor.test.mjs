import test from 'node:test';
import assert from 'node:assert/strict';
import {parseGuidedDocument,serializeGuidedDocument,compileGuidedDocument} from '../src/core/guided-authoring.js';
import {createEasyDocument,createEasyCue,applyStage,withoutRoom} from '../studio/easy/easy-model.js';
import {changeScene} from '../studio/easy/scene-model.js';
import {castSequence,prepareStage} from '../studio/combat/stage-playback.js';
import {practiceTarget,practiceTargets,defaultFlight} from '../src/core/flight-pattern.js';
import {createSkillRuntime} from '../src/core/skill-recipe.js';
import {buildEngineKit} from '../studio/export/engine-kit.js';
import {readEditableArchive} from '../studio/export/editable-source.js';
import {neutralKey} from '../src/core/layer-playback.js';

const origin={x:65,y:139},target=practiceTarget(338,139),radius=13;
const run=(doc,point=target,options={})=>castSequence(prepareStage(doc),1,origin,point,point,radius,options);

function skill(){
  const doc=createEasyDocument();
  doc.cues=[
    {...createEasyCue('smoke','ground','impact',doc),offsetY:18,delay:.1,anchorToFeet:true},
    createEasyCue('flash','air','impact',doc)
  ];
  return doc;
}

test('foot anchoring is optional, per contact layer, and survives a round trip',()=>{
  const doc=skill(),copy=parseGuidedDocument(serializeGuidedDocument(doc));
  assert.deepEqual(copy,doc);
  const [ground,air]=compileGuidedDocument(copy).recipe.bindings;
  assert.equal(ground.anchorToFeet,true);
  assert.equal(ground.offsetY,18);
  assert.ok(!('anchorToFeet' in air));
  const older=withoutRoom(doc);
  assert.ok(!('anchorToFeet' in older.cues[0]));
  assert.equal(older.cues[0].offsetY,18);
  assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(older)),older);
  assert.ok(!('anchorToFeet' in changeScene(doc,'area').cues[0]));
  applyStage(copy.cues[0],'travel',copy);
  assert.ok(!('anchorToFeet' in copy.cues[0]));
  assert.equal(doc.cues[0].anchorToFeet,true);
});

test('invalid anchors do not turn other events or stationary layers into hits',()=>{
  for(const patch of [{anchorToFeet:'true'},{trigger:'shot'},{attachment:'follow'}]){
    const doc=skill();
    Object.assign(doc.cues[0],patch);
    assert.throws(()=>serializeGuidedDocument(doc),/발밑 고정/);
  }
  assert.throws(()=>serializeGuidedDocument({...skill(),scene:{type:'layers',duration:0}}),/발밑 고정/);
});

test('only a real projectile contact carries the struck target’s ground height',()=>{
  for(const path of [undefined,'straight','curve','follow']){
    const doc=skill();
    if(path)doc.flight={...defaultFlight,path};
    for(const groundY of [0,157,191,undefined]){
      const cast=run(doc,{...target,groundY});
      const contact=cast.events.find(a=>a.score).event;
      assert.equal(contact.groundY,groundY);
      assert.ok(cast.events.every(a=>a.score||!('groundY' in a.event)));
    }
    for(const outcome of ['cancel','miss']){
      assert.ok(!run(doc,target,{outcome}).events.some(a=>a.event.type==='contact'));
    }
  }
});

test('moving chained targets use their own base at each contact time',()=>{
  const doc=skill();
  doc.flight={...defaultFlight,path:'follow',links:2};
  const targets=at=>practiceTargets(target,3,true,at);
  const hits=run(doc,target,{targets}).events.filter(a=>a.score);
  assert.equal(new Set(hits.map(a=>a.targetIndex)).size,3);
  for(const hit of hits)assert.equal(hit.event.groundY,targets(hit.at)[hit.targetIndex].y+18);
});

function replay(doc,cast){
  const runtime=createSkillRuntime(prepareStage(doc).recipe,{allowedOrigins:['gameplay']});
  let now=0;
  for(const {event,at} of cast.events){
    runtime.advance(at-now);
    assert.ok(runtime.dispatch(event).accepted);
    now=at;
  }
  const before=runtime.snapshot();
  assert.equal(before.pending.length,1);
  assert.equal(before.impacts[0].bindingId,'air');
  runtime.advance(.1);
  return runtime.snapshot().impacts;
}

test('delayed contact anchors only the selected layer, without a second vertical correction',()=>{
  for(const path of ['straight','curve']){
    for(const groundY of [0,157,203,undefined]){
      const doc=skill();
      doc.flight={...defaultFlight,path};
      doc.cues[0].offsetX=3;
      const cast=run(doc,{...target,groundY});
      const hit=cast.events.find(a=>a.score).event;
      if(path==='curve')assert.ok(hit.angle>30);
      const [ground,air]=replay(doc,cast);
      assert.deepEqual([ground.x,ground.y,ground.angle],[hit.x+3,groundY??hit.y+18,groundY===undefined?hit.angle:0]);
      assert.deepEqual([air.x,air.y,air.angle],[hit.x,hit.y,hit.angle]);
      delete doc.cues[0].anchorToFeet;
      const [old,other]=replay(doc,cast);
      assert.deepEqual([old.x,old.y,old.angle],[hit.x+3,hit.y+18,hit.angle]);
      assert.deepEqual(air,other);
    }
  }
});

test('engine kit retains fallback offsets, animated motion and per-contact ground data',async()=>{
  const doc=skill();
  doc.flight={...defaultFlight,path:'curve'};
  doc.cues[0].motion=[{...neutralKey,y:-3}];
  const kit=await buildEngineKit(doc);
  const read=async name=>(await readEditableArchive(kit,{suffixes:[name]})).text;
  assert.deepEqual(JSON.parse(await read('work.guided.json')),doc);
  const {layers,runs}=JSON.parse(await read('events.json'));
  assert.equal(layers[0].anchorToFeet,true);
  assert.equal(layers[0].offsetY,18);
  assert.ok(layers[0].frames.every(frame=>frame.dy===15));
  assert.ok(!('anchorToFeet' in layers[1]));
  for(const run of runs.slice(0,2)){
    const hit=run.find(e=>e.type==='contact');
    assert.equal(hit.groundY,157);
    assert.ok(hit.y<139&&hit.angle>0);
  }
  assert.ok(!runs[2].some(e=>e.type==='contact'||'groundY' in e));
});
