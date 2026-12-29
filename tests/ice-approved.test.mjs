// The pieces of the frozen body and the splinters of the shattered block, when they were approved.
// They are two of the five drawings of tests/ice-batch-1.test.mjs. The icicle was looked at with
// them and keeps its original. What was approved is written down here by hand from the request, not
// read from the lists. The fixture holds the work files of the comparison page as they were taken
// while all five were under review, two of each with the confirmed frost of the nova, the bundles
// of the library, and what they drew.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {catalog,compileGuidedDocument,createGuidedCue,parseGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {createBundlePlayer,newMaterialLayer} from '../src/effects/material-parts/bundle.js';
import {materialCatalog} from '../src/effects/material-parts/catalog.js';
import {draftsFor,editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {four,picks,remakeIds} from './fire-drafts.mjs';
import {effects,forms,iceBundle} from '../tools/ice-batch-1/drawings.js';
import {iceDocument,iceFile} from '../tools/ice-batch-1/review.js';
import {choosing} from '../tools/impact-smoke/words.js';

const approved={
  freeze:{id:'cut-edges',label:'그늘진 단면으로 갈라지는 조각',places:['extracted-freeze-line','ice/freeze#line']},
  shatter:{id:'cube-chips',label:'모서리가 남은 얼음 부스러기',places:['extracted-ice-shatter-bits-draw','ice/ice-shatter#bits-draw','pixelfx-ice-ice-shatter']}
};
// The icicle keeps its original: the drawing is only there for a file that holds it.
const kept={id:'icicle-stubs',label:'토막 난 고드름 부스러기 · 검토 중',places:['extracted-icicle-fall-bits-draw','ice/icicle-fall#bits-draw','pixelfx-ice-icicle-fall']};
const names=[...Object.keys(approved),'icicle'],edition={freeze:'cut-edges',shatter:'cube-chips',icicle:kept.id},since=['heaped-splinters','swept-mist',...picks,...Object.keys(four),...remakeIds];
const ids=[...new Set([...catalog.effects.map(e=>e.id),...materialCatalog.flatMap(p=>[p.id,partEffectId(p)])])];
const holders=(find,version)=>ids.filter(id=>find(id).some(e=>e.id===version)).sort();
const {files,bundles}=JSON.parse(readFileSync(new URL('fixtures/ice-approved.json',import.meta.url)));
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength),versions=saved=>saved.cues.map(cue=>cue.options.edition).filter(Boolean);
function print(w,h,frames){
  const all=createHash('sha256');
  for(const f of frames)all.update(bytes(f.color)).update(bytes(f.light));
  return [w,h,all.digest('hex').slice(0,24)].join(' ');
}
function drawn(project){
  const compiled=compileProject(project);
  return print(project.width,project.height,function*(){for(let n=0;n<project.duration*project.fps;n++)yield renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame;}());
}
const pictures=doc=>compileGuidedDocument(doc).recipe.assets.map(({project})=>drawn(project)),opened=key=>parseGuidedDocument(JSON.stringify(files[key].saved));

test('the two are offered for their own layer and complete effect alone, as the hundred and second and third, and the original icicle chip draft stays hidden',()=>{
  for(const [name,{id:version,label,places}] of Object.entries(approved)){
    assert.deepEqual([holders(editionsFor,version),holders(draftsFor,version)],[places,[]],version);
    for(const id of places){
      // The complete effect has two more under review since: tests/ice-batch-2.test.mjs.
      assert.deepEqual([editionsFor(id).map(e=>[e.id,e.label]),draftsFor(id).map(e=>e.id)],[[[version,label]],id==='pixelfx-ice-ice-shatter'?['slab-edges','cube-chips-slab-edges']:[]],id);
      assert.ok(editionsFor(id)[0].hint&&!/검토|후보|추천/.test(editionsFor(id)[0].hint),id);
    }
    assert.ok(effects[name].confirmed);
  }
  // No complete effect was made for the frozen body.
  assert.ok(!upstreamBundles.some(({id})=>/ice-freeze/.test(id))&&!ids.includes('pixelfx-ice-freeze'));
  assert.deepEqual([holders(editionsFor,kept.id),holders(draftsFor,kept.id)],[[],kept.places]);
  for(const id of kept.places)assert.deepEqual([editionsFor(id).map(e=>e.id),draftsFor(id).map(e=>[e.id,e.label])],[id==='pixelfx-ice-icicle-fall'?['faceted-fall']:[],[[kept.id,kept.label]]],id);
  for(const name of ['spikes','blizzard','icicle'])assert.ok(!effects[name].confirmed&&!holders(editionsFor,effects[name].edition).length,name);
  // What was approved after them is held by tests/ice-second-approved.test.mjs, tests/picks-approved.test.mjs
  // and tests/four-approved.test.mjs.
  assert.equal(new Set(ids.flatMap(id=>editionsFor(id)).map(e=>e.id).filter(id=>!since.includes(id))).size,103);
  assert.ok(since.every(version=>holders(editionsFor,version).length));
});

test('a file taken while they were under review opens as it was saved, with the same picture and under the same name',()=>{
  assert.deepEqual(Object.keys(files).sort(),names.flatMap(name=>['smoke/original','smoke/candidate','whole/original','whole/candidate','pair/both','pair/rest'].map(key=>name+'/'+key)).sort());
  for(const [key,{file,saved,drawn:expected}] of Object.entries(files)){
    const [name,kind,form]=key.split('/'),doc=opened(key),seed=effects[name].seeds[0];
    assert.deepEqual(JSON.parse(serializeGuidedDocument(doc)),saved,key);
    assert.deepEqual([versions(saved),saved.cues.length],[form==='original'?[]:[edition[name],...form==='both'?['creeping-frost']:[]],kind==='pair'?2:kind==='whole'&&name==='freeze'?12:1],key);
    assert.deepEqual(pictures(doc),expected,key);
    // The page gives the same file under the same name. Only the title of a confirmed one no
    // longer calls it a draft, and that of the icicle still does.
    const {id,name:title}=saved,now=JSON.parse(serializeGuidedDocument(iceDocument(name,kind,seed,form)));
    assert.equal(iceFile(name,kind,seed,form),file,key);
    assert.deepEqual({...now,id,name:title},saved,key);
    assert.deepEqual([title,now.name].map(name=>/검토 중/.test(name)),[form==='candidate',form==='candidate'&&name==='icicle'],key+' '+now.name);
    if(form==='candidate'&&name!=='icicle')assert.ok(now.name.endsWith(' · '+approved[name].label),now.name);
  }
  assert.deepEqual(['freeze/whole/candidate','shatter/whole/candidate'].map(key=>files[key].file),['cut-edges-candidate-whole-seed5.guided.json','cube-chips-candidate-whole-seed6.guided.json']);
});

test('the bundle of the library draws what it drew, played by its own frames and in the time of the original',()=>{
  assert.equal(Object.keys(bundles).length,3*2*2*2);
  for(const [key,expected] of Object.entries(bundles)){
    const [name,seed,timing,form]=key.split(' '),player=createBundlePlayer({...iceBundle(name,Number(seed),form),timing});
    assert.equal(player.frames+' '+print(player.view.w,player.view.h,function*(){for(let n=0;n<player.frames;n++)yield player.render(n);}()),expected,key);
  }
});

test('one chosen in the list is the one that was looked at, and taking it back is the original, alone, in the whole and beside the frost',()=>{
  for(const {places} of Object.values(approved))for(const id of places)assert.ok(!('edition' in (id.includes('#')?newMaterialLayer(id):createGuidedCue(id).options)),id);
  for(const name of Object.keys(approved))for(const kind of ['smoke','whole']){
    const [plain,now]=forms.map(form=>opened([name,kind,form].join('/'))),own=now.cues.findIndex(cue=>cue.options.edition);
    const made=structuredClone(plain);
    setEdition(made.cues[own].options,editionsFor(made.cues[own].effect)[0].id);
    assert.deepEqual(made.cues,now.cues,name+' '+kind);
    const again=parseGuidedDocument(serializeGuidedDocument(made));
    assert.deepEqual(again,made);
    setEdition(again.cues[own].options,undefined);
    assert.deepEqual(again.cues,plain.cues,name+' '+kind);
    // Every other layer draws the same with it as without it.
    const [a,b]=forms.map(form=>files[[name,kind,form].join('/')].drawn);
    a.forEach((picture,i)=>assert.equal(picture!==b[i],i===own,name+' '+kind+' '+plain.cues[i].effect));
  }
  for(const name of names){
    const both=opened(name+'/pair/both'),[own,frost]=[edition[name],'creeping-frost'].map(version=>both.cues.findIndex(cue=>cue.options.edition===version));
    setEdition(both.cues[frost].options,undefined);
    assert.deepEqual(both.cues,opened(name+'/pair/rest').cues,name);
    assert.equal(files[name+'/pair/both'].drawn[own],files[name+'/pair/rest'].drawn[own],name);
    assert.notEqual(files[name+'/pair/both'].drawn[frost],files[name+'/pair/rest'].drawn[frost],name);
  }
});

test('the page tells how to choose the two with the names of the lists, and that the icicle keeps its original',()=>{
  assert.equal(choosing(effects.freeze,'조각 모서리'),'VFX 제작의 기존 재료에서 빙결의 ‘선과 광선’을 추가하고 속성의 그림 버전에서 ‘그늘진 단면으로 갈라지는 조각’을 고릅니다. 새로 추가하면 확정한 버전으로 시작합니다. 바뀌는 재료는 조각 모서리 하나입니다.');
  assert.equal(choosing(effects.shatter,'부스러기'),'VFX 제작의 기존 재료에서 얼음 파열의 ‘파편’을 추가하고 속성의 그림 버전에서 ‘모서리가 남은 얼음 부스러기’를 고릅니다. 완성 효과 ‘Ice shatter’에도 같은 이름이 있습니다. 새로 추가하면 확정한 버전으로 시작합니다. 바뀌는 재료는 부스러기 하나입니다.');
  for(const name of ['spikes','blizzard','icicle'])assert.throws(()=>choosing(effects[name]),name);
  assert.ok(readFileSync(new URL('../tools/ice-batch-1/compare.js',import.meta.url),'utf8').includes('확정하지 않고 원본을 그대로 쓰기로'));
});
