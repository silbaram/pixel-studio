import test from 'node:test';
import assert from 'node:assert/strict';
import {createLayerDocument} from '../studio/easy/layer-model.js';
import {createParticleComposition} from '../src/effects/particle-compositions.js';
import {createStarterSkill,placeSource,addEffect} from '../studio/easy/easy-model.js';
import {expandAssembly} from '../studio/easy/assembly-vfx.js';
import {listVfx,removeVfx,saveVfx} from '../studio/easy/vfx-library.js';
import {sceneExample} from '../studio/easy/scene-model.js';
import {listSkills,readSkill,removeSkill,saveSkill,skillPrefix} from '../studio/easy/skill-library.js';
import {prepareStage} from '../studio/combat/stage-playback.js';

function storage(){
  const items=new Map();
  return {
    get length(){return items.size;},
    key:i=>[...items.keys()][i],
    getItem:key=>items.get(key)??null,
    setItem:(key,text)=>items.set(key,text),
    removeItem:key=>items.delete(key)
  };
}

test('all four skill types save independent editable snapshots and play in combat',()=>{
  const db=storage();
  for(const type of ['projectile','burst','area','sustain']){
    const doc=sceneExample(type);
    const original=structuredClone(doc);
    const item=saveSkill(db,doc,doc.name);
    assert.deepEqual(item.document,original);
    doc.cues.length=0;
    const saved=readSkill(db,item.id);
    assert.deepEqual(saved.document,original);
    assert.equal(prepareStage(saved.document).type.id,type);
  }
  assert.equal(listSkills(db).items.length,4);
});

test('saved skills retain the grouped VFX, its embedded source and disabled rows after deletion from My VFX',()=>{
  const db=storage();
  const particle=createParticleComposition('ice-shatter');
  const layers=placeSource(createLayerDocument(),particle,'impact').document;
  const group=addEffect(layers,'flash','impact').document;
  group.cues[1].enabled=false;
  group.cues[1].delay=.12;
  const snapshot=saveVfx(db,group,'얼음');
  const skill=expandAssembly(createStarterSkill(),snapshot,{atStage:'impact'}).document;
  const stored=saveSkill(db,skill,'얼음');
  removeVfx(db,listVfx(db).items[0]);
  const doc=readSkill(db,stored.id).document;
  assert.deepEqual(doc.cues,skill.cues);
  assert.deepEqual(doc.sources,skill.sources);
  assert.equal(doc.cues[1].group.id,doc.cues[2].group.id);
  assert.equal(doc.cues[2].enabled,false);
  assert.equal(prepareStage(doc).recipe.bindings.length,2);
});

test('rename and update preserve identity, stale edits and deletes cannot overwrite newer data',()=>{
  const db=storage(),doc=sceneExample('projectile');
  const item=saveSkill(db,doc,'  불꽃  '.normalize('NFD'));
  assert.equal(item.document.name,'불꽃');
  assert.throws(()=>saveSkill(db,doc,'불꽃'),/같은 이름/);
  const copy=saveSkill(db,doc,'불꽃 복사본');
  assert.throws(()=>saveSkill(db,doc,copy.document.name,item),/같은 이름/);
  const renamed=saveSkill(db,doc,'별빛',item);
  assert.equal(item.id,renamed.id);
  assert.throws(()=>saveSkill(db,doc,'수정',item),/다른 탭/);
  assert.throws(()=>removeSkill(db,item),/다른 탭/);
  assert.deepEqual(readSkill(db,item.id),renamed);
  removeSkill(db,renamed);
  assert.throws(()=>readSkill(db,item.id),/찾을 수 없/);
  assert.deepEqual(listSkills(db).items,[copy]);
});

test('skip damaged neighbors, reject invalid work and keep originals on quota failure',()=>{
  const db=storage(),doc=sceneExample('burst');
  const item=saveSkill(db,doc,'원본');
  db.setItem(skillPrefix+crypto.randomUUID(),'{');
  db.setItem('pixel-vfx-studio.easy.v1','draft');
  db.setItem('pixel-vfx-studio.vfx-library.v1.원본','vfx');
  assert.throws(()=>saveSkill(db,doc,' '),/이름/);
  assert.throws(()=>saveSkill(db,doc,'가'.repeat(121)),/이름/);
  assert.throws(()=>saveSkill(db,createLayerDocument(),'레이어'),/내 VFX/);
  for(const cue of doc.cues)cue.enabled=false;
  assert.throws(()=>saveSkill(db,doc,'비어 있음'),/효과/);
  db.setItem=()=>{throw new Error('quota');};
  assert.throws(()=>saveSkill(db,item.document,'변경',item),/저장 공간/);
  assert.deepEqual(listSkills(db),{items:[item],unreadable:1});
  removeSkill(db,item);
  assert.equal(db.length,3);
});
