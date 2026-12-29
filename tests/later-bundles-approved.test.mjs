// The bundles after the first two of the smoke family, and the three of the fire family,
// when their versions were approved. What was approved is written down here by hand from
// the request, not read from the lists. The fixture holds the work files of the comparison
// pages as they were taken while all of it was under review, and what they drew.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {catalog,compileGuidedDocument,createGuidedCue,parseGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {materialCatalog} from '../src/effects/material-parts/catalog.js';
import {draftsFor,editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {four,picks,remakeIds} from './fire-drafts.mjs';
import {choosing} from '../tools/impact-smoke/words.js';

const pages={};
for(const page of ['smoke-batch-3','smoke-batch-4','smoke-batch-5','smoke-batch-6','fire-batch','fire-batch-2','fire-batch-3']){
  const drawings=await import('../tools/'+page+'/drawings.js'),review=await import('../tools/'+page+'/review.js');
  pages[page]={effects:drawings.effects,work:review.impactDocument??review.fireDocument,file:review.impactFile??review.fireFile};
}
const list=text=>text.trim().split(/\s+/);
// The 39 drawings that were approved, by bundle.
const approved={
  'smoke 3':list('burst-smoke base-surge falling-smoke stacked-smoke oily-smoke'),
  'smoke 4':list('rolling-blast hooked-wisp hanging-trail lit-plume'),
  'smoke 5':list('trailing-smoke curled-smoke wound-smoke ringed-smoke portal-breath ember-smoke dying-charge lifted-soot'),
  'smoke 6':list('creeping-frost broken-chill petal-haze-2 hung-haze parted-mist'),
  'smoke 7':list('landing-dust sunken-dust'),
  'fire 1':list('torn-fire flung-fire streaming-fire forked-breath whirling-fire'),
  'fire 2':list('spitting-fire drum-fire rolling-fire driven-smoke violet-wisps'),
  'fire 3':list('waving-ring torn-column licking-breath streaming-tail fanned-fire')
};
// A complete effect holds one version. These are the ones for several of the drawings above,
// or for one of them with what was confirmed before. They are no drawings of their own.
const together=list(`torn-fire-curling torn-fire-curling-4 spitting-fire-smoke drum-fire-smoke flung-fire-trail streaming-fire-smoke
  forked-breath-smoke whirling-fire-smoke varied-tongues-smoke narrow-glow-frost rising-dirt-landing trail-dust-sunken
  lifted-soot-dust slim-core-soot slim-core-soot-dust slim-core-torn skirting-dust-torn slim-core-dust-torn lifted-soot-torn
  lifted-soot-dust-torn slim-core-soot-torn slim-core-soot-dust-torn forked-licking-breath licking-breath-smoke forked-licking-breath-smoke`);
// What stays for comparison only.
const waiting=list(`winding-haze curling-smoke-2 curling-smoke-3 drifting-haze petal-haze ringed-smoke-first
  curling-tip varied-tongues-curling-tip curled-smoke-curling-tip varied-tongues-smoke-curling-tip`);
// What came under review after them, and what of it was confirmed since. That is held by
// tests/bolts-approved.test.mjs, tests/sparks-approved.test.mjs, tests/plasma-approved.test.mjs,
// tests/ice-approved.test.mjs, tests/ice-second-approved.test.mjs, tests/picks-approved.test.mjs and
// tests/four-approved.test.mjs. Of two of the last only the complete effect was, and their layers are here.
// The first three of the ice are those of tests/ice-batch-1.test.mjs that were not, and the lines after
// them what was not of ice-batch-2, water-batch-1, wind-batch-1, earth-batch-1, magic-batch-1 and
// energy-batch-1.
const since=list(`gripping-arc gripping-arc-contact-wisp rooted-bolt flung-bolts clapped-bolts climbing-arc flung-bolts-burst
  clinging-sparks crawling-arcs crawling-arcs-dying-charge relit-plasma gripping-sparks
  blade-splinters snow-clumps icicle-stubs
  torn-wake-curled-chill slab-edges cube-chips-slab-edges
  torn-foam surging-column necked-jet
  swept-skirt coiled-cloud swept-skirt-coiled-cloud swept-mist-long-gusts
  slam-stones crumbling-clods spike-rubble heaved-slabs
  pointed-bolt torn-pulse floor-surge
  folded-void wound-disc risen-veil
  swept-skirt-2 coiled-cloud-2 swept-skirt-2-coiled-cloud-2 crumbling-clods-2 pointed-bolt-2 floor-surge-2`);
const bolts=list('gripping-arc-lit gripping-arc-lit-contact-wisp rooted-bolt-lit flung-bolts-lit clapped-bolts-lit climbing-arc-lit'),sparks=['fading-sparks'],plasma=['parted-plasma'],ice=['cube-chips','cut-edges','heaped-splinters'];
const ids=[...new Set([...catalog.effects.map(e=>e.id),...materialCatalog.flatMap(p=>[p.id,partEffectId(p)])])];
const {files}=JSON.parse(readFileSync(new URL('fixtures/later-bundles-approved.json',import.meta.url)));
const versions=saved=>saved.cues.map(cue=>cue.options.edition).filter(Boolean);
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const cache=new Map();
function drawn(cue,project){
  const key=JSON.stringify([cue.effect,cue.options,cue.duration]);
  if(!cache.has(key)){
    const compiled=compileProject(project),all=createHash('sha256');
    for(let n=0;n<project.duration*project.fps;n+=2){
      const f=renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame;
      all.update(bytes(f.color)).update(bytes(f.light));
    }
    cache.set(key,[project.width,project.height,all.digest('hex').slice(0,24)].join(' '));
  }
  return cache.get(key);
}

test('the 39 that were approved and their 25 combinations are offered, and the ten that were not are nowhere',()=>{
  const single=Object.values(approved).flat(),all=[...single,...together,...waiting];
  assert.deepEqual([single.length,together.length,waiting.length,new Set(all).size],[39,25,10,74]);
  const holders=(find,version)=>ids.filter(id=>find(id).some(e=>e.id===version));
  for(const version of [...single,...together]){
    assert.ok(holders(editionsFor,version).length,version);
    assert.deepEqual(holders(draftsFor,version),[],version);
    for(const id of holders(editionsFor,version)){
      const found=editionsFor(id).filter(e=>e.id===version);
      assert.equal(found.length,1,id+' '+version);
      assert.ok(found[0].hint&&!/검토|후보|추천/.test(found[0].label+found[0].hint),version);
    }
  }
  for(const version of waiting){
    assert.deepEqual(holders(editionsFor,version),[],version);
    assert.ok(holders(draftsFor,version).length&&holders(draftsFor,version).every(id=>draftsFor(id).find(e=>e.id===version).label.endsWith(' · 검토 중')),version);
  }
  // Nothing else was let in with them. 29 were confirmed before, not counting the two of the
  // basic smoke, which belong to one of its shapes and are only found when it is asked for.
  const offered=[...new Set(ids.flatMap(id=>editionsFor(id)).map(e=>e.id))];
  assert.equal(offered.length,29+39+25+6+1+1+2+2+picks.length+Object.keys(four).length+remakeIds.length);
  // The complete redraws came after them and have names with the same words in them.
  const earlier=offered.filter(id=>!remakeIds.includes(id));
  assert.deepEqual(earlier.filter(id=>/spark/.test(id)),sparks);
  assert.deepEqual(earlier.filter(id=>/plasma/.test(id)),plasma);
  assert.deepEqual(earlier.filter(id=>/edges|splinters|clumps|chips|stubs/.test(id)).sort(),ice);
  assert.ok(offered.includes('swept-mist')&&[...picks,...Object.keys(four),...remakeIds].every(id=>offered.includes(id)));
  assert.deepEqual(earlier.filter(id=>/arc|bolt/.test(id)).sort(),[...bolts].sort());
  assert.deepEqual(new Set(ids.flatMap(id=>draftsFor(id)).map(e=>e.id)),new Set([...waiting,...since]));
  // The pages say the same.
  const said=Object.values(pages).flatMap(({effects})=>Object.values(effects));
  assert.deepEqual([...new Set(said.filter(e=>e.confirmed).map(e=>e.edition))].sort(),[...single,'lifted-soot-dust'].sort());
  assert.deepEqual(said.filter(e=>!e.confirmed).map(e=>e.edition),['drifting-haze','petal-haze']);
});

test('a file taken while they were under review opens as it was saved, with the same picture and under the same name',()=>{
  const held=new Set(Object.values(files).flatMap(({saved})=>versions(saved)));
  for(const version of [...Object.values(approved).flat(),...together,'petal-haze','ringed-smoke-first'])assert.ok(held.has(version),version);
  assert.equal(Object.keys(files).length,186);
  for(const [key,{file,saved,drawn:expected}] of Object.entries(files)){
    const [page,name,kind,form]=key.split('/'),{effects,work,file:called}=pages[page],doc=parseGuidedDocument(JSON.stringify(saved)),seed=effects[name].seeds[1];
    assert.deepEqual(JSON.parse(serializeGuidedDocument(doc)),saved,key);
    // The page gives the same file under the same name today. Only its title says something
    // else, and every file has an id of its own.
    const {id,name:title}=saved,now=JSON.parse(serializeGuidedDocument(work(name,kind,seed,form)));
    assert.equal(called(name,kind,seed,form),file);
    assert.deepEqual({...now,id,name:title},saved,key);
    assert.ok(!/검토/.test(now.name),now.name);
    const {assets}=compileGuidedDocument(doc).recipe;
    assert.deepEqual(doc.cues.flatMap((cue,i)=>cue.options.edition?[drawn(cue,assets[i].project)]:[]),expected,key);
  }
});

test('one chosen in the list of the editor is the one that was approved, and taking it back is the original',()=>{
  let count=0;
  for(const {effects,work} of Object.values(pages))for(const [name,{kinds,edition,whole,seeds,confirmed}] of Object.entries(effects)){
    if(!confirmed)continue;
    for(const [kind,id] of Object.entries(kinds)){
      const cue=createGuidedCue(id),plain=structuredClone(cue.options),wanted=kind==='whole'&&whole?whole.candidate:edition;
      assert.ok(!('edition' in plain));
      setEdition(cue.options,editionsFor(id).find(e=>e.id===wanted).id);
      const {edition:chosen,...rest}=cue.options;
      assert.deepEqual([chosen,rest],[wanted,plain],id);
      // The file of the page holds the same settings, except that a layer added in the
      // editor starts at once, and the one in the file when it does in the whole effect.
      const filed=work(name,kind,seeds[0],'candidate').cues.find(c=>c.options.edition);
      assert.deepEqual({...filed.options,seed:0,timing:0},{...cue.options,seed:0,timing:0},id);
      setEdition(cue.options,undefined);
      assert.deepEqual(cue.options,plain,id);
      count++;
    }
  }
  assert.ok(count>100,String(count));
});

test('work without a version stays the original, when it is opened and when it is saved',()=>{
  for(const {effects,work} of Object.values(pages))for(const [name,{kinds,whole,before,base,seeds}] of Object.entries(effects)){
    if(whole||before||base)continue;
    for(const kind of ['smoke','whole']){
      const doc=parseGuidedDocument(serializeGuidedDocument(work(name,kind,seeds[1],'original')));
      assert.ok(doc.cues.every(cue=>!('edition' in cue.options)),name);
      assert.ok(!serializeGuidedDocument(doc).includes('"edition"'),name);
    }
    for(const id of Object.values(kinds))assert.ok(!('edition' in createGuidedCue(id).options),id);
  }
});

test('a page tells how to choose its drawing with the names of the list, and only where it is one',()=>{
  const {effects}=pages['fire-batch-3'],said=choosing(effects['pillar-core']);
  assert.equal(said,'VFX 제작의 기존 재료에서 화염 기둥의 ‘픽셀 무늬’를 추가하고 속성의 그림 버전에서 ‘찢겨 무너지는 불기둥’을 고릅니다. 완성 효과 ‘Flame pillar’에서는 함께 쓰는 버전 ‘좁은 흰 심과 찢겨 무너지는 불기둥’을 고릅니다. 새로 추가하면 확정한 버전으로 시작합니다. 바뀌는 재료는 픽셀 무늬 하나입니다.');
  assert.equal(choosing(pages['smoke-batch-3'].effects.nuke),'VFX 제작의 기존 재료에서 대형 구름 폭발의 ‘연기 입자’를 추가하고 속성의 그림 버전에서 ‘바닥을 훑는 폭풍 먼지’를 고릅니다. 새로 추가하면 확정한 버전으로 시작합니다. 바뀌는 재료는 연기 입자 하나입니다.');
  for(const {effects} of Object.values(pages))for(const effect of Object.values(effects)){
    if(!effect.confirmed){assert.throws(()=>choosing(effect));continue;}
    const words=choosing(effect),label=(kind,id)=>editionsFor(effect.kinds[kind]).find(e=>e.id===id).label;
    assert.ok(words.includes('‘'+label('smoke',effect.edition)+'’'),words);
    assert.equal(words.includes('완성 효과'),!!effect.kinds.whole);
    if(effect.whole)assert.ok(words.includes('‘'+label('whole',effect.whole.candidate)+'’'),words);
  }
  // No page has a sentence of its own that says it is not in the list, but for the two that are not.
  for(const page of Object.keys(pages)){
    const code=readFileSync(new URL('../tools/'+page+'/compare.js',import.meta.url),'utf8'),html=readFileSync(new URL('../tools/'+page+'/compare.html',import.meta.url),'utf8');
    assert.ok(!code.includes('검토 중')&&!code.includes('검토판'),page);
    assert.equal(code.includes('원본을 그대로 쓰기를 권합니다'),page==='smoke-batch-4');
    assert.match(html,/<span class="state" id="state" hidden>검토 중 · 미확정<\/span>/,page);
  }
});
