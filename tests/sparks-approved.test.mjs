// The small current that is left round the caster of a thunderclap, when it was approved. It is
// one of the five of tests/bolt-batch-2.test.mjs, and the only one of them a list offers. For the
// plasma that is another drawing, which tests/plasma-approved.test.mjs holds. What
// was approved is written down here by hand from the request, not read from the lists. The
// fixture holds the work files of the comparison page as they were taken while it was under
// review, and what they drew.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {catalog,compileGuidedDocument,createGuidedCue,parseGuidedDocument,serializeGuidedDocument,validateGuidedDocument} from '../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {createBundlePlayer,newBundle,newMaterialLayer} from '../src/effects/material-parts/bundle.js';
import {getMaterial,materialCatalog} from '../src/effects/material-parts/catalog.js';
import {draftsFor,editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {four,picks,remakeIds} from './fire-drafts.mjs';
import {boltDrawing,effects,forms,pairs} from '../tools/bolt-batch-2/drawings.js';
import {boltDocument,boltFile} from '../tools/bolt-batch-2/review.js';
import {choosing} from '../tools/impact-smoke/words.js';

const mine='fading-sparks',label='식으며 사그라드는 잔전류',material='lightning/thunderclap#crackle',part='extracted-thunderclap-crackle';
// The four others of the bundle, and what else of the thunderclap was never approved.
const waiting=['clinging-sparks','crawling-arcs','crawling-arcs-dying-charge','relit-plasma','gripping-sparks','winding-haze','clapped-bolts'],since=['parted-plasma','cut-edges','cube-chips','heaped-splinters','swept-mist',...picks,...Object.keys(four),...remakeIds];
const ids=[...new Set([...catalog.effects.map(e=>e.id),...materialCatalog.flatMap(p=>[p.id,partEffectId(p)])])];
const holders=(find,version)=>ids.filter(id=>find(id).some(e=>e.id===version)).sort();
const {files}=JSON.parse(readFileSync(new URL('fixtures/thunder-approved.json',import.meta.url)));
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength),versions=saved=>saved.cues.map(cue=>cue.options.edition).filter(Boolean);
const inked=f=>f.color.some(v=>v>>>24>=40);
function drawn(project){
  const compiled=compileProject(project),all=createHash('sha256');
  for(let n=0;n<project.duration*project.fps;n++){
    const f=renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame;
    all.update(bytes(f.color)).update(bytes(f.light));
  }
  return [project.width,project.height,all.digest('hex').slice(0,24)].join(' ');
}

test('it is offered for the small current of the thunderclap alone, and was the hundredth that is',()=>{
  assert.deepEqual(holders(editionsFor,mine),[part,material].sort());
  assert.deepEqual(holders(draftsFor,mine),[]);
  for(const id of [part,material]){
    assert.deepEqual(editionsFor(id).map(e=>[e.id,e.label]),[[mine,label]]);
    assert.ok(editionsFor(id)[0].hint&&!/검토|후보|추천/.test(editionsFor(id)[0].hint));
  }
  // What was approved after it is written down with it.
  assert.equal(new Set(ids.flatMap(id=>editionsFor(id)).map(e=>e.id).filter(id=>!since.includes(id))).size,100);
  assert.ok(since.every(version=>holders(editionsFor,version).length));
  for(const version of waiting){
    assert.deepEqual(holders(editionsFor,version),[],version);
    assert.ok(holders(draftsFor,version).length,version);
  }
  // Its bolt has one of its own, its smoke none that is confirmed, and there is no complete effect.
  assert.deepEqual(['stroke','sim-smoke'].map(key=>editionsFor('lightning/thunderclap#'+key).map(e=>e.id)),[['clapped-bolts-lit'],[]]);
  assert.ok(!ids.includes('pixelfx-lightning-thunderclap'));
  assert.deepEqual([editionsFor('pixelfx-lightning-thunderclap'),draftsFor('pixelfx-lightning-thunderclap')],[[],[]]);
  assert.deepEqual(Object.keys(effects).filter(name=>effects[name].confirmed),['thunder','thunder-bolt']);
});

test('a file taken while it was under review opens as it was saved, with the same picture and under the same name',()=>{
  assert.equal(Object.keys(files).length,10);
  assert.deepEqual([...new Set(Object.values(files).flatMap(({saved})=>versions(saved)))].sort(),['clapped-bolts-lit',mine]);
  for(const [key,{file,saved,drawn:expected}] of Object.entries(files)){
    const [name,kind,form]=key.split('/'),doc=parseGuidedDocument(JSON.stringify(saved)),seed=effects[name].seeds[1];
    assert.deepEqual(JSON.parse(serializeGuidedDocument(doc)),saved,key);
    // The page gives the same file under the same name. Only its title no longer calls it a draft.
    const {id,name:title}=saved,now=JSON.parse(serializeGuidedDocument(boltDocument(name,kind,seed,form)));
    assert.equal(boltFile(name,kind,seed,form),file);
    assert.deepEqual({...now,id,name:title},saved,key);
    assert.ok(!/검토 중/.test(now.name)&&/검토 중/.test(title)===(form==='candidate'),key+' '+now.name);
    const {assets}=compileGuidedDocument(doc).recipe;
    assert.deepEqual(doc.cues.flatMap((cue,i)=>cue.options.edition?[drawn(assets[i].project)]:[]),expected,key);
  }
});

test('one chosen in the list is the one that was approved, and taking it back is the original',()=>{
  const cue=createGuidedCue(part),plain=structuredClone(cue.options);
  assert.ok(!('edition' in plain)&&!('edition' in newMaterialLayer(material)));
  setEdition(cue.options,editionsFor(part)[0].id);
  const {edition,...rest}=cue.options;
  assert.deepEqual([edition,rest],[mine,plain]);
  setEdition(cue.options,undefined);
  assert.deepEqual(cue.options,plain);
  // No other layer of the effect takes it, and this one takes none of theirs.
  for(const {id} of materialCatalog.filter(p=>p.source==='lightning/thunderclap'))for(const version of [mine,'clapped-bolts-lit','winding-haze']){
    const doc=boltDocument('thunder','smoke',17,'original'),own={'lightning/thunderclap#crackle':[mine],'lightning/thunderclap#stroke':['clapped-bolts-lit'],'lightning/thunderclap#sim-smoke':['winding-haze']}[id]??[];
    doc.cues[0]=createGuidedCue(partEffectId(getMaterial(id)));
    doc.cues[0].options.edition=version;
    if(own.includes(version))validateGuidedDocument(doc);
    else assert.throws(()=>validateGuidedDocument(doc),/그림 버전|edition/,id+' '+version);
  }
});

test('the current and the confirmed bolt are chosen and taken back by themselves among the fifteen layers, in the time of the original',()=>{
  for(const seed of [6,23]){
    const base=boltDocument('thunder','whole',seed,'original');
    assert.deepEqual([base.cues.length,base.cues.every(cue=>cue.options.timing==='original'),versions(base)],[15,true,[]]);
    const at=[part,'extracted-thunderclap-stroke'].map(id=>base.cues.findIndex(cue=>cue.effect===id)),chosen=[mine,'clapped-bolts-lit'],prints=[];
    for(let state=0;state<4;state++){
      const doc=structuredClone(base);
      chosen.forEach((version,i)=>{if(state>>i&1)setEdition(doc.cues[at[i]].options,version);});
      const again=parseGuidedDocument(serializeGuidedDocument(doc));
      assert.deepEqual(again,doc);
      prints.push(compileGuidedDocument(again).recipe.assets.map(({project})=>drawn(project)));
      chosen.forEach((version,i)=>{
        if(!(state>>i&1))return;
        const back=structuredClone(again);
        setEdition(back.cues[at[i]].options,undefined);
        const {assets}=compileGuidedDocument(back).recipe;
        assert.deepEqual(assets.map(({project})=>drawn(project)),prints[state^1<<i],[seed,state,version].join(' '));
      });
    }
    // Only the layer that was chosen is another picture.
    prints.forEach((row,state)=>row.forEach((print,i)=>assert.equal(print!==prints[0][i],at.some((j,k)=>j===i&&state>>k&1),[seed,state,i].join(' '))));
  }
  assert.deepEqual(Object.keys(pairs('thunder-bolt')),['none','rest','bolt','both']);
});

test('what is known to be left was approved as it is: played by itself a layer ends a frame before the original does',()=>{
  // The library plays one layer over the frames it has with the default seed. With another seed
  // the current can still be there on F30 and the bolt on F11, in the original as in the new one.
  assert.deepEqual([material,'lightning/thunderclap#stroke'].map(id=>{const {first,last}=getMaterial(id);return [first,last];}),[[10,29],[4,10]]);
  const alone=(id,edition,timing)=>{
    const layer=newMaterialLayer(id);
    setEdition(layer,edition);
    return createBundlePlayer({...newBundle(),timing,options:{seed:23},layers:[layer]});
  };
  for(const [id,edition,n] of [[material,mine,30],['lightning/thunderclap#stroke','clapped-bolts-lit',11]])for(const version of [undefined,edition]){
    const active=alone(id,version,'active'),whole=alone(id,version,'original');
    assert.equal(active.frames,getMaterial(id).last-getMaterial(id).first+1);
    assert.ok(inked(whole.render(n))&&whole.frames===57,[id,version].join(' '));
  }
  // The fifteen layers of a work file run in the time of the original, so both are there.
  for(const form of forms)assert.ok(inked(boltDrawing('thunder','smoke',23,form).read(30))&&!inked(boltDrawing('thunder','smoke',23,form).read(31)),form);
});

test('the page tells how to choose it with the names of the list, and of the four others that they are in none',()=>{
  assert.equal(choosing(effects.thunder,'잔전류'),'VFX 제작의 기존 재료에서 천둥 파동의 ‘방전’을 추가하고 속성의 그림 버전에서 ‘식으며 사그라드는 잔전류’를 고릅니다. 새로 추가하면 확정한 버전으로 시작합니다. 바뀌는 재료는 잔전류 하나입니다.');
  for(const name of ['charge','pulse','plasma','body'])assert.throws(()=>choosing(effects[name]),name);
  const code=readFileSync(new URL('../tools/bolt-batch-2/compare.js',import.meta.url),'utf8');
  for(const words of ['시드 23처럼 30번까지','줄기는 11번이','확정하지 않은 연기는 넣지 않았습니다'])assert.ok(code.includes(words),words);
});
