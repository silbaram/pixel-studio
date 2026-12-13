import test from 'node:test';
import assert from 'node:assert/strict';
import {compileGuidedDocument,parseGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {createSkillRuntime,prepareRecipePreview,sampleScenario,serializeSkillRecipe,parseSkillRecipe} from '../src/core/skill-recipe.js';
import {sceneExample,changeScene,changeTiming} from '../studio/easy/scene-model.js';
import {addEffect,createEasyDocument,previewEndTime,cueFocusTime,stageOf,stagesFor,placeSource} from '../studio/easy/easy-model.js';
import {composeMaterials,materialRows} from '../studio/easy/material-model.js';
import {createParticleLabDocument} from '../src/effects/particle-lab.js';
import {trackWindow,timelineLength} from '../studio/easy/stage-edit-model.js';

function compiled(doc){
  const reopened=parseGuidedDocument(serializeGuidedDocument(doc));
  assert.deepEqual(reopened,doc);
  const {recipe,scenario,handoff}=compileGuidedDocument(reopened);
  const exportCopy=parseSkillRecipe(serializeSkillRecipe(recipe));
  const preview=prepareRecipePreview(exportCopy);
  const frame=at=>preview(scenario.id,at,{...recipe.preview,pickRegions:true});
  return {recipe,scenario,handoff,frame};
}

test('legacy projectile keeps its original file shape, events and flight',()=>{
  const doc=sceneExample('projectile');
  assert.deepEqual(doc,createEasyDocument());
  assert.equal('scene' in doc,false);
  const {scenario,recipe}=compiled(doc);
  assert.equal(scenario.id,'fireball');
  assert.equal(scenario.events.filter(e=>e.event.type==='move').length,24);
  assert.equal(recipe.bodyLifetime,5);
  assert.equal(scenario.events.at(-1).event.reason,'hit');
});

test('all three stationary examples start, pulse and release at the same point and export renderable recipes',()=>{
  for(const id of ['burst','area','sustain']){
    const doc=sceneExample(id);
    const {recipe,scenario,frame,handoff}=compiled(doc);
    assert.equal(scenario.id,id);
    assert.equal(scenario.events.some(e=>e.event.type==='move'),false);
    assert.equal(scenario.events.at(-1).event.reason,'completed');
    assert.equal(scenario.events.at(-1).at,doc.scene.duration);
    assert.equal(handoff.stages[3].reason,'completed');
    assert.equal(previewEndTime(doc,scenario),scenario.duration);
    for(const cue of doc.cues){
      const t=cueFocusTime(cue,scenario);
      assert.notEqual(t,null);
      const {state,stats}=frame(t);
      assert.deepEqual(state.rejected,[]);
      const r=stats.regions.find(r=>r.id===cue.id);
      assert.ok(r&&!r.empty,id+' '+cue.id);
      assert.deepEqual([r.x,r.y],[recipe.preview.width/2,recipe.preview.height/2]);
    }
    const runtime=createSkillRuntime(recipe,{allowedOrigins:['gameplay']});
    let clock=0;
    for(const entry of scenario.events){
      runtime.advance(entry.at-clock);clock=entry.at;
      assert.ok(runtime.dispatch({...entry.event,origin:'gameplay'}).accepted);
    }
    assert.equal(runtime.snapshot().projectiles.length,0);
    assert.ok(runtime.snapshot().impacts.some(c=>c.endReason==='completed'));
  }
});

test('burst is immediate, area waits for its telegraph and expands, timings move the release',()=>{
  const burst=compiled(sceneExample('burst'));
  assert.equal(burst.scenario.events[1].at,0);
  assert.equal(burst.frame(.12).state.impacts.filter(c=>c.phase==='impact').length,2);
  const area=changeTiming(sceneExample('area'),{duration:1.4});
  const {frame,scenario}=compiled(area);
  assert.equal(scenario.events[1].at,1.4);
  const early=frame(.7);
  assert.ok(early.state.bodies.length);
  assert.equal(early.state.impacts.length,0);
  assert.equal(frame(1.41).state.bodies.length,0);
  assert.ok(frame(1.85).stats.bounds.width>early.stats.bounds.width*1.5);
  assert.ok(area.cues.filter(c=>c.phase==='travel').every(c=>c.duration===1.4));
});

test('sustain has bounded pulses without a duplicate on end, including rewind, delay, short and long holds',()=>{
  const doc=changeTiming(sceneExample('sustain'),{duration:8.4,interval:.7});
  const pulse=doc.cues.find(c=>c.phase==='impact');
  pulse.delay=.1;
  const {recipe,scenario,frame}=compiled(doc);
  const span=trackWindow(pulse,scenario);
  assert.equal(span.windows.length,12);
  assert.equal(span.start,.1);
  assert.equal(span.windows.at(-1).end,8.4);
  assert.ok(timelineLength(doc.cues,scenario)>=8.4);
  const before=frame(7.95);
  assert.ok(before.state.impacts.some(c=>c.bindingId===pulse.id));
  assert.ok(before.state.bodies.length>0);
  assert.deepEqual(before.state.rejected,[]);
  assert.ok(frame(8.4).state.impacts.every(c=>c.phase==='residual'));
  assert.equal(frame(8.4).state.bodies.length,0);
  frame(.22);
  assert.deepEqual(frame(7.95).rgba,before.rgba);
  assert.deepEqual(before.state.impacts,sampleScenario(recipe,scenario,7.95).impacts);
  const short=compiled(changeTiming(doc,{duration:.5,interval:2}));
  assert.equal(short.scenario.events.length,3);
  assert.equal(short.frame(.51).state.bodies.length,0);
});

test('conversion preserves mixed sources, placement, disabled rows and manual events across a round trip',()=>{
  const original=placeSource(sceneExample('area'),createParticleLabDocument(),'residual').document;
  original.cues[0].enabled=false;
  const manual=original.cues[1];
  Object.assign(manual,{trigger:'move',attachment:'detached',delay:.4});
  const before=structuredClone(original);
  const sustain=changeScene(original,'sustain');
  assert.deepEqual(sustain.cues[1],manual);
  assert.equal(stageOf(sustain.cues[1],sustain),'custom');
  assert.equal(sustain.cues[2].attachment,'follow');
  assert.deepEqual(sustain.cues[3].placement,original.cues[3].placement);
  assert.deepEqual(sustain.particleSources,original.particleSources);
  assert.deepEqual(original,before);
  assert.deepEqual(changeScene(sustain,'area'),before);
  const moved=changeScene(sustain,'projectile');
  assert.equal(moved.cues.at(-1).reason,'hit');
  assert.equal(moved.cues[2].attachment,'snapshot');
  assert.ok(!moved.scene);
  compiled(moved);
});

test('library, material, and catalog additions use the current scene routes',()=>{
  const doc=sceneExample('sustain');
  const withParticle=placeSource(doc,createParticleLabDocument(),'impact').document;
  const next=addEffect(withParticle,'smoke','residual').document;
  assert.equal(next.cues.at(-2).attachment,'follow');
  assert.equal(next.cues.at(-1).reason,'completed');
  for(const type of ['new','add']){
    const mode={type,id:'more',name:'빛'};
    const {document:mix}=composeMaterials(next,mode,materialRows(next,mode));
    assert.deepEqual(mix.scene,doc.scene);
    for(const c of mix.cues)assert.ok(stagesFor(mix).some(s=>s.id===stageOf(c,mix)));
    compiled(mix);
  }
});

test('invalid timings and injected scene keys fail before expanding the pulse schedule',()=>{
  const doc=sceneExample('sustain');
  for(const scene of [null,{type:'unknown',duration:1},{type:'area',duration:1,interval:1},
    {...doc.scene,duration:11},{...doc.scene,interval:0},{...doc.scene,interval:.01},
    {...doc.scene,duration:NaN},{...doc.scene,source:'x'}]){
    assert.throws(()=>compileGuidedDocument({...doc,scene}));
  }
  assert.throws(()=>changeTiming(doc,{duration:-1}));
  assert.equal(doc.scene.duration,4);
});
