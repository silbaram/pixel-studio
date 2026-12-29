// What a newly added effect or material starts with, for all 244 effects, and what must not become
// a default: a drawing under review, a drawing nobody has confirmed, and the drawing from before
// there were versions. The table is written down by hand in docs/DEFAULT-VERSIONS.csv.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {upstreamInventory} from '../src/effects/upstream-inventory.js';
import {upstreamEffects} from '../src/effects/upstream-options.js';
import {approvedSeries} from '../src/effects/material-parts/approved-series.js';
import {createDefaultCue,createGuidedCue,parseGuidedDocument,serializeGuidedDocument,validateGuidedDocument} from '../src/core/guided-authoring.js';
import {createBundlePlayer,newBundle,newMaterialLayer,normalizeBundle,readBundle} from '../src/effects/material-parts/bundle.js';
import {getMaterial,materialCatalog} from '../src/effects/material-parts/catalog.js';
import {materialSources} from '../src/effects/material-parts/index.js';
import {defaultEdition,materialOnly,representatives,settledA} from '../src/effects/material-parts/defaults.js';
import {draftsFor,editionsFor} from '../src/effects/material-parts/editions.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {materials} from '../src/effects/stage-materials.js';
import {REDRAWN} from '../src/effects/basic-materials/edition.js';
import {addEffect,createEasyDocument,replaceEffect} from '../studio/easy/easy-model.js';
import {createLayerDocument} from '../studio/easy/layer-model.js';
import {changeMaterialVariant,placeMaterialBundle} from '../studio/easy/library-model.js';
import {pickMaterial,pickWhole,wholeEffects} from '../studio/materials/revisions.js';
import {variantGroups} from '../studio/materials/variant-groups.js';
import {trials} from '../tools/remake-69/catalog.js';

const sourceOf=effect=>effect.upstream.path.slice('src/fx/'.length,-3);
const whole=new Map(upstreamEffects.map(e=>[sourceOf(e),e.id]));
const rows=readFileSync(new URL('../docs/DEFAULT-VERSIONS.csv',import.meta.url),'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/).slice(1).map(line=>{
  const [source,,rule,version,others]=line.split(',');
  return {source,rule,version,others:others?others.split(' '):[]};
});

test('all 244 effects are in the table once, and the rule gives what the table says',()=>{
  assert.equal(upstreamInventory.length,244);
  assert.deepEqual(rows.map(r=>r.source).sort(),upstreamInventory.map(e=>e.id).sort());
  const count={};
  for(const {source,rule,version,others} of rows){
    count[rule]=(count[rule]??0)+1;
    const id=whole.get(source);
    if(rule==='재료'){
      assert.ok(!id&&materialOnly.includes(source),source);
      const parts=materialSources.find(s=>s.id===source).parts.map(p=>source+'#'+p.key);
      const redrawn=parts.filter(defaultEdition).map(p=>p.split('#')[1]+':'+defaultEdition(p));
      assert.deepEqual(version.split(' '),redrawn,source);
      continue;
    }
    assert.equal(defaultEdition(id),version,source);
    assert.deepEqual([version,...others].sort(),editionsFor(id).map(e=>e.id).sort(),source);
    assert.equal(rule,settledA.has(id)?'A 확정':others.length?'대표 확정':'유일 확정',source);
  }
  assert.deepEqual(count,{'A 확정':12,'대표 확정':19,'유일 확정':203,'재료':10});
});
test('nothing under review, unconfirmed or original is a default',()=>{
  const all=[...whole.values(),...materialCatalog.map(p=>p.id)];
  let redrawn=0;
  for(const id of all){
    const version=defaultEdition(id),confirmed=editionsFor(id).map(e=>e.id);
    assert.equal(version===undefined,!confirmed.length,id);
    if(!version)continue;
    if(id.includes('#'))redrawn++;
    assert.ok(confirmed.includes(version),id+' '+version);
    assert.ok(!draftsFor(id).some(e=>e.id===version),id+' '+version);
  }
  for(const id of whole.values())assert.ok(defaultEdition(id),id+' would start with the original');
  assert.equal(redrawn,91);
  // A row for something with one version, or none, would only hide a later mistake.
  for(const [id,version] of [...settledA,...representatives]){
    assert.ok(all.includes(id),id);
    assert.ok(editionsFor(id).length>1&&editionsFor(id).some(e=>e.id===version),id);
  }
  for(const id of settledA.keys())assert.equal(approvedSeries.filter(r=>r.effect===id).at(-1).id,settledA.get(id));
  // Three effects have a new drawing that nobody has confirmed. They start with the one that is.
  assert.deepEqual([...trials.keys()].sort(),['returning-blood','rising-seam','twisted-beam']);
  for(const version of trials.keys()){
    const {effect}=approvedSeries.find(r=>r.id===version);
    assert.equal(defaultEdition(effect),version);
    assert.deepEqual(editionsFor(effect).map(e=>e.id),[version]);
  }
  assert.equal(defaultEdition('no-such-effect'),undefined);
  // The basic materials are redrawn as well, all twelve: see basic-materials.test.mjs.
  for(const id of [...materials.map(m=>m.id),'fireball','flash','embers','smoke'])assert.equal(defaultEdition(id),REDRAWN,id);
});
test('the materials of a whole effect start with the versions the whole effect is made with, where it is made of them',()=>{
  const named={'fire/flame-pillar#sim-smoke':'lifted-soot-dust','explosions/small-explosion#sim-smoke':'curling-smoke-4','explosions/smoke-bomb#pixels':'rolling-lumps-2','explosions/smoke-bomb#sim-vapour':'rolling-lumps-2'};
  assert.deepEqual(materialCatalog.filter(p=>editionsFor(p.id).length>1).map(p=>p.id).sort(),Object.keys(named).sort());
  for(const [id,version] of Object.entries(named))assert.equal(defaultEdition(id),version);
});
test('no editor makes a bare cue where a person adds, previews or resets an effect',()=>{
  // A ring that replaces a part is compared with the drawing it was checked against. The usual values of a layer without a version
  // are those of the drawing it has.
  const allowed={
    'studio/easy/easy-editor.js':['applyRingPreset(createGuidedCue(cue.effect)',"(cue.options.edition===REDRAWN?createDefaultCue:createGuidedCue)(cue.effect)"],
    'studio/easy/library-model.js':['const cue=createGuidedCue(partEffectId(p)'],
    'studio/easy/material-conversion.js':['const defaults=createGuidedCue(','cue.options=createGuidedCue(','const original=createGuidedCue('],
    'studio/easy/material-editor.js':['const cue=createGuidedCue(spec.id)'],
    'studio/materials/preset-library.js':['const cue=createGuidedCue(item.effect)'],
    'studio/advanced/material-groups.js':['const cue=partCue('],
    'studio/materials/revisions.js':['const layer=newMaterialLayer(id)']
  };
  const files=readdirSync(new URL('../studio/',import.meta.url),{recursive:true}).filter(f=>f.endsWith('.js')).map(f=>'studio/'+f.replaceAll('\\','/'));
  const seen=[];
  for(const file of files){
    let text=readFileSync(new URL('../'+file,import.meta.url),'utf8').replace(/^import .*$/gm,'');
    for(const use of allowed[file]??[]){assert.ok(text.includes(use),file+' '+use);text=text.replace(use,'');}
    if(/\b(createGuidedCue|partCue|newMaterialLayer)\(/.test(text))seen.push(file);
  }
  assert.deepEqual(seen,[]);
});

const one=id=>upstreamEffects.find(e=>e.id===id);
test('adding, swapping and resetting give the default, and the choice is kept in a saved file',()=>{
  for(const effect of upstreamEffects){
    const {document:doc,cueId}=addEffect(createLayerDocument(),effect.id,'impact');
    const cue=doc.cues.find(c=>c.id===cueId);
    assert.equal(cue.options.edition,defaultEdition(effect.id),effect.id);
    const bare=createGuidedCue(effect.id,cue.id);
    assert.equal(Object.hasOwn(bare.options,'edition'),false);
    // Only the version is new. Everything a person can set starts where it did.
    assert.deepEqual({...cue.options,edition:undefined},{...bare.options,edition:undefined});
    assert.equal(cue.duration,bare.duration);
    const again=parseGuidedDocument(serializeGuidedDocument(doc));
    assert.deepEqual(again,JSON.parse(JSON.stringify(doc)));
  }
  const before=createEasyDocument(),id=before.cues[0].id;
  assert.equal(before.cues[0].options.edition,defaultEdition('pixelfx-fireball'));
  const swapped=replaceEffect(before,id,'pixelfx-moves-rocket-launcher').document;
  assert.equal(swapped.cues[0].options.edition,'piercing-blast');
  assert.deepEqual(before.cues[0].options.edition,defaultEdition('pixelfx-fireball'),'the document before it can still be undone to');
  assert.ok(one('pixelfx-moves-rocket-launcher'));
});
test('a work saved without a version, or with another one, is not changed',()=>{
  const old={...createLayerDocument(),id:'old-work',cues:['pixelfx-explosions-grenade','pixelfx-moves-sword-combo','extracted-nuke-sim-smoke'].map((e,i)=>{
    const cue=createGuidedCue(e,'cue-'+i);
    return {...cue,phase:'impact',trigger:'contact',attachment:'snapshot'};
  })};
  validateGuidedDocument(old);
  const back=parseGuidedDocument(serializeGuidedDocument(old));
  assert.ok(back.cues.every(c=>!Object.hasOwn(c.options,'edition')));
  back.cues[0].options.edition='burst-smoke';
  assert.equal(parseGuidedDocument(serializeGuidedDocument(back)).cues[0].options.edition,'burst-smoke');
  // Adding to it leaves the older layers alone.
  const {document:more}=addEffect(back,'pixelfx-moves-sword-combo','impact');
  assert.deepEqual(more.cues.slice(0,3),back.cues);
  assert.equal(more.cues[3].options.edition,'blazing-finish');

  const bundle={...newBundle(),name:'예전 묶음',layers:[newMaterialLayer('explosions/nuke#sim-smoke')]};
  assert.equal(Object.hasOwn(normalizeBundle(JSON.parse(JSON.stringify(bundle))).layers[0],'edition'),false);
  const {document:placed}=placeMaterialBundle(createLayerDocument(),bundle,{type:'add',stage:'impact'});
  assert.equal(Object.hasOwn(placed.cues[0].options,'edition'),false);
  const picked=readBundle({schema:'pixel-studio/material-selection@1',source:'explosions/nuke',commit:bundle.commit,parts:['sim-smoke'],overlay:null});
  assert.equal(Object.hasOwn(picked.layers[0],'edition'),false,'a selection file from before');
});
test('a material has the same versions and the same default under both of its names',()=>{
  // The list of versions in the editor asks with the name the material has on the stage.
  for(const part of materialCatalog){
    const stage=partEffectId(part);
    assert.deepEqual(editionsFor(stage).map(e=>e.id),editionsFor(part.id).map(e=>e.id),stage);
    assert.equal(defaultEdition(stage),defaultEdition(part.id),stage);
  }
});
test('materials start with their confirmed version, also when one is swapped for another of its kind',()=>{
  for(const part of materialCatalog){
    const layer=pickMaterial(part.id);
    assert.equal(layer.edition,defaultEdition(part.id),part.id);
    assert.deepEqual({...layer,edition:undefined},{...newMaterialLayer(part.id),edition:undefined},part.id);
    assert.equal(createDefaultCue(partEffectId(part)).options.edition,defaultEdition(part.id));
  }
  const {document:doc,cueId}=placeMaterialBundle(createLayerDocument(),{...newBundle(),layers:[pickMaterial('ice/ice-lance#wake')]},{type:'add',stage:'impact'});
  const group=variantGroups.find(ids=>ids.includes('ice/ice-lance#wake')),other=group.find(id=>id!=='ice/ice-lance#wake');
  const there=changeMaterialVariant(doc,cueId,getMaterial(other));
  assert.equal(there.cues[0].options.edition,defaultEdition(other));
  assert.equal(changeMaterialVariant(there,cueId,getMaterial('ice/ice-lance#wake')).cues[0].options.edition,'torn-wake');
});
test('the ten effects without a whole one of their own are put together from all their materials',()=>{
  assert.deepEqual(materialSources.map(s=>s.id).filter(id=>!whole.has(id)).sort(),[...materialOnly].sort());
  const bundles=wholeEffects();
  assert.equal(bundles.length,10);
  for(const [i,bundle] of bundles.entries()){
    const source=materialSources.find(s=>s.id===materialOnly[i]);
    assert.equal(bundle.name,source.title);
    assert.equal(bundle.timing,'original');
    assert.deepEqual(bundle.layers.map(l=>l.id),source.parts.map(p=>source.id+'#'+p.key));
    assert.ok(bundle.layers.every(l=>l.delay===0&&!l.hidden));
    assert.ok(bundle.layers.some(l=>l.edition));
    // The layers nobody redrew draw exactly what they drew before.
    const untouched=structuredClone(bundle),bare=structuredClone(bundle);
    for(const layer of untouched.layers)layer.hidden=!!layer.edition;
    for(const layer of bare.layers){layer.hidden=!!layer.edition;delete layer.edition;}
    const a=createBundlePlayer(untouched),b=createBundlePlayer(bare);
    assert.equal(a.frames,b.frames);
    for(let k=0;k<4;k++){
      const at=Math.floor((k+.5)*a.frames/4),x=a.render(at),y=b.render(at);
      assert.ok(Buffer.from(x.color.buffer).equals(Buffer.from(y.color.buffer)),source.id+' '+at);
      assert.ok(Buffer.from(x.light.buffer).equals(Buffer.from(y.light.buffer)),source.id+' '+at);
    }
  }
  assert.throws(()=>pickWhole('no/effect'));
  // Every one but the largest fits the sixteen layers of a work.
  for(const bundle of bundles){
    const place=()=>placeMaterialBundle(createLayerDocument(),bundle,{type:'add',stage:'impact'}).document;
    if(bundle.layers.length>16)assert.throws(place,/최대 16개/);
    else assert.deepEqual(place().cues.map(c=>c.options.edition),bundle.layers.map(l=>l.edition));
  }
  assert.deepEqual(bundles.filter(b=>b.layers.length>16).map(b=>b.name),['대폭발']);
});
