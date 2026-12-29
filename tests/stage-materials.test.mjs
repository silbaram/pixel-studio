import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {renderProject} from '../src/core/runtime.js';
import {renderRecipeScene,sampleScenario} from '../src/core/skill-recipe.js';
import {catalog,createGuidedCue,createCatalogCueProject,compileGuidedDocument,
  parseGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {baseStyles} from '../src/effects/material-options.js';
import {createEasyDocument,cueFocusTime} from '../studio/easy/easy-model.js';
import {composeMaterials,materialRows} from '../studio/easy/material-model.js';

const fresh={type:'new',name:'시험 조합',id:'mix-test'};
const mix=(doc,mode,set=0)=>composeMaterials(doc,mode,materialRows(doc,mode,set));
const digest=frame=>createHash('sha256').update(frame.rgba).digest('hex');
const draw=cue=>renderProject(createCatalogCueProject(cue,5),cue.duration*.34);

test('eight separate materials expose 24 shapes and one trial, all deterministic with separate additive light',()=>{
  assert.equal(catalog.effects.length,238);
  assert.deepEqual(catalog.materials.map(m=>m.material),['body','trail','glow','wave','shards','smoke','ring','beam']);
  const shapes=new Set();
  for(const spec of catalog.materials){
    const cue=createGuidedCue(spec.id);
    for(const style of spec.options[0].values){
      cue.options.style=style;
      const frame=draw(cue);
      assert.ok(frame.stats.bounds,style);
      // Every material keeps an opaque shape that reads without the light.
      assert.ok(frame.stats.colorPixels>0,style);
      assert.equal(frame.stats.lightPixels>0,['glow','ring','beam'].includes(spec.material));
      assert.equal(digest(frame),digest(draw(cue)));
      shapes.add(digest(frame));
      const recolored=structuredClone(cue);
      recolored.options.color='#1068dd';
      assert.notEqual(digest(draw(recolored)),digest(frame),style);
    }
    cue.options.opacity=0;
    assert.equal(draw(cue).stats.bounds,null);
  }
  assert.equal(shapes.size,25);
  assert.equal(catalog.materials.flatMap(baseStyles).length,24);
});

test('a new combination plays independent event bindings and survives a data-only round trip',()=>{
  const original=createEasyDocument(),before=structuredClone(original);
  const {document:doc,cueId}=mix(original,fresh,1);
  assert.deepEqual(original,before);
  assert.equal(cueId,'part-body-1');
  assert.deepEqual(doc.cues.map(c=>c.effect),['part-smoke','part-glow','part-trail','part-body','part-wave','part-shards']);
  assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(doc)),doc);
  const {recipe,scenario}=compileGuidedDocument(doc);
  assert.equal(recipe.bindings.length,6);
  for(const cue of doc.cues){
    const t=cueFocusTime(cue,scenario);
    const scene=renderRecipeScene(sampleScenario(recipe,scenario,t),recipe,{...recipe.preview,pickRegions:true});
    assert.ok(scene.stats.regions.some(r=>r.id===cue.id&&!r.empty),cue.effect);
  }
  doc.cues.find(c=>c.effect==='part-glow').enabled=false;
  const without=compileGuidedDocument(doc).recipe;
  assert.deepEqual(without.bindings,recipe.bindings.filter(b=>b.id!=='part-glow-1'));
  assert.deepEqual(without.assets,recipe.assets.filter(a=>a.id!=='part-glow-1'));
});

test('add, repeat, override phase and swap preserve unrelated cues, transforms, settings and timing',()=>{
  const original=createEasyDocument();
  const mode={type:'add',stage:'impact'};
  const rows=materialRows(original,mode);
  assert.deepEqual(rows.filter(r=>r.enabled).map(r=>r.id),['part-wave']);
  Object.assign(rows[0],{enabled:true,stage:'launch'});
  const {document:doc,cueId}=composeMaterials(original,mode,rows);
  assert.deepEqual(doc.cues[0],original.cues[0]);
  assert.deepEqual(doc.cues.map(c=>c.trigger),['shot','shot','contact']);
  const cue=doc.cues[1];
  Object.assign(cue,{duration:12.3,delay:.5,offsetX:-41,offsetY:8,enabled:false,
    placement:{rotation:30,scale:2,pivotX:-10,pivotY:4}});
  cue.options.radius=25;
  const prior=structuredClone(doc);
  const replace={type:'replace',cueId};
  const same=mix(doc,replace,2).document.cues[1];
  assert.equal(same.options.radius,25);
  assert.notEqual(same.options.style,cue.options.style);
  const swap=materialRows(doc,replace);
  for(const row of swap)row.enabled=row.id==='part-smoke';
  const next=composeMaterials(doc,replace,swap).document;
  assert.deepEqual(doc,prior);
  assert.deepEqual(next.cues[1],{...cue,effect:'part-smoke',options:next.cues[1].options});
  assert.deepEqual([next.cues[0],next.cues[2]],[doc.cues[0],doc.cues[2]]);
  next.cues[1].enabled=true;
  assert.equal(compileGuidedDocument(next).recipe.assets[1].project.duration,12.3);
  const more=mix(next,mode).document;
  assert.equal(more.cues.at(-1).id,'part-wave-2');
});

test('invalid settings, duplicate inputs and oversized batches fail before mutating the work',()=>{
  const mode={type:'add'};
  const doc=mix(createEasyDocument(),fresh).document;
  const before=structuredClone(doc);
  const rows=materialRows(doc,mode);
  assert.throws(()=>composeMaterials(doc,mode,[]));
  assert.throws(()=>composeMaterials(doc,mode,[rows[1],rows[1]]));
  assert.throws(()=>composeMaterials(doc,{type:'replace',cueId:doc.cues[0].id},rows));
  for(const patch of [{id:'fireball'},{style:'paint()'},{color:'#fff'}]){
    assert.throws(()=>composeMaterials(doc,mode,[{...rows[0],...patch}]));
  }
  assert.throws(()=>mix(mix(doc,mode).document,mode),/16/);
  assert.deepEqual(doc,before);
});
