// The second drawings of the splinters of the ice spikes and of the snow of the blizzard, when they
// were approved. The first ones of both were not, and stay for a file that holds one. What was
// approved is written down here by hand from the request, not read from the lists. The fixture holds
// the work files of the comparison page as they were taken while both were under review, one of them
// with 40 % of the correction, the bundles of the library, and what they drew.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {four,picks,windTexts,remakeIds} from './fire-drafts.mjs';
import {catalog,compileGuidedDocument,createGuidedCue,parseGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {createBundlePlayer,newMaterialLayer} from '../src/effects/material-parts/bundle.js';
import {materialCatalog} from '../src/effects/material-parts/catalog.js';
import {draftsFor,editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {heldQuality,setQuality} from '../src/effects/material-parts/quality.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {effects as earlier} from '../tools/ice-batch-1/drawings.js';
import {effects,forms,iceBundle} from '../tools/ice-second/drawings.js';
import {iceDocument,iceFile} from '../tools/ice-second/review.js';
import {choosing} from '../tools/impact-smoke/words.js';

const approved={
  spikes:{id:'heaped-splinters',label:'모로 서서 쌓이는 가시 부스러기',first:['blade-splinters','날이 선 가시 부스러기 · 검토 중'],places:['extracted-ice-spikes-bits-draw','ice/ice-spikes#bits-draw','pixelfx-ice-ice-spikes']},
  blizzard:{id:'swept-mist',label:'바람에 감겨 흐르는 눈안개',first:['snow-clumps','휩쓸려 부서지는 눈덩이 · 검토 중'],places:['extracted-blizzard-vortex-solid','ice/blizzard-vortex#solid','pixelfx-ice-blizzard-vortex']}
};
// None of these was approved: the first drawings of the two, and that of the icicle.
const waiting=['snow-clumps','blade-splinters','icicle-stubs'],names=Object.keys(approved);
const ids=[...new Set([...catalog.effects.map(e=>e.id),...materialCatalog.flatMap(p=>[p.id,partEffectId(p)])])];
const holders=(find,version)=>ids.filter(id=>find(id).some(e=>e.id===version)).sort();
const {files,bundles}=JSON.parse(readFileSync(new URL('fixtures/ice-second-approved.json',import.meta.url)));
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

test('the two are offered for their own layer and complete effect alone, as the hundred and fourth and fifth, and the first drawings and the icicle in no list',()=>{
  for(const [name,{id:version,label,first,places}] of Object.entries(approved)){
    assert.deepEqual([holders(editionsFor,version),holders(draftsFor,version)],[places,[]],version);
    for(const id of places){
      // The bands of the blizzard have a drawing since: tests/wind-batch-1.test.mjs. It was confirmed later.
      assert.deepEqual([editionsFor(id),draftsFor(id)].map(list=>list.filter(e=>!windTexts.includes(id+' '+e.id)).map(e=>[e.id,e.label])),[[[version,label]],[first]],id);
      assert.ok(editionsFor(id)[0].hint&&!/검토|후보|추천|보완/.test(editionsFor(id)[0].hint),id);
      // Nobody gets it without asking.
      assert.ok(!('edition' in (id.includes('#')?newMaterialLayer(id):createGuidedCue(id).options)),id);
    }
    assert.deepEqual([effects[name].confirmed,effects[name].edition,earlier[name].confirmed,earlier[name].edition],[true,version,undefined,first[0]]);
    assert.equal(upstreamBundles.filter(({id})=>places.includes(id)).length,1);
  }
  for(const version of waiting){
    assert.deepEqual(holders(editionsFor,version),[],version);
    assert.equal(holders(draftsFor,version).length,3,version);
  }
  // What was approved after them is held by tests/picks-approved.test.mjs and tests/four-approved.test.mjs.
  const later=[...picks,...Object.keys(four),...remakeIds];
  assert.equal(new Set(ids.flatMap(id=>editionsFor(id)).map(e=>e.id).filter(id=>!later.includes(id))).size,105);
  assert.ok(later.every(version=>holders(editionsFor,version).length));
});

test('a file taken while they were under review opens as it was saved, with the same picture and under the same name',()=>{
  assert.deepEqual(Object.keys(files).sort(),[...names.flatMap(name=>['smoke','whole'].flatMap(kind=>forms.map(form=>[name,kind,form].join('/')))),'spikes/strength/original','spikes/strength/candidate'].sort());
  for(const [key,{file,saved,drawn:expected}] of Object.entries(files)){
    const [name,kind,form]=key.split('/'),doc=opened(key),{id:version,label,first}=approved[name];
    assert.deepEqual(JSON.parse(serializeGuidedDocument(doc)),saved,key);
    assert.deepEqual([versions(saved),saved.cues.length],[{original:[],first:[first[0]],candidate:[version]}[form],1],key);
    assert.deepEqual(pictures(doc),expected,key);
    if(kind==='strength')continue;
    // The page gives the same file under the same name. Only the title of the confirmed one no
    // longer calls it a draft, and that of the first drawing still does.
    const seed=effects[name].seeds[0],{id,name:title}=saved,now=JSON.parse(serializeGuidedDocument(iceDocument(name,kind,seed,form)));
    assert.equal(iceFile(name,kind,seed,form),file,key);
    assert.deepEqual({...now,id,name:title},saved,key);
    assert.deepEqual([title,now.name].map(name=>/검토 중/.test(name)),[form!=='original',form==='first'],key+' '+now.name);
    if(form==='candidate')assert.ok(now.name.endsWith(' · '+label),now.name);
  }
  assert.deepEqual(names.map(name=>files[name+'/whole/candidate'].file),['heaped-splinters-candidate-whole-seed3.guided.json','swept-mist-candidate-whole-seed17.guided.json']);
});

test('the bundle of the library draws what it drew, with all three drawings, played by its own frames and in the time of the original',()=>{
  assert.equal(Object.keys(bundles).length,2*2*2*3);
  for(const [key,expected] of Object.entries(bundles)){
    const [name,seed,timing,form]=key.split(' '),player=createBundlePlayer({...iceBundle(name,Number(seed),form),timing});
    assert.equal(player.frames+' '+print(player.view.w,player.view.h,function*(){for(let n=0;n<player.frames;n++)yield player.render(n);}()),expected,key);
  }
});

test('one chosen in the list is the one that was looked at, and taking it back is the original',()=>{
  for(const name of names)for(const kind of ['smoke','whole']){
    const [plain,first,now]=forms.map(form=>opened([name,kind,form].join('/'))),made=structuredClone(plain),said=name+' '+kind;
    setEdition(made.cues[0].options,editionsFor(made.cues[0].effect)[0].id);
    assert.deepEqual(made.cues,now.cues,said);
    const again=parseGuidedDocument(serializeGuidedDocument(made));
    assert.deepEqual(again,made);
    setEdition(again.cues[0].options,undefined);
    assert.deepEqual(again.cues,plain.cues,said);
    // A file with the first drawing keeps it, until the other is chosen there.
    assert.equal(first.cues[0].options.edition,approved[name].first[0],said);
    setEdition(first.cues[0].options,approved[name].id);
    assert.deepEqual(first.cues,now.cues,said);
    assert.equal(new Set(forms.map(form=>files[[name,kind,form].join('/')].drawn.join())).size,3,said);
  }
});

test('the strength of the correction is off with the confirmed splinters, kept in the file, and there again with the original',()=>{
  const layer=cue=>({id:'ice/ice-spikes#bits-draw',edition:cue.options.edition,quality:cue.options.quality}),[plain,held]=['original','candidate'].map(form=>opened('spikes/strength/'+form));
  assert.deepEqual([plain,held].map(doc=>[doc.cues[0].options.quality.strength,heldQuality(layer(doc.cues[0]))]),[[40,false],[40,true]]);
  // It changes nothing while it is off.
  assert.deepEqual(files['spikes/strength/candidate'].drawn,files['spikes/smoke/candidate'].drawn);
  setQuality(held.cues[0].options,{version:'enhanced-v2',strength:90});
  assert.deepEqual(pictures(held),files['spikes/smoke/candidate'].drawn);
  setQuality(held.cues[0].options,{version:'enhanced-v2',strength:40});
  setEdition(held.cues[0].options,undefined);
  assert.deepEqual(held.cues,plain.cues);
  assert.deepEqual(pictures(held),files['spikes/strength/original'].drawn);
  assert.notDeepEqual(files['spikes/strength/original'].drawn,files['spikes/smoke/original'].drawn);
});

test('the pages tell how to choose the two with the names of the lists, and that the first drawings are not in one',()=>{
  assert.equal(choosing(effects.spikes,'부스러기'),'VFX 제작의 기존 재료에서 얼음 가시의 ‘파편’을 추가하고 속성의 그림 버전에서 ‘모로 서서 쌓이는 가시 부스러기’를 고릅니다. 완성 효과 ‘Ice spikes’에도 같은 이름이 있습니다. 새로 추가하면 확정한 버전으로 시작합니다. 바뀌는 재료는 부스러기 하나입니다.');
  assert.equal(choosing(effects.blizzard,'도는 눈'),'VFX 제작의 기존 재료에서 눈보라 소용돌이의 ‘원과 타원’을 추가하고 속성의 그림 버전에서 ‘바람에 감겨 흐르는 눈안개’를 고릅니다. 완성 효과 ‘Blizzard vortex’에도 같은 이름이 있습니다. 새로 추가하면 확정한 버전으로 시작합니다. 바뀌는 재료는 도는 눈 하나입니다.');
  for(const name of names)assert.throws(()=>choosing(earlier[name]),name);
  const page=file=>readFileSync(new URL('../tools/'+file,import.meta.url),'utf8');
  assert.ok(page('ice-second/compare.js').includes('확정하지 않아 목록에 없고')&&page('ice-batch-1/compare.js').includes('검토용으로만 남아'));
});
