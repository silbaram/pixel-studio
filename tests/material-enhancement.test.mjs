import {readRevisions,saveRevision,revisionPrefix} from '../studio/materials/revisions.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {materialCatalog,getMaterial} from '../src/effects/material-parts/catalog.js';
import {materialSources} from '../src/effects/material-parts/index.js';
import {createBundlePlayer,newBundle,newMaterialLayer,normalizeBundle,readBundle} from '../src/effects/material-parts/bundle.js';
import {qualityVersion,qualityDescription,setQuality} from '../src/effects/material-parts/quality.js';
import {repairProfiles} from '../src/effects/material-parts/line-repairs.js';
import {contours} from '../src/effects/material-parts/contour-quality.js';
import {createCatalogCueProject,serializeGuidedDocument,parseGuidedDocument,validateGuidedDocument} from '../src/core/guided-authoring.js';
import {renderProject} from '../src/core/runtime.js';
import {materialGroups} from '../studio/advanced/material-groups.js';
import {placeMaterialBundle} from '../studio/easy/library-model.js';
import {changeLayer,createLayerDocument} from '../studio/easy/layer-model.js';
import {namedVfx,saveVfx,listVfx} from '../studio/easy/vfx-library.js';
import {saveSkill,readSkill} from '../studio/easy/skill-library.js';
import {saveBundle,loadShelf} from '../studio/materials/storage.js';
import {projectEntries,projectText,restoreProject} from '../studio/project.js';
import {expandAssembly} from '../studio/easy/assembly-vfx.js';
import {createEasyDocument} from '../studio/easy/easy-model.js';
import {prepareStage} from '../studio/combat/stage-playback.js';

const full={version:qualityVersion,strength:100};
const enhanced={version:qualityVersion,strength:82};
const parts=materialCatalog.filter(p=>qualityDescription(p.id));
const [body,tail,glow]=['body','tail','glow'].map(k=>'fire/fireball#'+k);
const bundle=(...ids)=>({...newBundle(),layers:ids.map(id=>({id,delay:0,hidden:false}))});
const place=b=>placeMaterialBundle(createLayerDocument(),b,{type:'new'}).document;
function equal(a,b){
  return ['color','light'].every(k=>Buffer.from(a[k].buffer).equals(Buffer.from(b[k].buffer)));
}

test('fresh picks use independent full-strength upgrades only for supported IDs',()=>{
  const fresh=materialCatalog.map(p=>newMaterialLayer(p.id));
  assert.equal(fresh.length,1890);
  assert.equal(fresh.filter(row=>row.quality).length,171);
  for(const row of fresh){
    const expected={id:row.id,delay:0,hidden:false};
    if(qualityDescription(row.id))expected.quality={version:'enhanced-v2',strength:100};
    // The one material that needs more room than its own frame.
    if(row.id==='projectiles/cannonball#cloud')expected.margin='full';
    assert.deepEqual(row,expected);
  }
  const first=newMaterialLayer(body),second=newMaterialLayer(body);
  first.quality.strength=37;
  assert.equal(second.quality.strength,100);
});

test('older bundles and skills upgrade missing and pilot settings without changing custom strengths',()=>{
  const b=bundle(body,tail,glow);
  b.layers[1].quality={version:'enhanced-v1',strength:45};
  b.layers[2].quality={...enhanced};
  const saved=JSON.stringify(b);
  const reopened=readBundle(JSON.parse(saved));
  reopened.layers.push(newMaterialLayer('arcane/rune-circle#line'));
  const doc=place(reopened);
  const expected=[full,{...full,strength:45},enhanced,full];
  assert.deepEqual(reopened.layers.map(l=>l.quality),expected);
  assert.deepEqual(doc.cues.map(c=>c.options.quality),expected);
  const old=structuredClone(doc);
  delete old.cues[0].options.quality;
  old.cues[1].options.quality.version='enhanced-v1';
  assert.deepEqual(parseGuidedDocument(JSON.stringify(old)),doc);
  assert.deepEqual(materialGroups(null,reopened,true).inputs.map(c=>c.project.params.settings.quality),expected);
  assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(doc)),doc);
  assert.equal(JSON.stringify(b),saved);
});

test('Only supported parts are upgraded. Unsupported IDs, versions, malformed options and strengths fail closed',()=>{
  const plain=bundle(body,tail);
  const legacy=place(plain);
  const before=JSON.stringify(legacy);
  assert.equal(JSON.stringify(parseGuidedDocument(serializeGuidedDocument(legacy))),before);
  assert.deepEqual(normalizeBundle(plain).layers.map(row=>row.quality),[full,full]);
  const unsupported='fire/fireball#surface';
  const bad=bundle(unsupported);
  assert.equal(normalizeBundle(bad).layers[0].quality,undefined);
  setQuality(bad.layers[0],enhanced);
  assert.throws(()=>normalizeBundle(bad),/개선판/);
  for(const q of [null,{},'original',{...enhanced,extra:1},{...enhanced,version:'unknown'},
    ...[-1,0,101,.5,'90',NaN].map(strength=>({...enhanced,strength}))]){
    const b=bundle(body);
    b.layers[0].quality=q;
    assert.throws(()=>readBundle(b),/개선판/);
    const d=structuredClone(legacy);
    d.cues[0].options.quality=q;
    assert.throws(()=>validateGuidedDocument(d),/개선판/);
  }
});

test('each Enhanced layer reproduces every native frame in the editor, including hidden intervals, glow and backwards seeks',()=>{
  assert.equal(parts.length,171);
  for(const p of parts){
    const b=bundle(p.id),original=createBundlePlayer(b);
    setQuality(b.layers[0],enhanced);
    const upgraded=createBundlePlayer(b);
    const cue=place(b).cues[0];
    const project=createCatalogCueProject(cue,1);
    assert.deepEqual(project.params.settings.quality,enhanced);
    for(let i=0;i<upgraded.frames;i++){
      const actual=upgraded.render(i),old=original.render(i);
      assert.ok(equal(actual,renderProject(project,i/30).frame),p.id+' frame '+i);
      if(i===(contours.get(p.id)?.frame??p.poster)-p.first)assert.ok(!equal(actual,old),p.id);
      // Line repairs have their own per-cell geometry checks in line-repairs.test.mjs.
      for(const pass of repairProfiles.has(p.id)?['light']:['color','light'])
        assert.ok(actual[pass].every((v,j)=>!v||old[pass][j]),p.id+' painted outside '+pass);
    }
    assert.ok(equal(upgraded.render(0),renderProject(project,0).frame));
    if(p.source==='fire/fireball'){
      assert.ok(equal(upgraded.render(0),renderProject({...project,duration:2},1.2).frame));
    }
  }
});

test('mixed source preserves native order, seed, timing, hidden flags and instance isolation',()=>{
  for(const source of ['fire/fireball','explosions/big-explosion']){
    const keys=materialSources.find(s=>s.id===source).parts.map(p=>source+'#'+p.key);
    const b=bundle(...keys);
    b.options={seed:5313,palette:['#311742','#ec4274','#fffcb6']};
    b.timing='original';
    const original=createBundlePlayer(b);
    const target=b.layers.find(row=>qualityDescription(row.id));
    setQuality(target,enhanced);
    const first=createBundlePlayer(b);
    b.layers.reverse();
    const reverse=createBundlePlayer(b);
    const at=getMaterial(target.id).poster;
    const expected=structuredClone(first.render(at));
    assert.ok(!equal(expected,original.render(at)));
    assert.ok(equal(reverse.render(at),expected));
    first.render(first.frames-1);
    assert.ok(equal(first.render(at),expected));
    target.hidden=true;
    const hidden=createBundlePlayer(b);
    setQuality(target,null);
    assert.ok(equal(hidden.render(at),createBundlePlayer(b).render(at)));
  }
});

test('mixed bundle round-trips through replacement, independent copies, storage, advanced groups and current defaults',()=>{
  const b=bundle(body,tail,glow);
  setQuality(b.layers[1],enhanced);
  b.layers[1].delay=4;
  const doc=place(readBundle(JSON.parse(JSON.stringify(b))));
  const saved=namedVfx(doc,'버전 확인');
  const {document:copy}=changeLayer(saved,saved.cues[1].id,'duplicate');
  copy.cues[2].options.quality.strength=54;
  assert.deepEqual(copy.cues.map(c=>c.options.quality?.strength),[100,82,54,100]);
  assert.deepEqual(saved.cues[1].options.quality,enhanced);
  assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(copy)),copy);
  const advanced=materialGroups(null,b,true);
  assert.deepEqual(advanced.inputs.map(c=>c.project.params.settings.quality),[full,enhanced,full]);
  const replace={type:'replace',cueId:doc.cues[1].id};
  const original=placeMaterialBundle(doc,bundle(body),replace).document;
  assert.deepEqual(original.cues[1].options.quality,full);
  const next=bundle(glow);
  setQuality(next.layers[0],enhanced);
  const restored=placeMaterialBundle(original,next,replace).document;
  assert.deepEqual(restored.cues[1].options.quality,enhanced);
  assert.equal(restored.cues[1].delay,4/30);
  assert.ok(equal(createBundlePlayer(next).render(3),renderProject(createCatalogCueProject(restored.cues[1],1),.1).frame));
});

test('editing a saved VFX in a skill, project backup and combat preparation retain independent versions',()=>{
  function storage(){
    const data=new Map();
    return {get length(){return data.size;},key:i=>[...data.keys()][i],
      getItem:key=>data.get(key)??null,setItem:(k,v)=>data.set(k,v),removeItem:key=>data.delete(key)};
  }
  const src=storage(),dest=storage(),b=bundle(body,tail,glow);
  const first=readRevisions(src,body);
  const second=saveRevision(src,first,70,'덜 밝게');
  assert.throws(()=>saveRevision(src,first,65),/다른 탭/);
  assert.throws(()=>saveRevision(src,second,70),/같습니다/);
  assert.throws(()=>saveRevision(src,second,0));
  assert.throws(()=>readRevisions(src,'fire/fireball#surface'));
  assert.equal(readRevisions(src,tail).entries.length,1);
  saveRevision(src,second,100,'기본값 복원');
  b.name='불꽃 묶음';
  setQuality(b.layers[0],enhanced);
  saveBundle(src,b);
  const effect=saveVfx(src,place(b),'발사체');
  const skill=expandAssembly({...createEasyDocument(),cues:[]},effect,{atStage:'impact'}).document;
  skill.cues[0].options.quality.strength=40;
  const {id}=saveSkill(src,skill,'명중 효과');
  restoreProject(dest,projectText('혼합 버전',projectEntries(src)),[]);
  assert.deepEqual(projectEntries(dest),projectEntries(src));
  assert.deepEqual(readRevisions(dest,body).entries.map(r=>r.strength),[100,70,100]);
  assert.equal(readRevisions(dest,body).entries[1].note,'덜 밝게');
  const invalid=projectText('손상된 이력',[[revisionPrefix+body,'[{"strength":0,"note":"","savedAt":1}]']]);
  assert.throws(()=>restoreProject(dest,invalid,projectEntries(dest)));
  assert.deepEqual(projectEntries(dest),projectEntries(src));
  assert.equal(loadShelf(dest).items[0].bundle.layers[0].quality.strength,82);
  assert.equal(listVfx(dest).items[0].document.cues[0].options.quality.strength,82);
  const stage=prepareStage(readSkill(dest,id).document);
  assert.deepEqual(stage.doc.cues.map(c=>c.options.quality?.strength),[40,100,100]);
});

test('an inactive enhanced pass does not change the surrounding mixed effect',()=>{
  const src=materialSources.find(s=>s.id==='explosions/big-explosion');
  const source=bundle(...src.parts.map(p=>src.id+'#'+p.key));
  source.timing='original';
  const original=createBundlePlayer(source);
  setQuality(source.layers.find(l=>l.id.endsWith('#flashes')),enhanced);
  const upgraded=createBundlePlayer(source);
  for(const i of [0,2,6,7,12,41,1])
    assert.ok(equal(original.render(i),upgraded.render(i)),'unselected pixels changed at '+i);
});
