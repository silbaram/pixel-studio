import test from 'node:test';
import assert from 'node:assert/strict';
import {createGuidedCue,createCatalogCueProject,parseGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {applyRingPreset} from '../src/effects/ground-ring-presets.js';
import {renderProject} from '../src/core/runtime.js';
import {createLayerDocument} from '../studio/easy/layer-model.js';
import {createStarterSkill} from '../studio/easy/easy-model.js';
import {placePreset} from '../studio/easy/material-model.js';
import {projectEntries,projectText,parseProject,restoreProject} from '../studio/project.js';
import {presetPrefix,listPresets,savePreset,savePresetVersion,readPresetVersion,
  presetCue,restorePresetVersion,renamePreset,deletePreset} from '../studio/materials/preset-library.js';

function store(){
  const entries=new Map();
  return {get length(){return entries.size;},key:i=>[...entries.keys()][i],getItem:k=>entries.get(k)??null,
    setItem:(k,v)=>entries.set(k,v),removeItem:k=>entries.delete(k)};
}
const example=()=>{
  const c=applyRingPreset(createGuidedCue('part-ring'),'frost-v1');
  Object.assign(c.options,{count:3,width:7,aspect:32,style:'뒤쪽 절반',glow:.7});
  Object.assign(c,{delay:.1,offsetY:-12,duration:1.25});
  return c;
};
function draw(cue){return renderProject(createCatalogCueProject(cue,17),cue.duration*.45).frame;}

test('a preset holds only material settings and length, including the built-in profile and selected half',()=>{
  const s=store(),cue=example(),v1=savePreset(s,'  물결  ',cue,'  처음  ');
  assert.equal(v1.name,'물결');
  assert.equal(v1.entries[0].note,'처음');
  assert.throws(()=>savePreset(s,'물결'.normalize('NFD'),cue),/이름/);
  assert.throws(()=>savePreset(s,' ',cue));
  assert.throws(()=>savePreset(s,'충격파',createGuidedCue('part-wave')));
  assert.throws(()=>savePresetVersion(s,v1,cue,'설정 동일'),/같습니다/);
  const restored=presetCue(v1,1);
  assert.equal(restored.offsetY,0);
  assert.equal(restored.delay,0);
  assert.equal(restored.duration,cue.duration);
  assert.deepEqual(restored.options,cue.options);
  assert.deepEqual(draw(restored),draw(cue));
  cue.options.width=2;
  restored.options.width=3;
  assert.equal(v1.entries[0].options.width,7);
  assert.equal(listPresets(s).items[0].entries[0].options.width,7);
});

test('renaming preserves complete version history and cannot replace existing or stale presets',()=>{
  const s=store(),cue=example(),v1=savePreset(s,'첫 고리',cue,'원본');
  cue.options.width=10;
  const v2=savePresetVersion(s,v1,cue,'굵게');
  const other=savePreset(s,'다른 고리',cue);
  for(const invalid of [' ','x'.repeat(61),'다른 고리'.normalize('NFD'),'x\ny']){
    assert.throws(()=>renamePreset(s,v2,invalid));
  }
  assert.throws(()=>renamePreset(s,v1,'잘못된 이름'),/다른 탭/);
  assert.deepEqual(renamePreset(s,v2,' 첫 고리 '),v2);
  const renamed=renamePreset(s,v2,'  새 고리  '.normalize('NFD'));
  assert.equal(renamed.name,'새 고리');
  assert.equal(s.getItem(presetPrefix+v2.name),null);
  assert.equal(s.getItem(presetPrefix+other.name),other.text);
  assert.throws(()=>readPresetVersion(s,v2,1),/다른 탭/);
  assert.deepEqual(renamed.entries,v2.entries);
  const copy=store();
  restoreProject(copy,projectText('이름 변경',projectEntries(s)),[]);
  assert.equal(listPresets(copy).items.length,2);
  assert.deepEqual(readPresetVersion(copy,renamed,2),presetCue(v2,2));
  assert.equal(restorePresetVersion(copy,renamed,1).entries.length,3);
});

test('a failed rename keeps the original, including when storage changes during the copy',()=>{
  const s=store(),v1=savePreset(s,'기존',example());
  const from=presetPrefix+v1.name,to=presetPrefix+'변경';
  const {setItem,removeItem}=s;
  s.setItem=()=>{throw Error('quota');};
  assert.throws(()=>renamePreset(s,v1,'변경'),/저장 공간/);
  assert.equal(s.getItem(from),v1.text);
  s.setItem=setItem;
  s.removeItem=k=>{if(k===from)throw Error('blocked');removeItem(k);};
  assert.throws(()=>renamePreset(s,v1,'변경'),/기존 이름/);
  assert.equal(s.getItem(from),v1.text);
  assert.equal(s.getItem(to),null);
  s.setItem=(k,v)=>{setItem(k,v);setItem(from,'new snapshot');};
  assert.throws(()=>renamePreset(s,v1,'변경'),/다른 탭/);
  assert.equal(s.getItem(from),'new snapshot');
  assert.equal(s.getItem(to),null);
});

test('restore appends history, preserves later edits, and stale tabs cannot overwrite, restore, apply or delete',()=>{
  const s=store(),cue=example(),v1=savePreset(s,'물결',cue);
  cue.duration=1;
  const v2=savePresetVersion(s,v1,cue,'짧게');
  assert.throws(()=>savePresetVersion(s,v1,cue),/다른 탭/);
  assert.throws(()=>deletePreset(s,v1),/다른 탭/);
  assert.throws(()=>restorePresetVersion(s,v1,1),/다른 탭/);
  assert.throws(()=>readPresetVersion(s,v1,1),/다른 탭/);
  assert.throws(()=>restorePresetVersion(s,v2,0));
  const v3=restorePresetVersion(s,v2,1);
  assert.deepEqual(v3.entries.map(row=>row.duration),[1.25,1,1.25]);
  assert.deepEqual(v3.entries.map(row=>row.note),['','짧게','v1 복원']);
  assert.deepEqual(readPresetVersion(s,v3,1),readPresetVersion(s,v3,3));
  deletePreset(s,v3);
  assert.equal(listPresets(s).items.length,0);
  assert.throws(()=>savePresetVersion(s,v3,cue),/다른 탭/);
});

test('VFX, skills, and replacements copy private settings and survive shelf changes and deletion',()=>{
  const s=store(),v1=savePreset(s,'내 삼중 고리',example()),preset=presetCue(v1,1);
  const layer=placePreset(createLayerDocument(),{type:'add',stage:'impact'},preset).document;
  const skill=createStarterSkill(),shot=skill.cues[0];
  const add=placePreset(skill,{type:'add',stage:'impact'},preset).document;
  assert.deepEqual(add.cues[0],shot);
  assert.equal(add.cues[1].trigger,'contact');
  assert.equal(add.cues[1].duration,1.25);
  assert.deepEqual(add.cues[1].options,preset.options);
  const replace=placePreset(skill,{type:'replace',cueId:shot.id},preset).document;
  assert.equal(replace.cues[0].duration,shot.duration);
  assert.equal(replace.cues[0].trigger,shot.trigger);
  assert.equal(replace.cues[0].attachment,shot.attachment);
  assert.equal(replace.cues[0].id,shot.id);
  assert.throws(()=>placePreset(skill,{type:'apply',cueId:shot.id},preset));
  const saved=[layer,add,replace].map(serializeGuidedDocument);
  preset.duration=.48;
  preset.options.width=12;
  const v2=savePresetVersion(s,v1,preset);
  const current=layer.cues[0];
  const changed=placePreset(layer,{type:'apply',cueId:current.id},preset).document;
  assert.deepEqual(changed.cues[0],{...current,duration:.48,options:preset.options});
  deletePreset(s,v2);
  assert.deepEqual([layer,add,replace].map(serializeGuidedDocument),saved);
  for(const text of saved){
    const loaded=parseGuidedDocument(text);
    assert.deepEqual(loaded.cues.at(-1).options,v1.entries[0].options);
  }
});

test('project backups validate every revision, reject unknown code and recover after a write failure',()=>{
  const s=store(),other=store(),c=example(),v1=savePreset(s,'파문',c);
  c.options.color='#123abc';
  const v2=savePresetVersion(s,v1,c);
  const text=projectText('작업',projectEntries(s));
  assert.match(parseProject(text).summary,/내 재료 1개.*버전 2개/);
  restoreProject(other,text,[]);
  assert.deepEqual(listPresets(other).items,[v2]);
  const before=projectEntries(other);
  const corrupt=mutate=>{
    const item=JSON.parse(v2.text);
    mutate(item,item.entries[0]);
    const damaged=projectText('손상',[[presetPrefix+v2.name,JSON.stringify(item)]]);
    assert.throws(()=>restoreProject(other,damaged,before));
    assert.deepEqual(projectEntries(other),before);
  };
  corrupt(item=>item.name='다른 이름');
  corrupt(item=>item.effect='part-wave');
  corrupt(item=>item.entries=[]);
  corrupt((_,row)=>row.renderer=2);
  corrupt((_,row)=>row.options.profile='fake');
  corrupt((_,row)=>row.options.count=9);
  corrupt((_,row)=>row.options.source='code');
  corrupt((_,row)=>row.duration=-1);
  corrupt((_,row)=>row.savedAt='bad');
  const write=other.setItem;
  other.setItem=(k,v)=>{if(v!==v2.text)throw Error('quota');write(k,v);};
  const old=projectText('작업',[[presetPrefix+v1.name,v1.text]]);
  assert.throws(()=>restoreProject(other,old,before),/되돌렸/);
  assert.deepEqual(projectEntries(other),before);
  assert.throws(()=>restorePresetVersion(other,v2,1),/저장 공간/);
  assert.deepEqual(projectEntries(other),before);
});

test('a corrupt neighbour is reported, never silently replaced, and cannot hide healthy presets',()=>{
  const s=store(),c=example();
  s.setItem(presetPrefix+'손상','{');
  const entry=savePreset(s,'정상',c);
  assert.deepEqual(listPresets(s),{items:[entry],unreadable:1});
  assert.throws(()=>savePreset(s,'손상',c));
  assert.equal(s.getItem(presetPrefix+'손상'),'{');
  s.removeItem=()=>{throw Error('read only');};
  assert.throws(()=>deletePreset(s,entry),/저장 권한/);
});
