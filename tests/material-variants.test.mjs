import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getMaterial,materialCatalog} from '../src/effects/material-parts/catalog.js';
import {newBundle,newMaterialLayer,readBundle} from '../src/effects/material-parts/bundle.js';
import {partEffectId,nativePlacement} from '../src/effects/material-parts/stage.js';
import {parseGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {variantGroups} from '../studio/materials/variant-groups.js';
import {baseOf,variantsOf,searchMaterialGroups,switchBundleVariant} from '../studio/materials/variants.js';
import {changeMaterialVariant,placeMaterialBundle} from '../studio/easy/library-model.js';
import {createLayerDocument} from '../studio/easy/layer-model.js';
import {createEasyDocument} from '../studio/easy/easy-model.js';
import {materialGroups} from '../studio/advanced/material-groups.js';

const body=getMaterial('fire/fireball#body'),jet=getMaterial('projectiles/rocket#jet');
const bundle=(...parts)=>({...newBundle(),layers:parts.map(p=>newMaterialLayer(p.id))});

test('every concrete ID is reachable exactly once through a same-role card',()=>{
  assert.equal(variantGroups.length,107);
  assert.equal(variantGroups.flat().length,413);
  assert.equal(new Set(variantGroups.flat()).size,413);
  const {items,matches}=searchMaterialGroups();
  assert.equal(matches.length,1890);
  assert.equal(items.length,1584);
  assert.equal(items.filter(p=>variantsOf(p).length===1).length,1477);
  assert.deepEqual(items.flatMap(p=>variantsOf(p).map(o=>o.id)).sort(),materialCatalog.map(p=>p.id).sort());
  for(const p of items){
    assert.equal(p,baseOf(p));
    for(const option of variantsOf(p)){
      assert.equal(baseOf(option),p);
      assert.equal(option.role,p.role);
    }
  }
});

test('search, source, deep links and favorites use matching concrete options',()=>{
  for(const id of variantGroups.flat()){
    const result=searchMaterialGroups({search:id},id);
    assert.ok(result.items.includes(getMaterial(id)),id);
  }
  assert.equal(baseOf(jet),body);
  assert.ok(searchMaterialGroups({search:'추진 비행'}).items.includes(jet));
  assert.ok(searchMaterialGroups({category:jet.category}).items.includes(jet));
  assert.ok(searchMaterialGroups({source:jet.source}).items.includes(jet));
  assert.ok(searchMaterialGroups({},jet.id).items.includes(jet));
  assert.deepEqual(searchMaterialGroups({favorites:new Set([jet.id])}).items,[jet]);
  const both=searchMaterialGroups({favorites:new Set([body.id,jet.id])});
  assert.deepEqual(both.items,[body]);
  assert.equal(both.matches.length,2);
  assert.deepEqual(searchMaterialGroups({search:'불꽃 본체',favorites:new Set([jet.id])}).items,[]);
});

test('concrete options can coexist and transfers never collapse layers or leak settings',()=>{
  const other=getMaterial('fire/fireball#tail'),both=bundle(body,jet,other);
  both.layers[0].quality.strength=42;
  const copy=structuredClone(both);
  assert.throws(()=>switchBundleVariant(both.layers,0,jet),/이미/);
  assert.throws(()=>switchBundleVariant(both.layers,0,other),/같은/);
  assert.deepEqual(both,copy);
  const restored=readBundle(JSON.parse(JSON.stringify(both)));
  assert.deepEqual(restored.layers,both.layers);
  const {inputs}=materialGroups(null,restored,true);
  assert.deepEqual(inputs.map(g=>g.project.provenance.material),[body.id,jet.id,other.id]);
  restored.layers.splice(1,1);
  Object.assign(restored.layers[0],{hidden:true,delay:12});
  switchBundleVariant(restored.layers,0,jet);
  assert.deepEqual(restored.layers[0],{id:jet.id,hidden:true,delay:12});
  switchBundleVariant(restored.layers,0,body);
  assert.equal(restored.layers[0].quality.strength,100);
});

test('a layer or skill keeps its timing, transforms and common controls during an option change',()=>{
  for(const layers of [false,true]){
    const input=layers?createLayerDocument():{...createEasyDocument(),cues:[]};
    const doc=placeMaterialBundle(input,bundle(body),layers?{type:'new'}:{type:'add',stage:'travel'}).document;
    const cue=doc.cues[0];
    Object.assign(cue,{delay:.2,offsetX:7});
    Object.assign(cue.placement,{scale:1.4,rotation:30});
    Object.assign(cue.options,{color:'#6baa37',speed:1.5,opacity:.55,seed:73,timing:'original'});
    const before=structuredClone(doc);
    const next=changeMaterialVariant(doc,cue.id,jet);
    const row=next.cues[0];
    assert.deepEqual(doc,before);
    assert.equal(row.effect,partEffectId(jet));
    assert.equal(row.options.quality,undefined);
    assert.equal(row.placement.pivotX,nativePlacement(jet).pivotX);
    assert.equal(row.placement.scale,1.4);
    assert.equal(row.placement.rotation,30);
    for(const k of ['id','delay','duration','offsetX','trigger','untilEnd','cycle'])assert.equal(row[k],cue[k]);
    for(const k of ['color','speed','opacity','seed','repeat','timing'])assert.equal(row.options[k],cue.options[k]);
    assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(next)),next);
    assert.throws(()=>changeMaterialVariant(doc,cue.id,getMaterial('fire/fireball#tail')),/같은/);
  }
});
