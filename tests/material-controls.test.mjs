import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {renderProject} from '../src/core/runtime.js';
import {materialById,usesPattern} from '../src/effects/stage-materials.js';
import {materialPresets,snapshotMaterial,applyMaterialPreset} from '../src/effects/material-presets.js';
import {createCatalogCueProject,createGuidedCue,compileGuidedDocument,serializeGuidedDocument,
  parseGuidedDocument} from '../src/core/guided-authoring.js';
import {prepareLiveScene,prepareRecipePreview} from '../src/core/skill-recipe.js';
import {createLayerDocument} from '../studio/easy/layer-model.js';
import {createStarterSkill,cueFocusTime,materialPreviewTime} from '../studio/easy/easy-model.js';
import {placePreset} from '../studio/easy/material-model.js';
import {savePreset,savePresetVersion,restorePresetVersion,presetCue,deletePreset,
  listPresets} from '../studio/materials/preset-library.js';
import {projectEntries,projectText,restoreProject} from '../studio/project.js';
import {prepareStage,createStagePlayer} from '../studio/combat/stage-playback.js';

// Before adding controls, hash both native passes at every 30 fps frame of
// all three original styles, in catalog order, using seed 78.
const originals={
  glow:'7981defe6a207470b266281b727976599eb20663893f51e178c39df42956f5a2',
  body:'4955cd62921aba0987e33adfced1fdb93f4bff558d7fced4111ab289880c11c3',
  trail:'63d57604907ea6585aa1dc9d90fb4e7b50a63d566623c37ab0c1e795e6ff63ba',
  shards:'497a56fe080a0c8f54e425e5fc134c827af29028e92de8e1d1025063db0865ce',
  smoke:'c4348628d4fc95d3c1900245f94942238290681166b629555d62e78951ebd945'
};
function storage(){
  const map=new Map();
  return {get length(){return map.size;},key:i=>[...map.keys()][i],
    getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
}
const at=(project,q)=>renderProject(project,q*project.duration);
const digest=({frame})=>createHash('sha256').update(frame.color).update(frame.light).digest('hex');
const build=(cue,seed=78)=>createCatalogCueProject(cue,seed);

for(const [role,original] of Object.entries(originals)){
  const id='part-'+role,spec=materialById(id),styles=spec.options[0].values;
  const controls=spec.options.filter(o=>o.optional);
  test(role+' preserves the previous color and light sequences, even without new keys',()=>{
    const hash=createHash('sha256');
    for(const style of styles){
      const cue=createGuidedCue(id);
      cue.options.style=style;
      const legacy=structuredClone(cue);
      for(const {key} of controls)delete legacy.options[key];
      const project=build(legacy);
      assert.deepEqual(project,build(cue));
      const oldLayer=placePreset(createLayerDocument(),{type:'add',stage:'impact'},legacy).document;
      const reopened=parseGuidedDocument(serializeGuidedDocument(oldLayer));
      assert.deepEqual(reopened.cues[0].options,cue.options);
      for(let i=0;i<Math.ceil(project.duration*project.fps);i++){
        const {frame}=renderProject(project,i/project.fps);
        hash.update(frame.color).update(frame.light);
      }
    }
    assert.equal(hash.digest('hex'),original);
  });

  test(role+' controls affect all styles, validate limits and stay inside frame',()=>{
    assert.ok(controls.length);
    for(const style of styles){
      const cue=createGuidedCue(id);
      cue.options.style=style;
      for(const {key,min,max} of controls){
        for(const bad of [min-1,max+1,NaN,null,'1',undefined]){
          assert.throws(()=>build({...cue,options:{...cue.options,[key]:bad}}));
        }
        const one=value=>build({...cue,options:{...cue.options,[key]:value}});
        assert.notEqual(digest(at(one(min),.39)),digest(at(one(max),.39)),style+' '+key);
      }
      for(const mode of ['min','max','mixed']){
        const changed=structuredClone(cue);
        for(const o of spec.options)if(o.type==='number'&&!['opacity','glow'].includes(o.key))
          changed.options[o.key]=mode==='mixed'?(o.optional?o.min:o.max):o[mode];
        const project=build(changed);
        assert.ok(renderProject(project,materialPreviewTime(changed)).stats.bounds);
        let visible=0;
        for(let i=0;i<24;i++){
          const {bounds:b}=at(project,i/24).stats;
          if(!b)continue;
          visible++;
          assert.ok(b.x>0&&b.y>0&&b.x+b.width<project.width&&b.y+b.height<project.height,
            [style,mode,i,JSON.stringify(b)].join(' '));
        }
        assert.ok(visible>0);
      }
    }
  });

  test(role+' samples, version history, cross-seed reuse, backups and contact timing',()=>{
    const samples=materialPresets(id);
    assert.deepEqual(samples.map(s=>s.options.style),styles);
    const versions=samples.map(s=>snapshotMaterial(applyMaterialPreset(createGuidedCue(id),s),78));
    const store=storage(),copy=storage();
    const v1=savePreset(store,role,versions[0]);
    assert.throws(()=>savePresetVersion(store,v1,createGuidedCue('part-ring')),/같은 종류/);
    const v2=savePresetVersion(store,v1,versions[1]);
    const v3=savePresetVersion(store,v2,versions[2]);
    const v4=restorePresetVersion(store,v3,1);
    restoreProject(copy,projectText('보관',projectEntries(store)),[]);
    const saved=listPresets(copy).items[0];
    assert.deepEqual(saved,v4);
    assert.deepEqual(presetCue(saved,4),presetCue(saved,1));
    const pictures=new Set();
    for(let i=0;i<3;i++){
      const preset=presetCue(saved,i+1);
      const layer=placePreset({...createLayerDocument(),seed:111},{type:'add',stage:'impact'},preset).document;
      const parsed=parseGuidedDocument(serializeGuidedDocument(layer));
      const project=compileGuidedDocument(parsed).recipe.assets[0].project;
      const ref=build(applyMaterialPreset(createGuidedCue(id),samples[i]));
      for(const q of [0,.13,.35,.68,.97,.21]){
        assert.equal(digest(at(project,q)),digest(at(ref,q)));
      }
      pictures.add(digest(at(project,.26)));
    }
    assert.equal(pictures.size,3);
    if(usesPattern(id)){
      assert.equal(snapshotMaterial({...createGuidedCue(id),group:{seed:0}},78).options.patternSeed,0);
      assert.throws(()=>build({...versions[0],options:{...versions[0].options,patternSeed:-1}}));
    }
    const hit=placePreset(createStarterSkill(),{type:'add',stage:'impact'},presetCue(saved,2));
    const text=serializeGuidedDocument(hit.document);
    deletePreset(copy,saved);
    const stage=prepareStage(parseGuidedDocument(text));
    for(const distance of [130,260]){
      const origin={x:60,y:128},radius=13,speed=260,target={x:origin.x+distance+radius,y:128};
      const player=createStagePlayer(stage,{origin,target,radius,speed});
      const draw=prepareLiveScene(stage.recipe);
      const find=ms=>draw(player.advance(ms),{width:480,height:256,pickRegions:true}).stats.regions.find(r=>r.id===hit.cueId);
      const t=1000+1000*distance/speed;
      player.cast(target,1000);
      assert.equal(find(t-10),undefined);
      const visible=find(t+samples[1].duration*200);
      assert.ok(visible&&!visible.empty);
      assert.equal(visible.x,target.x-radius);
      assert.equal(find(t+samples[1].duration*1000+20),undefined);
    }
  });
}

test('selection previews short-lived smoke inside the first playback cycle',()=>{
  const doc=createLayerDocument(),cue=createGuidedCue('part-smoke');
  cue.options.lifetime=20;
  cue.duration=1.5;
  const layer=placePreset(doc,{type:'add',stage:'impact'},snapshotMaterial(cue,doc.seed)).document;
  const smoke=layer.cues[0];
  smoke.cycle=.25;
  smoke.delay=.1;
  const {recipe,scenario}=compileGuidedDocument(layer);
  const time=cueFocusTime(smoke,scenario);
  assert.ok(Math.abs(time-(smoke.delay+.017))<1e-8);
  const preview=prepareRecipePreview(recipe)(scenario.id,time,{...recipe.preview,includeFrame:true});
  assert.ok(preview.stats.colorPixels>0);
});

test('attenuation, shard headings, upward trails and early smoke cutoff follow the controls',()=>{
  const sample=(role,patch,q)=>{
    const cue=createGuidedCue('part-'+role);
    Object.assign(cue.options,patch);
    return at(build(cue),q).stats;
  };
  assert.ok(sample('glow',{fade:100},.9).lightPixels<sample('glow',{fade:0},.9).lightPixels);
  assert.ok(sample('trail',{bend:45},.3).bounds.y<sample('trail',{bend:0},.3).bounds.y);
  const up=sample('shards',{spread:20,direction:90},.45).bounds;
  assert.ok(up.y+up.height<96);
  assert.ok(sample('shards',{spread:20,direction:0},.45).bounds.x>128);
  assert.equal(sample('smoke',{lifetime:20},.21).bounds,null);
  assert.ok(sample('smoke',{lifetime:100},.21).bounds);
});
