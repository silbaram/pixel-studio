// The five bolts of tests/bolt-batch-1-lit.test.mjs and the zap with its confirmed smoke, when
// they were approved: four of them first, and that of the charge after its third drawing had
// been tried beside it. What was approved is written down here by hand from the
// request, not read from the lists. The fixture holds the work files of the comparison page as
// they were taken while all of it was under review, and what they drew.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {catalog,compileGuidedDocument,createGuidedCue,parseGuidedDocument,serializeGuidedDocument,validateGuidedDocument} from '../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {materialCatalog} from '../src/effects/material-parts/catalog.js';
import {draftsFor,editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {four as lately,picks,remakeIds} from './fire-drafts.mjs';
import {boltDrawing,effects,forms} from '../tools/bolt-batch-1-lit/drawings.js';
import {boltDocument,boltFile} from '../tools/bolt-batch-1-lit/review.js';
import {effects as four} from '../tools/charge-bolts/drawings.js';
import {boltDocument as fourDocument,boltFile as fourFile} from '../tools/charge-bolts/review.js';
import {choosing} from '../tools/impact-smoke/words.js';

const list=text=>text.trim().split(/\s+/);
// The version, where it is offered, and its name.
const approved={
  'gripping-arc-lit':['빛까지 물고 있는 전류',list('extracted-zap-hit-stroke lightning/zap-hit#stroke pixelfx-lightning-zap-hit')],
  'rooted-bolt-lit':['빛과 함께 식는 방전',list('extracted-tesla-coil-stroke lightning/tesla-coil#stroke pixelfx-lightning-tesla-coil')],
  'clapped-bolts-lit':['빛을 두른 채 내리친 번개',list('extracted-thunderclap-stroke lightning/thunderclap#stroke')],
  'flung-bolts-lit':['빛을 두른 채 뻗는 번개',list('extracted-charge-up-stroke lightning/charge-up#stroke')],
  'climbing-arc-lit':['빛을 이고 오르는 전류',list('extracted-spark-arc-stroke lightning/spark-arc#stroke pixelfx-lightning-spark-arc')],
  'gripping-arc-lit-contact-wisp':['빛까지 물고 있는 전류와 풀리는 잔연',['pixelfx-lightning-zap-hit']]
};
// What stays for comparison only: the ten there were, the first six of the bolts, and the third of the charge.
const waiting=list(`winding-haze curling-smoke-2 curling-smoke-3 drifting-haze petal-haze ringed-smoke-first
  curling-tip varied-tongues-curling-tip curled-smoke-curling-tip varied-tongues-smoke-curling-tip
  gripping-arc gripping-arc-contact-wisp rooted-bolt flung-bolts clapped-bolts climbing-arc flung-bolts-burst`);
// What came under review after them: the small currents of the second bundle and one more drawing of the plasma.
// tests/bolt-batch-2.test.mjs and tests/plasma-arcs.test.mjs look at those, and tests/sparks-approved.test.mjs and
// tests/plasma-approved.test.mjs at the two of them that were confirmed. The five of the ice are
// those of tests/ice-batch-1.test.mjs, two of which tests/ice-approved.test.mjs holds. Two of the
// others have a second drawing that was confirmed, which tests/ice-second-approved.test.mjs holds. The rest is
// what stays of tests/ice-batch-2.test.mjs, water-batch-1, wind-batch-1, earth-batch-1, magic-batch-1 and
// energy-batch-1, of which eleven were confirmed: tests/picks-approved.test.mjs holds those, and
// tests/four-approved.test.mjs four more. Of two of the four the layer is still under review.
const since=list('clinging-sparks crawling-arcs crawling-arcs-dying-charge relit-plasma gripping-sparks blade-splinters snow-clumps icicle-stubs torn-wake-curled-chill slab-edges cube-chips-slab-edges torn-foam surging-column necked-jet swept-skirt coiled-cloud swept-skirt-coiled-cloud swept-mist-long-gusts slam-stones crumbling-clods spike-rubble heaved-slabs pointed-bolt torn-pulse floor-surge folded-void wound-disc risen-veil swept-skirt-2 coiled-cloud-2 swept-skirt-2-coiled-cloud-2 crumbling-clods-2 pointed-bolt-2 floor-surge-2'),later=['fading-sparks','parted-plasma','cut-edges','cube-chips','heaped-splinters','swept-mist',...picks,...Object.keys(lately),...remakeIds];
const ids=[...new Set([...catalog.effects.map(e=>e.id),...materialCatalog.flatMap(p=>[p.id,partEffectId(p)])])];
const read=name=>JSON.parse(readFileSync(new URL('fixtures/'+name+'.json',import.meta.url))).files;
// The second holds the page with four drawings of the charge, taken just before the second one was approved.
const files=read('bolts-approved'),chargeFiles=read('charge-approved');
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength),versions=saved=>saved.cues.map(cue=>cue.options.edition).filter(Boolean);
const cache=new Map();
function drawn(cue,project){
  const key=JSON.stringify([cue.effect,cue.options,cue.duration]);
  if(!cache.has(key)){
    const compiled=compileProject(project),all=createHash('sha256');
    for(let n=0;n<project.duration*project.fps;n++){
      const f=renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame;
      all.update(bytes(f.color)).update(bytes(f.light));
    }
    cache.set(key,[project.width,project.height,all.digest('hex').slice(0,24)].join(' '));
  }
  return cache.get(key);
}

test('the five drawings and the one combination are offered where they were tried, and the seventeen others nowhere',()=>{
  const holders=(find,version)=>ids.filter(id=>find(id).some(e=>e.id===version)).sort();
  for(const [version,[label,where]] of Object.entries(approved)){
    assert.deepEqual(holders(editionsFor,version),[...where].sort(),version);
    assert.deepEqual(holders(draftsFor,version),[],version);
    for(const id of where){
      const found=editionsFor(id).filter(e=>e.id===version);
      assert.deepEqual(found.map(e=>e.label),[label],id);
      assert.ok(found[0].hint&&!/검토|후보|추천/.test(found[0].hint),version);
    }
  }
  assert.equal(new Set(waiting).size,17);
  for(const version of waiting){
    assert.deepEqual(holders(editionsFor,version),[],version);
    assert.ok(holders(draftsFor,version).length&&holders(draftsFor,version).every(id=>draftsFor(id).find(e=>e.id===version).label.endsWith(' · 검토 중')),version);
  }
  // 93 were confirmed before, not counting the two of the basic smoke that belong to one of its shapes.
  const names=find=>new Set(ids.flatMap(id=>find(id)).map(e=>e.id));
  assert.equal(names(editionsFor).size,93+6+later.length);
  assert.ok(later.every(id=>names(editionsFor).has(id)));
  assert.deepEqual([...names(draftsFor)].filter(id=>!waiting.includes(id)).sort(),[...since].sort());
  // The order of a list is the one it had, with the new ones after it.
  assert.deepEqual(editionsFor('pixelfx-lightning-zap-hit').map(e=>e.id),['contact-wisp','gripping-arc-lit','gripping-arc-lit-contact-wisp']);
  assert.deepEqual(editionsFor('lightning/thunderclap#sim-smoke'),[]);
  assert.deepEqual(['stroke','sim-smoke'].map(key=>editionsFor('lightning/charge-up#'+key).map(e=>e.id)),[['flung-bolts-lit'],['spent-haze']]);
  assert.deepEqual(draftsFor('lightning/charge-up#stroke').map(e=>e.id),['flung-bolts','flung-bolts-burst']);
  // The thunderclap and the charge have no complete effect of their own to put a version in.
  for(const name of ['thunderclap','charge-up']){
    const id='pixelfx-lightning-'+name;
    assert.ok(!ids.includes(id));
    assert.deepEqual([editionsFor(id),draftsFor(id)],[[],[]],id);
  }
  // The page says the same.
  assert.deepEqual(new Set(Object.values(effects).filter(e=>e.confirmed).flatMap(e=>[e.edition,...e.whole?[e.whole.candidate]:[]])),new Set(Object.keys(approved)));
  assert.deepEqual(Object.values(effects).filter(e=>!e.confirmed),[]);
  for(const {confirmed,edition,second} of Object.values(four))assert.deepEqual([confirmed,edition,second.edition,second.confirmed],[false,'flung-bolts-burst','flung-bolts-lit',true]);
});

test('a file taken while they were under review opens as it was saved, with the same picture and under the same name',()=>{
  const held=new Set(Object.values(files).flatMap(({saved})=>versions(saved)));
  for(const version of [...Object.keys(approved),...waiting.filter(id=>/arc|bolt/.test(id)&&id!=='flung-bolts-burst')])assert.ok(held.has(version),version);
  assert.equal(Object.keys(files).length,44);
  for(const [key,{file,saved,drawn:expected}] of Object.entries(files)){
    const [name,kind,form]=key.split('/'),doc=parseGuidedDocument(JSON.stringify(saved)),seed=effects[name].seeds[1];
    assert.deepEqual(JSON.parse(serializeGuidedDocument(doc)),saved,key);
    // The page gives the same file under the same name today. Only its title may say something
    // else, and every file has an id of its own.
    const {id,name:title}=saved,now=JSON.parse(serializeGuidedDocument(boltDocument(name,kind,seed,form)));
    assert.equal(boltFile(name,kind,seed,form),file);
    assert.deepEqual({...now,id,name:title},saved,key);
    assert.equal(/검토 중/.test(now.name),form==='first',key+' '+now.name);
    const {assets}=compileGuidedDocument(doc).recipe;
    assert.deepEqual(doc.cues.flatMap((cue,i)=>cue.options.edition?[drawn(cue,assets[i].project)]:[]),expected,key);
  }
});

test('the files of the page with four drawings of the charge open as they were saved before the second was approved',()=>{
  assert.equal(Object.keys(chargeFiles).length,16);
  assert.deepEqual([...new Set(Object.values(chargeFiles).flatMap(({saved})=>versions(saved)))].sort(),['flung-bolts','flung-bolts-burst','flung-bolts-lit','spent-haze']);
  for(const [key,{file,saved,drawn:expected}] of Object.entries(chargeFiles)){
    const [name,kind,form]=key.split('/'),doc=parseGuidedDocument(JSON.stringify(saved)),seed=four[name].seeds[1];
    assert.deepEqual(JSON.parse(serializeGuidedDocument(doc)),saved,key);
    const {id,name:title}=saved,now=JSON.parse(serializeGuidedDocument(fourDocument(name,kind,seed,form)));
    assert.equal(fourFile(name,kind,seed,form),file);
    assert.deepEqual({...now,id,name:title},saved,key);
    // Only what is still under review is called that.
    if(kind!=='pair')assert.equal(/검토 중/.test(now.name),['first','candidate'].includes(form),key+' '+now.name);
    const {assets}=compileGuidedDocument(doc).recipe;
    assert.deepEqual(doc.cues.flatMap((cue,i)=>cue.options.edition?[drawn(cue,assets[i].project)]:[]),expected,key);
  }
});

test('one chosen in the list of the editor is the one that was approved, and taking it back is the original',()=>{
  for(const [name,{kinds,edition,whole,seeds}] of Object.entries(effects)){
    for(const [kind,id] of Object.entries(kinds)){
      const cue=createGuidedCue(id),plain=structuredClone(cue.options),wanted=kind==='whole'&&whole?whole.candidate:edition;
      assert.ok(!('edition' in plain));
      setEdition(cue.options,editionsFor(id).find(e=>e.id===wanted).id);
      const {edition:chosen,...rest}=cue.options;
      assert.deepEqual([chosen,rest],[wanted,plain],id);
      const filed=boltDocument(name,kind,seeds[0],'candidate').cues.find(c=>c.options.edition);
      assert.deepEqual({...filed.options,seed:0,timing:0},{...cue.options,seed:0,timing:0},id);
      setEdition(cue.options,undefined);
      assert.deepEqual(cue.options,plain,id);
    }
  }
});

test('work without a version stays the original, a wrong one is refused, and the thunderclap brings no smoke that is not confirmed',()=>{
  for(const name of ['zap','coil','charge','thunder','spark'])for(const kind of ['smoke','whole']){
    const doc=parseGuidedDocument(serializeGuidedDocument(boltDocument(name,kind,17,'original')));
    assert.ok(!serializeGuidedDocument(doc).includes('"edition"'),name);
    for(const id of Object.values(effects[name].kinds))assert.ok(!('edition' in createGuidedCue(id).options),id);
    for(const version of Object.keys(approved)){
      const other=structuredClone(doc);
      other.cues=[other.cues.find(cue=>cue.effect.endsWith('-stroke'))??other.cues[0]];
      setEdition(other.cues[0].options,version);
      const right=approved[version][1].includes(other.cues[0].effect);
      if(right)validateGuidedDocument(other);
      else assert.throws(()=>validateGuidedDocument(other),/그림 버전|edition/,[name,kind,version].join(' '));
    }
  }
  const {cues}=boltDocument('thunder','whole',17,'candidate');
  assert.deepEqual([cues.length,cues.flatMap(cue=>cue.options.edition??[]),cues.every(cue=>cue.options.timing==='original')],[15,['clapped-bolts-lit'],true]);
});

test('the page tells how to choose one with the names of the list, and the page of four that the second alone is in one',()=>{
  assert.equal(choosing(effects['zap-smoke'],'전류 줄기'),'VFX 제작의 기존 재료에서 전기 타격의 ‘선 자국’을 추가하고 속성의 그림 버전에서 ‘빛까지 물고 있는 전류’를 고릅니다. 완성 효과 ‘Zap hit’에서는 함께 쓰는 버전 ‘빛까지 물고 있는 전류와 풀리는 잔연’을 고릅니다. 새로 추가하면 확정한 버전으로 시작합니다. 바뀌는 재료는 전류 줄기 하나입니다.');
  for(const {kinds,edition,second} of Object.values(four)){
    assert.throws(()=>choosing({kinds,edition}));
    assert.equal(choosing({kinds,edition:second.edition},'전류 줄기'),'VFX 제작의 기존 재료에서 전기 충전의 ‘선 자국’을 추가하고 속성의 그림 버전에서 ‘빛을 두른 채 뻗는 번개’를 고릅니다. 새로 추가하면 확정한 버전으로 시작합니다. 바뀌는 재료는 전류 줄기 하나입니다.');
  }
  for(const effect of Object.values(effects))assert.ok(choosing(effect).includes('‘'+effect.title+'’')&&choosing(effect).includes('완성 효과')===!!effect.kinds.whole);
  const html=readFileSync(new URL('../tools/bolt-batch-1-lit/compare.html',import.meta.url),'utf8'),code=readFileSync(new URL('../tools/bolt-batch-1-lit/compare.js',import.meta.url),'utf8');
  assert.match(html,/<span class="state" id="state" hidden>검토 중 · 미확정<\/span>/);
  // Two things the reviews saw may not be promised: a zap without any ring, and a beat of two and two.
  assert.ok(!/두 장은 희|두 장과 푸|번갈아/.test(code)&&code.includes('두 장씩으로 정해져 있지 않습니다')&&code.includes('[29,4,'));
});

test('what is known to be left was approved as it is: a small ring of one zap, and an arc whose beat depends on the seed',()=>{
  const inked=v=>v>>>24>=40;
  // How many cells a line closes in on itself, in patches of six and more.
  const enclosed=({w,h,color})=>{
    const seen=new Uint8Array(w*h);
    let all=0;
    for(let i=0;i<w*h;i++){
      if(seen[i]||inked(color[i]))continue;
      const stack=[i];
      let cells=0,open=false;
      seen[i]=1;
      while(stack.length){
        const j=stack.pop(),x=j%w,y=(j-x)/w;
        cells++;open||=!x||!y||x===w-1||y===h-1;
        for(const [u,v] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
          const k=v*w+u;
          if(u>=0&&v>=0&&u<w&&v<h&&!seen[k]&&!inked(color[k])){seen[k]=1;stack.push(k);}
        }
      }
      if(!open&&cells>=6)all+=cells;
    }
    return all;
  };
  assert.deepEqual(forms.map(form=>enclosed(boltDrawing('zap','smoke',29,form).read(4))),[0,225,61]);
  // White frames of the arc in every four from the start, by the cells that are quite white.
  const beat=seed=>{
    const d=boltDrawing('spark','smoke',seed,'candidate');
    return Array.from({length:40},(_,n)=>d.read(n).color.reduce((k,v)=>k+(inked(v)&&Math.min(v&255,v>>>8&255,v>>>16&255)>=250),0)>=25);
  },counts=[1,2,5,11,17,53].map(seed=>{const white=beat(seed);return Array.from({length:10},(_,i)=>white.slice(i*4,i*4+4).filter(Boolean).length);});
  // Not two of every four, on no seed, and not the same on any two of them.
  assert.ok(counts.every(list=>list.some(n=>n!==2)),JSON.stringify(counts));
  assert.equal(new Set(counts.map(String)).size,counts.length,JSON.stringify(counts));
});
