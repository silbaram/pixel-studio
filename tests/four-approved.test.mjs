// The four that were approved after the eleven: what winds into the hand wherever it belongs, and
// three for the complete effect alone, one of them with two new layers. What was approved is written
// down here by hand from the request, not read from the lists or the pages. The foam was not approved
// by itself, and the layers of the pulse and of the veil were not. The fixture holds the work files of
// the comparison pages as they were taken while all of it was under review, a layer that starts at
// once among them, the bundles of the library, what they drew, and every packaged text of that time.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {alone,four,remakeIds} from './fire-drafts.mjs';
import {catalog,compileGuidedDocument,createGuidedCue,parseGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {createBundlePlayer,newMaterialLayer} from '../src/effects/material-parts/bundle.js';
import {materialCatalog} from '../src/effects/material-parts/catalog.js';
import {draftsFor,editionSource,editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {choosing,offered,standing} from '../tools/impact-smoke/words.js';
import * as energyDrawings from '../tools/energy-batch-1/drawings.js';
import {energyDocument,energyFile} from '../tools/energy-batch-1/review.js';
import * as magicDrawings from '../tools/magic-batch-1/drawings.js';
import {magicDocument,magicFile} from '../tools/magic-batch-1/review.js';
import * as waterDrawings from '../tools/water-batch-1/drawings.js';
import {waterDocument,waterFile} from '../tools/water-batch-1/review.js';

// Its page, its name in the list, and the places that offer it: no other.
const approved={
  'gathered-strands':['magic-batch-1/strands','감겨 모이는 마력 줄기',['arcane/spell-charge#ring-at','extracted-spell-charge-ring-at','pixelfx-arcane-spell-charge']],
  'hollow-wave-torn-foam':['water-batch-1/both','속이 파여 말리는 파도와 뜯겨 넘어가는 거품',['pixelfx-water-wave-crash']],
  'risen-veil':['energy-batch-1/veil','걷혀 오르는 빛 막',['pixelfx-scifi-teleporter-pad']],
  'torn-pulse':['magic-batch-1/pulse','찢기며 번지는 파동',['pixelfx-arcane-mana-burst']]
};
// What was not approved with them. It opens, it is in no list, and it says that it is under review.
const under={
  'torn-foam':['extracted-wave-crash-billow','pixelfx-water-wave-crash','water/wave-crash#billow'],
  'torn-pulse':['arcane/mana-burst#ring','extracted-mana-burst-ring'],
  'risen-veil':['extracted-teleporter-pad-pixels','scifi/teleporter-pad#pixels']
};
const ids=[...new Set([...catalog.effects.map(e=>e.id),...materialCatalog.flatMap(p=>[p.id,partEffectId(p)])])];
const holders=(find,version)=>ids.filter(id=>find(id).some(e=>e.id===version)).sort();
const {files,bundles,texts}=JSON.parse(readFileSync(new URL('fixtures/four-approved.json',import.meta.url)));
const pages={
  'water-batch-1':{drawings:waterDrawings,bundle:waterDrawings.waterBundle,work:waterDocument,file:waterFile},
  'magic-batch-1':{drawings:magicDrawings,bundle:magicDrawings.magicBundle,work:magicDocument,file:magicFile},
  'energy-batch-1':{drawings:energyDrawings,bundle:energyDrawings.energyBundle,work:energyDocument,file:energyFile}
};
const at=key=>{const [page,name]=key.split('/');return {...pages[page],name,effect:pages[page].drawings.effects[name]};};
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength),saved=doc=>JSON.parse(serializeGuidedDocument(doc)),cells=f=>f.color.reduce((n,v)=>n+(v>>>24>0),0);
function print(w,h,frames){
  const all=createHash('sha256');
  for(const f of frames)all.update(bytes(f.color)).update(bytes(f.light));
  return [w,h,all.digest('hex').slice(0,24)].join(' ');
}
const shown=project=>{const compiled=compileProject(project);return Array.from({length:Math.round(project.duration*project.fps)},(_,n)=>renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame);};
const projects=doc=>compileGuidedDocument(doc).recipe.assets.map(a=>a.project),pictures=doc=>projects(doc).map(p=>print(p.width,p.height,shown(p)));
const opened=key=>parseGuidedDocument(JSON.stringify(files[key].saved));

test('the four are offered where they were approved and nowhere else, as the hundred and seventeenth to the hundred and twentieth',()=>{
  assert.deepEqual(Object.keys(four).sort(),Object.keys(approved));
  for(const [version,[page,label,places]] of Object.entries(approved)){
    assert.deepEqual(holders(editionsFor,version),places,version);
    assert.deepEqual(holders(draftsFor,version),under[version]??[],version);
    for(const id of places){
      const found=editionsFor(id).filter(e=>e.id===version);
      assert.deepEqual(found.map(e=>e.label),[label],id);
      assert.ok(found[0].hint&&!/검토|선택판|추천|확정|후보|보완/.test(found[0].hint),id);
      assert.ok(!('edition' in (id.includes('#')?newMaterialLayer(id):createGuidedCue(id).options)),id);
    }
    const {effect}=at(page),whole=places.length===1;
    assert.deepEqual([effect.confirmed,effect.whole?.candidate??effect.edition],[whole?'whole':true,version],version);
    assert.deepEqual([offered(effect,'smoke'),offered(effect,'whole')],[!whole,true],version);
  }
  assert.deepEqual(Object.values(approved).flatMap(([,,places])=>places.map(id=>[id,editionsFor(id).map(e=>e.id).join()])),[
    ['arcane/spell-charge#ring-at','gathered-strands'],['extracted-spell-charge-ring-at','gathered-strands'],['pixelfx-arcane-spell-charge','gathered-strands'],
    ['pixelfx-water-wave-crash','hollow-wave,hollow-wave-torn-foam'],['pixelfx-scifi-teleporter-pad','risen-veil'],['pixelfx-arcane-mana-burst','torn-pulse']
  ]);
  assert.equal(new Set(ids.flatMap(id=>editionsFor(id)).map(e=>e.id)).size,120+remakeIds.length);
});

test('the foam by itself and the layers of the pulse and of the veil are in no list, and still open under review',()=>{
  assert.deepEqual(alone,['torn-pulse','risen-veil']);
  for(const [version,places] of Object.entries(under)){
    assert.deepEqual(holders(draftsFor,version),places,version);
    for(const id of places){
      assert.ok(!editionsFor(id).some(e=>e.id===version),id);
      assert.ok(draftsFor(id).find(e=>e.id===version).label.endsWith(' · 검토 중'),id);
    }
  }
  // The layer and the complete effect under one name are one drawing with one description.
  for(const [version,whole] of [['torn-pulse','pixelfx-arcane-mana-burst'],['risen-veil','pixelfx-scifi-teleporter-pad']]){
    const offered=editionsFor(whole).find(e=>e.id===version);
    for(const id of under[version])assert.deepEqual({...draftsFor(id).find(e=>e.id===version),label:offered.label},offered,id);
  }
});

test('a file taken while they were under review opens as it was saved, with the same picture and under the same name',()=>{
  assert.equal(Object.keys(files).length,25);
  for(const [key,{file,saved:was,drawn:expected}] of Object.entries(files)){
    const [page,name,kind,form]=key.split('/'),doc=opened(key),{work,file:called,drawings,effect}=at(page+'/'+name),[seed]=effect.seeds;
    assert.deepEqual(saved(doc),was,key);
    assert.deepEqual(pictures(doc),expected,key);
    // A layer that starts at once was saved by hand, not by a page.
    if(kind==='active')continue;
    const {id,name:title}=was,now=saved(kind==='layers'?drawings.layersDocument(name,seed,form):work(name,kind,seed,form));
    assert.deepEqual({...now,id,name:title},was,key);
    if(kind==='layers')continue;
    assert.equal(called(name,kind,seed,form),file,key);
    if(form==='original')continue;
    // The page gives the same file. Only its title says now what is confirmed, and still not of the rest.
    assert.match(title,/ · 검토 중인 그림$/,key);
    assert.ok(now.name.endsWith(' · '+(offered(effect,kind)?effect.title:'검토 중인 그림')),now.name);
  }
});

test('the bundle of the library draws what it drew, played by its own frames and in the time of the original',()=>{
  assert.equal(Object.keys(bundles).length,10);
  for(const [key,expected] of Object.entries(bundles)){
    const [page,name,seed,timing]=key.split(' '),player=createBundlePlayer({...at(page+'/'+name).bundle(name,Number(seed),'candidate'),timing});
    assert.equal(player.frames+' '+print(player.view.w,player.view.h,function*(){for(let n=0;n<player.frames;n++)yield player.render(n);}()),expected,key);
  }
});

test('one chosen in the list is the one that was looked at, and taking it back is the original',()=>{
  const chosen={'gathered-strands':['smoke','whole'],'hollow-wave-torn-foam':['whole'],'risen-veil':['whole'],'torn-pulse':['whole']};
  for(const [version,[page]] of Object.entries(approved))for(const kind of chosen[version]){
    const now=opened([page,kind,'candidate'].join('/')),plain=structuredClone(now),said=page+' '+kind;
    setEdition(plain.cues[0].options,undefined);
    const made=parseGuidedDocument(serializeGuidedDocument(plain)),{effect,options}=made.cues[0];
    assert.ok(!('edition' in options)&&made.cues.length===1,said);
    // The original of the wave is the one without either, not the one beside it on the page.
    if(!at(page).effect.whole)assert.deepEqual(made.cues,opened([page,kind,'original'].join('/')).cues,said);
    const original=pictures(made);
    setEdition(options,editionsFor(effect).find(e=>e.id===version).id);
    assert.deepEqual(made.cues,now.cues,said);
    assert.deepEqual(pictures(parseGuidedDocument(serializeGuidedDocument(made))),files[[page,kind,'candidate'].join('/')].drawn,said);
    assert.notDeepEqual(original,files[[page,kind,'candidate'].join('/')].drawn,said);
  }
});

test('the last traces of the pulse are on F45 and F46, and a layer that starts at once ends on F44',()=>{
  const drawn=(kind,seed)=>{const doc=opened('magic-batch-1/pulse/'+kind+'/candidate');doc.seed=seed;doc.cues[0].options.seed=seed;return shown(projects(doc)[0]).map(cells);};
  // The seed of the page is done on F44, most leave a trace on F45, and a few one more.
  for(const [seed,last] of [[9,44],[1,45],[52,46]]){
    const [whole,layer,active]=['whole','smoke','active'].map(kind=>drawn(kind,seed)),bare=(()=>{const doc=opened('magic-batch-1/pulse/whole/original');doc.seed=seed;doc.cues[0].options.seed=seed;return shown(projects(doc)[0]).map(cells);})();
    assert.deepEqual([whole.length,layer.length,layer.findLastIndex(Boolean)],[54,54,last],'seed '+seed);
    // The complete effect has those frames, with this drawing and with the original one.
    assert.ok(whole.slice(0,last+1).every((n,i)=>!layer[i]||n>0)&&bare[last]>0,'seed '+seed);
    // The other one has F3 to F44 and begins again.
    assert.deepEqual([active.slice(0,42),active[42]],[layer.slice(3,45),layer[3]],'seed '+seed);
  }
});

test('every packaged text of that time is the same',()=>{
  const now=Object.fromEntries(upstreamBundles.flatMap(({id,source})=>[...editionsFor(id),...draftsFor(id)].map(({id:version})=>[id+' '+version,createHash('sha256').update(editionSource(id,source,version)).digest('hex').slice(0,24)])));
  assert.equal(Object.keys(texts).length,142);
  assert.deepEqual(Object.fromEntries(Object.keys(texts).map(key=>[key,now[key]])),texts);
});

test('the pages tell how to choose each, and of three that only the complete effect was confirmed',()=>{
  const said=Object.fromEntries(Object.entries(approved).map(([version,[page]])=>[version,choosing(at(page).effect,at(page).effect.noun)]));
  assert.deepEqual(said,{
    'gathered-strands':'VFX 제작의 기존 재료에서 주문 충전의 ‘고리 파동’을 추가하고 속성의 그림 버전에서 ‘감겨 모이는 마력 줄기’를 고릅니다. 완성 효과 ‘Spell charge’에도 같은 이름이 있습니다. 새로 추가하면 확정한 버전으로 시작합니다. 바뀌는 재료는 모이는 고리 하나입니다.',
    'hollow-wave-torn-foam':'VFX 제작에 완성 효과 ‘Wave crash’ 하나를 추가하고 속성의 그림 버전에서 ‘속이 파여 말리는 파도와 뜯겨 넘어가는 거품’을 고릅니다. 완성 효과만 확정했습니다. 파도 거품 하나로는 목록에 없고 아래 재료 파일로 엽니다. 새로 추가하면 확정한 버전으로 시작합니다. 바뀌는 재료는 함께 든 ‘속이 파여 말리는 파도’의 재료와 파도 거품, 둘입니다.',
    'risen-veil':'VFX 제작에 완성 효과 ‘Teleporter pad’ 하나를 추가하고 속성의 그림 버전에서 ‘걷혀 오르는 빛 막’을 고릅니다. 완성 효과만 확정했습니다. 빛기둥과 고리 하나로는 목록에 없고 아래 재료 파일로 엽니다. 새로 추가하면 확정한 버전으로 시작합니다. 바뀌는 재료는 빛기둥과 고리 하나입니다.',
    'torn-pulse':'VFX 제작에 완성 효과 ‘Mana burst’ 하나를 추가하고 속성의 그림 버전에서 ‘찢기며 번지는 파동’을 고릅니다. 완성 효과만 확정했습니다. 파동 고리 하나로는 목록에 없고 아래 재료 파일로 엽니다. 새로 추가하면 확정한 버전으로 시작합니다. 바뀌는 재료는 파동 고리 하나입니다.'
  });
  // What a file holds is read from the file: a layer of these is still called one under review.
  const holds=key=>standing(opened(key));
  assert.deepEqual(['magic-batch-1/strands/smoke/candidate','magic-batch-1/pulse/whole/candidate','magic-batch-1/pulse/smoke/candidate','energy-batch-1/veil/whole/candidate','energy-batch-1/veil/smoke/candidate','water-batch-1/both/whole/candidate','water-batch-1/both/layers/candidate','water-batch-1/foam/whole/candidate'].map(holds),[
    '확정판 ‘감겨 모이는 마력 줄기’ 포함','확정판 ‘찢기며 번지는 파동’ 포함','검토판 ‘찢기며 번지는 파동’ 포함','확정판 ‘걷혀 오르는 빛 막’ 포함','검토판 ‘걷혀 오르는 빛 막’ 포함',
    '확정판 ‘속이 파여 말리는 파도와 뜯겨 넘어가는 거품’ 포함','확정판 ‘속이 파여 말리는 파도’, 검토판 ‘뜯겨 넘어가는 거품’ 포함','검토판 ‘뜯겨 넘어가는 거품’ 포함'
  ]);
});
