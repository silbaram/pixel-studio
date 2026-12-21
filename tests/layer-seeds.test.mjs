import test from 'node:test';
import assert from 'node:assert/strict';
import {createLayerDocument,changeLayer} from '../studio/easy/layer-model.js';
import {addEffect,placeSource} from '../studio/easy/easy-model.js';
import {seedTarget,setLayerSeed} from '../studio/easy/layer-seed-model.js';
import {createParticleLabDocument} from '../src/effects/particle-lab.js';
import {stageSource} from '../src/core/stage-sources.js';
import {compileGuidedDocument,parseGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {prepareRecipePreview} from '../src/core/skill-recipe.js';
import {buildCueReadyPackage} from '../studio/export/cue-ready.js';
import {buildAtlas} from '../src/core/export.js';
import {randomSeed,parseSeed,MAX_SEED} from '../src/core/seed.js';

function frame(doc){
  const {recipe,scenario}=compileGuidedDocument(doc);
  return Buffer.from(prepareRecipePreview(recipe)(scenario.id,.38,recipe.preview).rgba);
}
const layers=(...effects)=>effects.reduce((d,e)=>addEffect(d,e,'impact').document,createLayerDocument());

test('seed controls respect both full project and material-specific ranges',()=>{
  for(const max of [MAX_SEED,999999]){
    for(const value of [0,42,max]){
      assert.equal(parseSeed(String(value),max),value);
      for(let i=0;i<100;i++){
        const generated=randomSeed(value,max);
        assert.ok(generated!==value&&Number.isInteger(generated)&&generated>=0&&generated<=max);
      }
    }
    for(const value of ['','-1','1e2','1.0',String(max+1)])assert.equal(parseSeed(value,max),null);
  }
});

for(const [id,type,max] of [
  ['part-smoke','document',MAX_SEED],
  ['part-shards','document',MAX_SEED],
  ['part-trail','document',MAX_SEED],
  ['pixelfx-fireball','option',MAX_SEED],
  ['extracted-campfire-smoke-puff','option',999999]
]){
  test('seed changes rendered pixels, survives file reopen and restores exactly · '+id,()=>{
    const doc=layers(id),cue=doc.cues[0],start=structuredClone(doc);
    const target=seedTarget(doc,cue.id);
    assert.equal(target.type,type);
    assert.equal(target.max,max);
    const original=frame(doc);
    assert.throws(()=>setLayerSeed(doc,target,max+1),RangeError);
    assert.deepEqual(doc,start);
    setLayerSeed(doc,target,42);
    assert.equal(doc.seed,type==='option'?start.seed:42);
    const after=frame(doc);
    assert.ok(!after.equals(original));
    const loaded=parseGuidedDocument(serializeGuidedDocument(doc));
    assert.equal(seedTarget(loaded,cue.id).value,42);
    assert.ok(frame(loaded).equals(after));
    setLayerSeed(loaded,target,target.value);
    assert.ok(frame(loaded).equals(original));
  });
}

test('saved patterns, groups and shared seeds stay independent',async()=>{
  const doc=layers('part-trail','part-smoke','part-shards');
  const [trail,smoke,shards]=doc.cues;
  smoke.group={name:'cloud',id:'cloud',seed:9};
  shards.group={...smoke.group};
  smoke.options.patternSeed=0;
  for(const [cue,kind,value] of [[smoke,'pattern',71],[shards,'group',12],[trail,'document',42]]){
    const target=seedTarget(doc,cue.id);
    assert.equal(target.type,kind);
    setLayerSeed(doc,target,value);
  }
  assert.equal(doc.seed,42);
  assert.equal(smoke.options.patternSeed,71);
  assert.equal(smoke.group.seed,9);
  assert.equal(shards.group.seed,12);
  const out=compileGuidedDocument(doc);
  assert.deepEqual(out.recipe.bindings.map(b=>b.seedOverride),[undefined,9,12]);
  assert.equal(out.recipe.assets[1].project.params.material.patternSeed,71);
  assert.equal(out.scenario.events[0].event.seed,42);
  let exported;
  await buildCueReadyPackage(doc,shards.id,(project,options)=>{
    exported=project.seed;
    return buildAtlas(project,options);
  });
  assert.equal(exported,shards.group.seed);
});

test('re-seeding a placed particle isolates the selected copy',()=>{
  let doc=placeSource(createLayerDocument(),createParticleLabDocument(),'impact','first').document;
  doc=changeLayer(doc,'first','duplicate').document;
  const [a,b]=doc.cues;
  // Simulate a shared source in a previously imported document.
  b.effect=a.effect;
  const target=seedTarget(doc,a.id);
  assert.equal(target.type,'source');
  setLayerSeed(doc,target,525);
  assert.equal(stageSource(doc,a.effect).document.seed,525);
  assert.equal(stageSource(doc,b.effect).document.seed,target.value);
  assert.notEqual(a.effect,b.effect);
  compileGuidedDocument(doc);
});
