// The eleven that were picked out of the second bundle of the ice and the first ones of the water, the
// wind, the earth, the magic and the energy, when they were approved. What was approved is written down
// here by hand from the request, not read from the lists or the pages: these single drawings and no
// other, and none of the versions that put one beside another layer. The fixture holds the work files
// of the comparison pages as they were taken while all of it was under review, with two layers of a
// file as well, the bundles of the library, what they drew, and every packaged text of that time.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {alone,four,picks,remakeIds} from './fire-drafts.mjs';
import {catalog,compileGuidedDocument,createGuidedCue,parseGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {createBundlePlayer,newMaterialLayer} from '../src/effects/material-parts/bundle.js';
import {materialCatalog} from '../src/effects/material-parts/catalog.js';
import {draftsFor,editionSource,editionsFor,setEdition} from '../src/effects/material-parts/editions.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {choosing,leftName,offered} from '../tools/impact-smoke/words.js';

// Its page, its name in the list, its layer, and the complete effect if there is one.
const approved={
  'torn-wake':['ice-batch-2/wake','갈래로 찢겨 흐르는 서리','ice/ice-lance#wake','pixelfx-ice-ice-lance'],
  'curled-chill':['ice-batch-2/mist','말려 떨어지는 냉기','ice/ice-lance#mist','pixelfx-ice-ice-lance'],
  'foot-chill':['ice-batch-2/freeze','발치로 깔리는 냉기','ice/freeze#sim-vapour'],
  'hollow-wave':['water-batch-1/wave','속이 파여 말리는 파도','water/wave-crash#body','pixelfx-water-wave-crash'],
  'frayed-stream':['water-batch-1/stream','끝이 갈라지는 물줄기','water/water-jet#pixels','pixelfx-water-water-jet'],
  'floor-eddy':['wind-batch-1/eddy','발밑을 쓸고 도는 바람','nature/leaf-storm#swirl','pixelfx-nature-leaf-storm'],
  'long-gusts':['wind-batch-1/gusts','끊기지 않고 감기는 바람 띠','ice/blizzard-vortex#streaks','pixelfx-ice-blizzard-vortex'],
  'slam-cracks':['earth-batch-1/cracks','한가운데서 갈라지는 지면','impacts/ground-slam#line','pixelfx-impacts-ground-slam'],
  'landing-cracks':['earth-batch-1/landing','발밑에서 갈라지는 지면','impacts/heavy-landing#line','pixelfx-impacts-heavy-landing'],
  'orbit-trails':['magic-batch-1/orbits','꼬리를 끄는 궤도','arcane/arcane-orb#ring','pixelfx-arcane-orb'],
  'bent-shell':['energy-batch-1/shell','눌려 휘는 방어막','impacts/shield-block#dome','pixelfx-impacts-shield-block']
};
// What else there is in these bundles: sixteen single drawings and the four versions of a complete
// effect with two. In two of those one or both of the drawings are approved, and the version is not.
// Four more were approved since, which tests/four-approved.test.mjs holds. Of two of them the layer is
// still here, in its two places.
const waiting={
  'slab-edges':3,'torn-foam':3,'surging-column':3,'necked-jet':3,'swept-skirt':3,'coiled-cloud':3,'slam-stones':3,'crumbling-clods':3,'spike-rubble':3,'heaved-slabs':3,
  'pointed-bolt':3,'torn-pulse':2,'floor-surge':3,'folded-void':3,'wound-disc':3,'risen-veil':2,
  'torn-wake-curled-chill':1,'cube-chips-slab-edges':1,'swept-skirt-coiled-cloud':1,'swept-mist-long-gusts':1
};
// The lists of the complete effects that offer one of them, in order. The first two were there before.
const lists={
  'pixelfx-impacts-ground-slam':['rolling-front','slam-cracks','golden-impact'],'pixelfx-impacts-heavy-landing':['stamped-dust','landing-cracks'],'pixelfx-ice-blizzard-vortex':['swept-mist','long-gusts'],
  'pixelfx-ice-ice-lance':['torn-wake','curled-chill'],'pixelfx-water-wave-crash':['hollow-wave','hollow-wave-torn-foam'],'pixelfx-water-water-jet':['frayed-stream'],'pixelfx-nature-leaf-storm':['floor-eddy'],
  'pixelfx-arcane-orb':['orbit-trails'],'pixelfx-impacts-shield-block':['bent-shell']
};
const names=Object.keys(approved),ids=[...new Set([...catalog.effects.map(e=>e.id),...materialCatalog.flatMap(p=>[p.id,partEffectId(p)])])];
const part=layer=>partEffectId(materialCatalog.find(p=>p.id===layer)),places=([,,layer,whole])=>[layer,part(layer),...whole?[whole]:[]].sort();
const holders=(find,version)=>ids.filter(id=>find(id).some(e=>e.id===version)).sort();
const {files,bundles,texts}=JSON.parse(readFileSync(new URL('fixtures/picks-approved.json',import.meta.url)));
const pages={};
for(const [page,word] of [['ice-batch-2','ice'],['water-batch-1','water'],['wind-batch-1','wind'],['earth-batch-1','earth'],['magic-batch-1','magic'],['energy-batch-1','energy']]){
  const drawings=await import('../tools/'+page+'/drawings.js'),review=await import('../tools/'+page+'/review.js');
  pages[page]={effects:drawings.effects,bundle:drawings[word+'Bundle'],layers:drawings.layersDocument,work:review[word+'Document'],file:review[word+'File']};
}
const at=key=>{const [page,name]=key.split('/');return {...pages[page],name,effect:pages[page].effects[name]};};
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength),versions=saved=>saved.cues.map(cue=>cue.options.edition).filter(Boolean),saved=doc=>JSON.parse(serializeGuidedDocument(doc));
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

test('the eleven are offered for their own layer and complete effect alone, as the hundred and sixth to the hundred and sixteenth, and nothing has one unasked',()=>{
  assert.equal(names.length,11);
  assert.deepEqual(picks,names);
  for(const [version,entry] of Object.entries(approved)){
    const [page,label]=entry,{effect}=at(page);
    assert.deepEqual([holders(editionsFor,version),holders(draftsFor,version)],[places(entry),[]],version);
    for(const id of places(entry)){
      const found=editionsFor(id).filter(e=>e.id===version);
      assert.deepEqual(found.map(e=>e.label),[label],id);
      assert.ok(found[0].hint&&!/검토|선택판|추천|확정|후보|보완/.test(found[0].hint),id);
      // A layer has this one version and no other, and the original is what is there without asking.
      if(!lists[id])assert.deepEqual([...editionsFor(id),...draftsFor(id)].map(e=>e.id),[version],id);
      assert.ok(!('edition' in (id.includes('#')?newMaterialLayer(id):createGuidedCue(id).options)),id);
    }
    assert.deepEqual([effect.edition,effect.title,effect.confirmed],[version,label,true],version);
  }
  for(const [id,list] of Object.entries(lists))assert.deepEqual(editionsFor(id).map(e=>e.id),list,id);
  assert.ok(!ids.includes('pixelfx-ice-freeze'));
  assert.equal(new Set(ids.flatMap(id=>editionsFor(id)).map(e=>e.id).filter(id=>!Object.hasOwn(four,id)&&!remakeIds.includes(id))).size,116);
});

test('the sixteen other drawings and the four versions with two are in no list, and still open',()=>{
  assert.equal(Object.keys(waiting).length,20);
  for(const [version,count] of Object.entries(waiting)){
    const where=holders(draftsFor,version);
    assert.deepEqual([holders(editionsFor,version).length,where.length],[alone.includes(version)?1:0,count],version);
    for(const id of where)assert.ok(draftsFor(id).find(e=>e.id===version).label.endsWith(' · 검토 중'),id);
  }
  // Nothing on the pages is called confirmed but the eleven, by themselves or beside a layer that is,
  // and the four that came after.
  const said=Object.entries(pages).flatMap(([page,{effects}])=>Object.entries(effects).map(([name,e])=>[page+'/'+name,e]));
  assert.deepEqual(said.filter(([,e])=>e.confirmed).map(([key])=>key).sort(),[...Object.values(approved).map(([page])=>page),'ice-batch-2/cuts','earth-batch-1/landed','water-batch-1/both','magic-batch-1/strands','magic-batch-1/pulse','energy-batch-1/veil'].sort());
  // Both layers of these can be chosen and the complete effect with both cannot.
  assert.deepEqual(said.filter(([,e])=>e.apart).map(([key,e])=>[key,e.edition,e.whole.candidate,offered(e,'smoke'),offered(e,'whole')]),
    [['ice-batch-2/lance','curled-chill','torn-wake-curled-chill',true,false],['wind-batch-1/snow','long-gusts','swept-mist-long-gusts',true,false]]);
  for(const [key,e] of said)if(!e.kept)assert.equal(offered(e,'smoke'),names.includes(e.edition)||four[e.edition]===true,key);
});

test('a file taken while they were under review opens as it was saved, with the same picture and under the same name',()=>{
  assert.equal(Object.keys(files).length,59);
  for(const [key,{file,saved:was,drawn:expected}] of Object.entries(files)){
    const [page,name,kind,form]=key.split('/'),doc=opened(key),{work,file:called,layers,effect}=at(page+'/'+name),[seed]=effect.seeds;
    assert.deepEqual(saved(doc),was,key);
    assert.deepEqual(pictures(doc),expected,key);
    // The page gives the same file under the same name. Only its title is another one: a drawing that
    // is confirmed is called by its name, and one that is not, and both together, are still a draft.
    const {id,name:title}=was,now=saved(kind==='layers'?layers(name,seed,form):work(name,kind,seed,form));
    assert.deepEqual({...now,id,name:title},was,key);
    if(kind==='layers')continue;
    assert.equal(called(name,kind,seed,form),file,key);
    if(form==='original')continue;
    assert.match(title,/ · 검토 중인 그림$/,key);
    assert.ok(now.name.endsWith(' · '+(offered(effect,kind)?effect.title:'검토 중인 그림')),now.name);
  }
});

test('the bundle of the library draws what it drew, played by its own frames and in the time of the original',()=>{
  assert.equal(Object.keys(bundles).length,2*11);
  for(const [key,expected] of Object.entries(bundles)){
    const [page,name,seed,timing]=key.split(' '),player=createBundlePlayer({...at(page+'/'+name).bundle(name,Number(seed),'candidate'),timing});
    assert.equal(player.frames+' '+print(player.view.w,player.view.h,function*(){for(let n=0;n<player.frames;n++)yield player.render(n);}()),expected,key);
  }
});

test('one chosen in the list is the one that was looked at, and taking it back is the original',()=>{
  for(const [version,[page,,layer,whole]] of Object.entries(approved))for(const kind of ['smoke','whole']){
    const [plain,now]=['original','candidate'].map(form=>opened([page,kind,form].join('/'))),made=structuredClone(plain),said=page+' '+kind;
    // Where there is no complete effect the whole is a file of all layers, and only that one is chosen.
    const cue=made.cues.find(c=>c.effect===(kind==='whole'&&whole?whole:part(layer)));
    setEdition(cue.options,editionsFor(cue.effect).find(e=>e.id===version).id);
    assert.deepEqual(made.cues,now.cues,said);
    const again=parseGuidedDocument(serializeGuidedDocument(made));
    assert.deepEqual(again,made,said);
    setEdition(again.cues.find(c=>c.options.edition).options,undefined);
    assert.deepEqual(again.cues,plain.cues,said);
    assert.notDeepEqual(files[[page,kind,'original'].join('/')].drawn,files[[page,kind,'candidate'].join('/')].drawn,said);
  }
});

test('two layers of one effect are chosen by themselves, taken back by themselves, and neither changes the other',()=>{
  // The file, and in it the layers that have a version, in the order in which they are taken back here.
  const two={'ice-batch-2/lance/layers/candidate':['torn-wake','curled-chill'],'ice-batch-2/cuts/whole/candidate':['cut-edges','foot-chill'],'wind-batch-1/snow/layers/candidate':['swept-mist','long-gusts'],
    'earth-batch-1/landed/whole/candidate':['stamped-dust','landing-cracks'],'earth-batch-1/slam/whole/original':['rolling-front','slam-cracks']};
  for(const [key,pair] of Object.entries(two)){
    const doc=opened(key),{drawn:both}=files[key],plain=structuredClone(doc),ends=[];
    for(const cue of plain.cues)setEdition(cue.options,undefined);
    const original=pictures(plain);
    for(const first of pair){
      const made=structuredClone(doc),index=version=>doc.cues.findIndex(c=>c.options.edition===version),[here,other]=[first,pair.find(v=>v!==first)].map(index);
      assert.ok(here>=0&&other>=0&&here!==other,key);
      assert.ok(editionsFor(doc.cues[here].effect).some(e=>e.id===first),key+' '+first);
      setEdition(made.cues[here].options,undefined);
      const left=pictures(parseGuidedDocument(serializeGuidedDocument(made)));
      assert.deepEqual(left,both.map((p,i)=>i===here?original[i]:p),key+' without '+first);
      assert.ok(left[here]!==both[here]&&left[other]!==original[other],key+' '+first);
      // And chosen again from the list it is the file as it was.
      setEdition(made.cues[here].options,first);
      assert.deepEqual(made.cues,doc.cues,key);
      ends.push(left.join());
    }
    assert.notEqual(...ends);
  }
});

test('every packaged text of that time is the same',()=>{
  const now=Object.fromEntries(upstreamBundles.flatMap(({id,source})=>[...editionsFor(id),...draftsFor(id)].map(({id:version})=>[id+' '+version,createHash('sha256').update(editionSource(id,source,version)).digest('hex').slice(0,24)])));
  assert.equal(Object.keys(texts).length,142);
  assert.deepEqual(Object.fromEntries(Object.keys(texts).map(key=>[key,now[key]])),texts);
});

test('the pages tell how to choose each with the names of the lists, and that the complete effect with two is in none',()=>{
  for(const [version,[page,label,,whole]] of Object.entries(approved)){
    const {effect}=at(page),said=choosing(effect,effect.noun);
    assert.ok(said.startsWith('VFX 제작의 기존 재료에서 '+effect.name+'의 ‘')&&said.includes('그림 버전에서 ‘'+label+'’')&&said.includes('새로 추가하면 확정한 버전으로 시작합니다. 바뀌는 재료는 '+effect.noun+' 하나입니다.'),said);
    assert.equal(said.includes('에도 같은 이름이 있습니다.'),!!whole,version);
  }
  assert.equal(choosing(at('ice-batch-2/wake').effect,'서리 잔상'),'VFX 제작의 기존 재료에서 얼음 창의 ‘서리 잔상’을 추가하고 속성의 그림 버전에서 ‘갈래로 찢겨 흐르는 서리’를 고릅니다. 완성 효과 ‘Ice lance’에도 같은 이름이 있습니다. 새로 추가하면 확정한 버전으로 시작합니다. 바뀌는 재료는 서리 잔상 하나입니다.');
  assert.equal(choosing(at('wind-batch-1/snow').effect,'바람 띠'),'VFX 제작의 기존 재료에서 눈보라 소용돌이의 ‘속도선’을 추가하고 속성의 그림 버전에서 ‘끊기지 않고 감기는 바람 띠’를 고릅니다. 완성 효과 ‘Blizzard vortex’에서는 둘 가운데 하나만 고를 수 있습니다. 둘을 함께 쓴 완성 효과는 목록에 없고 아래 전체 파일로 엽니다. 새로 추가하면 확정한 버전으로 시작합니다. 바뀌는 재료는 바람 띠 하나입니다.');
  // One that is under review is in no list, so there is no way to say how to choose it there.
  for(const [page,{effects}] of Object.entries(pages))for(const [name,effect] of Object.entries(effects))if(!effect.kept&&!names.includes(effect.edition)&&!effect.confirmed)assert.throws(()=>choosing(effect,effect.noun),page+'/'+name);
  assert.deepEqual(['ice-batch-2/lance','water-batch-1/both','earth-batch-1/slam','wind-batch-1/twister'].map(key=>leftName(at(key).effect,'whole')),['확정된 잔상','확정된 파도 몸통','확정된 먼지와 균열','흙먼지 검토판']);
});
