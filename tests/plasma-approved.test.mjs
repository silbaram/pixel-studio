// The arcs of a plasma explosion that part, when they were approved. They are the second
// drawing of these arcs, and the first one stays under review: tests/bolt-batch-2.test.mjs
// looks at that and tests/plasma-arcs.test.mjs at all three versions. What was approved is
// written down here by hand from the request, not read from the lists. The fixture holds the
// work files of the comparison page as they were taken while both were under review, a file of
// the twelve layers for each version, and what they drew.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {catalog,compileGuidedDocument,createGuidedCue,parseGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {createBundlePlayer,newBundle,newMaterialLayer} from '../src/effects/material-parts/bundle.js';
import {materialCatalog} from '../src/effects/material-parts/catalog.js';
import {draftsFor,editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {alone,four,picks,remakeIds} from './fire-drafts.mjs';
import {effects,forms} from '../tools/plasma-arcs/drawings.js';
import {apart,measure} from '../tools/plasma-arcs/report.mjs';
import {boltDocument,boltFile} from '../tools/plasma-arcs/review.js';
import {effects as earlier} from '../tools/bolt-batch-2/drawings.js';
import {choosing} from '../tools/impact-smoke/words.js';

const mine='parted-plasma',label='서로 갈라져 뻗는 방전',first='relit-plasma',firstLabel='심에서 다시 켜지는 방전 · 검토 중';
const material='explosions/plasma-explosion#arc',part='extracted-plasma-explosion-arc',whole='pixelfx-plasma-explosion',places=[material,part,whole].sort();
// What stays under review, all of it: the 22 there were, three of the five of tests/ice-batch-1.test.mjs that
// came after, three of tests/ice-batch-2.test.mjs, three each of water-batch-1, of magic-batch-1 and of
// energy-batch-1, and four each of wind-batch-1 and of earth-batch-1. What was approved since, tests/ice-approved.test.mjs,
// tests/ice-second-approved.test.mjs, tests/picks-approved.test.mjs and tests/four-approved.test.mjs hold. Two of the last are
// confirmed for the complete effect alone, so their layers are still here.
const waiting=`winding-haze curling-smoke-2 curling-smoke-3 drifting-haze petal-haze ringed-smoke-first curling-tip varied-tongues-curling-tip
  curled-smoke-curling-tip varied-tongues-smoke-curling-tip gripping-arc gripping-arc-contact-wisp rooted-bolt flung-bolts clapped-bolts climbing-arc
  flung-bolts-burst clinging-sparks crawling-arcs crawling-arcs-dying-charge relit-plasma gripping-sparks
  blade-splinters snow-clumps icicle-stubs
  torn-wake-curled-chill slab-edges cube-chips-slab-edges
  torn-foam surging-column necked-jet
  swept-skirt coiled-cloud swept-skirt-coiled-cloud swept-mist-long-gusts
  slam-stones crumbling-clods spike-rubble heaved-slabs
  pointed-bolt torn-pulse floor-surge
  folded-void wound-disc risen-veil
  swept-skirt-2 coiled-cloud-2 swept-skirt-2-coiled-cloud-2 crumbling-clods-2 pointed-bolt-2 floor-surge-2`.trim().split(/\s+/),since=['cut-edges','cube-chips','heaped-splinters','swept-mist',...picks,...Object.keys(four),...remakeIds];
const ids=[...new Set([...catalog.effects.map(e=>e.id),...materialCatalog.flatMap(p=>[p.id,partEffectId(p)])])];
const holders=(find,version)=>ids.filter(id=>find(id).some(e=>e.id===version)).sort(),names=find=>[...new Set(ids.flatMap(id=>find(id)).map(e=>e.id))].sort();
const {files,bundles}=JSON.parse(readFileSync(new URL('fixtures/plasma-approved.json',import.meta.url)));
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

test('they are offered for these arcs and their complete effect alone, as the hundred and first, and 51 others stay under review',()=>{
  assert.deepEqual(holders(editionsFor,mine),places);
  assert.deepEqual(holders(draftsFor,mine),[]);
  for(const id of places){
    assert.deepEqual(editionsFor(id).map(e=>[e.id,e.label]),[[mine,label]],id);
    assert.ok(editionsFor(id)[0].hint&&!/검토|후보|추천/.test(editionsFor(id)[0].hint));
    // The first drawing is only there for a file that holds it.
    assert.deepEqual(draftsFor(id).map(e=>[e.id,e.label]),[[first,firstLabel]],id);
  }
  assert.equal(names(editionsFor).filter(id=>!since.includes(id)).length,101);
  assert.ok(since.every(version=>holders(editionsFor,version).length));
  assert.equal(waiting.length,51);
  assert.deepEqual(names(draftsFor),[...waiting].sort());
  for(const version of waiting)assert.equal(holders(editionsFor,version).length,alone.includes(version)?1:0,version);
  // The current of the thunderclap that was approved before is where it was.
  assert.deepEqual(holders(editionsFor,'fading-sparks'),['extracted-thunderclap-crackle','lightning/thunderclap#crackle']);
  assert.ok(effects.plasma.confirmed&&!earlier.plasma.confirmed);
});

test('a file taken while they were under review opens as it was saved, with the same picture and under the same name',()=>{
  assert.deepEqual(Object.keys(files).sort(),['smoke','whole','layers'].flatMap(kind=>forms.map(form=>kind+'/'+form)).sort());
  const seed=effects.plasma.seeds[0],held={original:[],first:[first],candidate:[mine]};
  for(const [key,{file,saved,drawn:expected}] of Object.entries(files)){
    const [kind,form]=key.split('/'),doc=opened(key);
    assert.deepEqual(JSON.parse(serializeGuidedDocument(doc)),saved,key);
    assert.deepEqual([versions(saved),saved.cues.length],[held[form],kind==='layers'?12:1],key);
    assert.deepEqual(pictures(doc),expected,key);
    if(kind==='layers')continue;
    // The page gives the same file under the same name. Only the title of the confirmed one no
    // longer calls it a draft, and that of the first drawing still does.
    const {id,name:title}=saved,now=JSON.parse(serializeGuidedDocument(boltDocument('plasma',kind,seed,form)));
    assert.equal(boltFile('plasma',kind,seed,form),file,key);
    assert.deepEqual({...now,id,name:title},saved,key);
    assert.deepEqual([title,now.name].map(name=>/검토 중/.test(name)),[form!=='original',form==='first'],key+' '+now.name);
  }
  assert.equal(files['whole/candidate'].file,'parted-plasma-candidate-whole-seed35.guided.json');
});

test('the bundle of the library draws what it drew, with each version, played by its own frames and in the time of the original',()=>{
  const version={original:undefined,first,candidate:mine};
  assert.equal(Object.keys(bundles).length,6);
  for(const [key,expected] of Object.entries(bundles)){
    const [timing,form]=key.split(' '),layers=materialCatalog.filter(p=>p.source==='explosions/plasma-explosion').map(p=>{
      const layer=newMaterialLayer(p.id);
      if(p.id===material)setEdition(layer,version[form]);
      return layer;
    });
    const player=createBundlePlayer({...newBundle(),timing,options:{seed:35},layers});
    assert.equal(player.frames+' '+print(player.view.w,player.view.h,function*(){for(let n=0;n<player.frames;n++)yield player.render(n);}()),expected,key);
  }
});

test('one chosen in the list is the one that was looked at, alone, in the complete effect and among the twelve layers, and taking it back is the original',()=>{
  for(const id of [part,whole])assert.ok(!('edition' in createGuidedCue(id).options),id);
  assert.ok(!('edition' in newMaterialLayer(material)));
  for(const kind of ['smoke','whole','layers']){
    const [plain,then,now]=forms.map(form=>opened(kind+'/'+form)),own=now.cues.findIndex(cue=>cue.options.edition===mine);
    assert.ok(own>=0&&places.includes(plain.cues[own].effect),kind);
    const made=structuredClone(plain);
    setEdition(made.cues[own].options,editionsFor(made.cues[own].effect)[0].id);
    assert.deepEqual(made.cues,now.cues,kind);
    // Saved and opened again, then the original, and the first drawing of a file taken before.
    const again=parseGuidedDocument(serializeGuidedDocument(made));
    assert.deepEqual(again,made);
    setEdition(again.cues[own].options,undefined);
    assert.deepEqual(again.cues,plain.cues,kind);
    const old=structuredClone(then);
    setEdition(old.cues[own].options,mine);
    assert.deepEqual(old.cues,now.cues,kind);
    // Every other layer draws the same whichever of the three is chosen.
    const [a,b,c]=forms.map(form=>files[kind+'/'+form].drawn);
    a.forEach((picture,i)=>assert.equal(new Set([picture,b[i],c[i]]).size,i===own?3:1,kind+' '+plain.cues[i].effect));
  }
});

// An independent look at the approved drawing went over the seeds up to 512. The limits
// tests/plasma-arcs-look.test.mjs holds are those of its own 47 seeds, and a few frames
// of others lie outside. The drawing was approved unchanged, so they stand here with their numbers.
test('what is known to be left is as it was: a ring, arcs that nearly close, and frames with less light than the original',()=>{
  const frames=measure([222,428,44,35]),row=(seed,key,list)=>forms.map((_,k)=>list.map(n=>frames.find(f=>f.seed===seed&&f.n===n).of[k][key]));
  // Original, first drawing, this one. The ring of seed 222 is smaller than theirs, and stays for three frames.
  assert.deepEqual(row(222,'ring',[0,1,2,3,4,5]),[[84,80,140,140,51,0],[66,79,76,135,20,0],[0,12,35,72,0,0]]);
  assert.deepEqual(row(222,'widest',[3])[2],[72]);
  // No ring, but one if a gap of a cell or two is taken as closed.
  assert.deepEqual(row(428,'ring',[0,1,2,3,4,5])[2],[0,0,0,0,0,0]);
  assert.deepEqual(row(428,'near',[0,1,2,3,4,5]),[[66,66,14,26,0,76],[29,51,47,51,47,67],[315,329,323,0,324,45]]);
  assert.deepEqual([row(44,'ring',[5]),row(44,'near',[5])],[[[0],[0],[0]],[[32],[6],[236]]]);
  // qa/plasma-arcs-browser.py asks 94 to 106 in a hundred of the light of the original, of the frames
  // it looks at. These two are none of them. The first drawing has as little there.
  const light=row(35,'light',[11,19]);
  assert.deepEqual(light,[[57164,7743],[51487,6792],[51030,6974]]);
  assert.deepEqual(light.slice(1).map(list=>list.map((v,i)=>(100*v/light[0][i]).toFixed(1))),[['90.1','87.7'],['89.3','90.1']]);
});

test('a file of the twelve layers is not the complete effect cell by cell, in the original either, and the bundle of the library adds nothing',()=>{
  const [was,...both]=forms.map(form=>apart(35,form,'file')),fresh=both.map(({cells})=>[...cells.keys()].filter(at=>!was.cells.has(at)).length);
  assert.deepEqual([was,...both].map(({cells})=>cells.size),[2904,2911,2920]);
  assert.deepEqual(fresh,[47,66]);
  const [plain,now]=['original','candidate'].map(form=>apart(35,form));
  assert.deepEqual([[...now.cells.keys()].filter(at=>!plain.cells.has(at)),plain.light,now.light],[[],0,0]);
});

test('the page tells how to choose it with the names of the lists, and that the first drawing is in none',()=>{
  assert.equal(choosing(effects.plasma,'방전'),'VFX 제작의 기존 재료에서 플라스마 폭발의 ‘호’를 추가하고 속성의 그림 버전에서 ‘서로 갈라져 뻗는 방전’을 고릅니다. 완성 효과 ‘Plasma explosion’에도 같은 이름이 있습니다. 새로 추가하면 확정한 버전으로 시작합니다. 바뀌는 재료는 방전 하나입니다.');
  assert.throws(()=>choosing(earlier.plasma));
  const [code,page]=['compare.js','compare.html'].map(name=>readFileSync(new URL('../tools/plasma-arcs/'+name,import.meta.url),'utf8'));
  assert.ok(code.includes('은 확정하지 않아 목록에 없고')&&!/새 후보|검토 중/.test(code)&&/id="state" hidden/.test(page)&&page.includes('첫 검토판 · 확정하지 않음'));
});
