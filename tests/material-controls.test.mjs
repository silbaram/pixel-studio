import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {materialPair} from '../tools/smoke/compare.js';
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
  ring:'69404e5689e394327d178502ccad371da04fcbb80fcf2418db76fea3bc259a88',
  glow:'7981defe6a207470b266281b727976599eb20663893f51e178c39df42956f5a2',
  body:'4955cd62921aba0987e33adfced1fdb93f4bff558d7fced4111ab289880c11c3',
  trail:'63d57604907ea6585aa1dc9d90fb4e7b50a63d566623c37ab0c1e795e6ff63ba',
  shards:'497a56fe080a0c8f54e425e5fc134c827af29028e92de8e1d1025063db0865ce',
  smoke:'c4348628d4fc95d3c1900245f94942238290681166b629555d62e78951ebd945'
};
// Both the earlier comparison and the current editor must reproduce their
// own full sequence. Optional fields still mean the editor's defaults.
const pixelHashes={
  body:'712008db336d280c2d6fd3cb816f3db6c328da3c473451a0e48ff262f4bf7e55',
  trail:'dd52877d601f84a056b18a2dc5e4c3f3fe0a28e8285b667304b02bcdfe6fb275',
  glow:'1152803b8a419d94699a205b9331528484c1457acb340d58c81027026a350f1e',
  wave:'cfcc4e911299603ecfac807d564866c2997193a10507ac972c3067dfd962ccf9',
  shards:'c438278464dc415cd08bc70a73f16a4f96d0943f3528e24d02e810d4d739d7e4',
  smoke:'325e896cfbf50c2e3a0d4a1d85689380f7d0e4af2e09de13d7e1fdaffe9f4a79',
  ring:'0b871264b0c7662b6b0517b66cbfa8f8c58f3043b1915b6555d7fd12cc6f1ba4',
  beam:'ae1a3da1b0b5e4b2876cdbb5faa13e882f80d1031788687335c40a95ee0ff01b'
};
function storage(){
  const map=new Map();
  return {get length(){return map.size;},key:i=>[...map.keys()][i],
    getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
}
const at=(project,q)=>renderProject(project,q*project.duration);
const digest=({frame})=>createHash('sha256').update(frame.color).update(frame.light).digest('hex');
const build=(cue,seed=78)=>createCatalogCueProject(cue,seed);

const references={...originals,
  wave:'6e1b5a126656d06bf7cf6c87cc7cc3ffb0c2c3160b1a101e9ba35ba53b21457c',
  beam:'7f9f80ef60d6337498cad2d6e3907046c3c2ed442d3f2c3c5801c2b9865ade0a'
};
for(const [role,original] of Object.entries(references)){
  const id='part-'+role,spec=materialById(id),styles=spec.options[0].values;
  const controls=spec.options.filter(o=>o.optional);
  test(role+' reopens earlier settings with the new drawing and reproduces both comparison sequences',()=>{
    const hash=createHash('sha256'),before=createHash('sha256');
    for(const style of styles){
      const cue=createGuidedCue(id);
      cue.options.style=style;
      const legacy=structuredClone(cue);
      for(const {key} of controls)delete legacy.options[key];
      const project=build(legacy);
      assert.deepEqual(project,build(cue));
      const pair=materialPair(cue,78);
      assert.deepEqual(project,pair.pixel);
      if(role!=='wave'){
        const oldLayer=placePreset(createLayerDocument(),{type:'add',stage:'impact'},legacy).document;
        const reopened=parseGuidedDocument(serializeGuidedDocument(oldLayer));
        assert.deepEqual(reopened.cues[0].options,cue.options);
      }
      for(let i=0;i<Math.ceil(project.duration*project.fps);i++){
        const {frame}=renderProject(project,i/project.fps);
        hash.update(frame.color).update(frame.light);
        const prior=renderProject(pair.original,i/project.fps).frame;
        before.update(prior.color).update(prior.light);
      }
    }
    assert.equal(before.digest('hex'),original);
    assert.equal(hash.digest('hex'),pixelHashes[role]);
  });
}

for(const role of Object.keys(originals)){
  const id='part-'+role,spec=materialById(id),styles=spec.options[0].values;
  const controls=spec.options.filter(o=>o.optional);
  test(role+' reads earlier preset versions without rewriting history or duplicating defaults',()=>{
    const legacy=snapshotMaterial(createGuidedCue(id),78),store=storage();
    for(const {key} of controls)delete legacy.options[key];
    const saved=savePreset(store,role,legacy);
    const restored=presetCue(listPresets(store).items[0],1);
    assert.deepEqual(restored,snapshotMaterial(createGuidedCue(id),78));
    assert.throws(()=>savePresetVersion(store,saved,restored),/같습니다/);
    restored.options.accentColor='#9fffec';
    const newer=savePresetVersion(store,saved,restored);
    const previous=restorePresetVersion(store,newer,1);
    assert.deepEqual(previous.entries[0].options,legacy.options);
    assert.deepEqual(presetCue(previous,3),presetCue(previous,1));
  });

  test(role+' controls affect all styles, validate limits and stay inside frame',()=>{
    assert.ok(controls.length);
    for(const style of styles){
      const cue=createGuidedCue(id);
      cue.options.style=style;
      for(const {key,min,max,type,integer,values} of controls){
        const invalid=type==='number'?[min-1,max+1,NaN,...(integer?[.5]:[])]:['invalid',0,'#123'];
        for(const bad of [...invalid,null,'1',undefined]){
          assert.throws(()=>build({...cue,options:{...cue.options,[key]:bad}}));
        }
        const one=value=>build({...cue,options:{...cue.options,...(key==='spacing'?{count:3}:{}),[key]:value}});
        const variants=type==='select'?values:type==='color'?['#ffffff','#33beff']:[min,max];
        const times=key==='ending'?[.65,.75,.81,.88]:[.39];
        const outputs=variants.map(v=>{
          const project=one(v);
          return times.map(q=>digest(at(project,q))).join();
        });
        assert.equal(new Set(outputs).size,variants.length,style+' '+key);
      }
      for(const mode of ['min','max','mixed']){
        const changed=structuredClone(cue);
        for(const o of spec.options)if(o.type==='number'&&!['opacity','glow'].includes(o.key))
          changed.options[o.key]=mode==='mixed'?(o.optional?o.min:o.max):o[mode];
        if(mode==='max')changed.options.glow=spec.options.find(o=>o.key==='glow').max;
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

}

for(const role of [...Object.keys(originals),'beam']){
  const id='part-'+role,styles=materialById(id).options[0].values;
  test(role+' samples, version history, cross-seed reuse, backups and contact timing',()=>{
    const samples=materialPresets(id);
    if(role==='ring')assert.deepEqual(samples.map(s=>s.options.expansion),['바깥으로','안쪽으로','퍼졌다 모이기']);
    else assert.deepEqual(samples.map(s=>s.options.style),styles);
    const versions=samples.map(s=>snapshotMaterial(applyMaterialPreset(createGuidedCue(id),s),78));
    const store=storage(),copy=storage();
    const v1=savePreset(store,role,versions[0]);
    assert.throws(()=>savePresetVersion(store,v1,createGuidedCue(role==='ring'?'part-body':'part-ring')),/같은 종류/);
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

test('ending uses the smoke lifetime and never affects a second seek to the same time',()=>{
  for(const role of Object.keys(originals)){
    const cue=createGuidedCue('part-'+role);
    if(role==='smoke')cue.options.lifetime=20;
    const life=(cue.options.lifetime??100)/100,base=build(cue);
    for(const ending of ['서서히 사라짐','중심으로 수축']){
      cue.options.ending=ending;
      const project=build(cue),first=digest(at(project,.31*life));
      assert.equal(first,digest(at(base,.31*life)));
      assert.notEqual(digest(at(project,.75*life)),digest(at(base,.75*life)),role+' '+ending);
      assert.equal(at(project,life).stats.bounds,null);
      assert.equal(digest(at(project,.31*life)),first);
    }
  }
});

test('adjusting additive light leaves the ink layer intact on every new preset',()=>{
  for(const role of Object.keys(originals)){
    for(const sample of materialPresets('part-'+role)){
      const cue=applyMaterialPreset(createGuidedCue(sample.effect),sample);
      cue.options.glow=1.25;
      const lit=at(build(cue),.32);
      cue.options.glow=0;
      const off=at(build(cue),.32);
      assert.ok(lit.stats.lightPixels>0,sample.name);
      assert.equal(off.stats.lightPixels,0);
      assert.deepEqual(off.frame.color,lit.frame.color);
    }
  }
});

test('glow holds pairs of frames through fade and shrink, including the last frame and reverse seeks',()=>{
  const base=createGuidedCue('part-glow');
  const shapes=materialById(base.effect).options[0].values.map(style=>{
    const cue=structuredClone(base);
    cue.options.style=style;
    return cue;
  });
  const presets=materialPresets(base.effect).map(p=>applyMaterialPreset(structuredClone(base),p));
  for(const cue of [...shapes,...presets]){
    cue.options.raySpeed=65;
    const project=build(cue);
    assert.equal(project.fps,30);
    const count=Math.ceil(project.fps*project.duration);
    for(let i=count-1;i>0;i-=2){
      assert.equal(digest(renderProject(project,i/30)),digest(renderProject(project,(i-1)/30)),
        cue.options.style+' / '+cue.options.ending+' / '+i);
    }
    assert.equal(renderProject(project,project.duration).stats.bounds,null);
  }
});

test('glow rotation has a stationary default, two directions and a stable centre',()=>{
  const cue=createGuidedCue('part-glow');
  assert.equal(cue.options.raySpeed,0);
  assert.equal(cue.options.coreDisplay,'표시');
  Object.assign(cue.options,{style:'별빛 광선',glow:0});
  const draw=(speed,t)=>{
    cue.options.raySpeed=speed;
    return renderProject(build(cue),t);
  };
  const fixed=draw(0,.4),clockwise=draw(75,.4),reverse=draw(-75,.4);
  assert.equal(digest(draw(75,0)),digest(draw(-75,0)));
  assert.equal(digest(clockwise),digest(draw(75,.4)));
  const ink=(f,x,y)=>f.frame.color[(y+f.height/2)*f.width+x+f.width/2]>>>24;
  // At 0.4 s the long horizontal spike has turned 30 degrees.
  assert.equal(ink(fixed,34,0),255);
  assert.equal(ink(clockwise,34,0),0);
  assert.equal(ink(clockwise,30,17),255);
  assert.equal(ink(reverse,30,17),0);
  assert.equal(ink(reverse,30,-18),255);
});

test('hiding the glow core leaves the centre open for lower layers and preserves the surrounding features',()=>{
  for(const style of materialById('part-glow').options[0].values){
    const cue=createGuidedCue('part-glow');
    Object.assign(cue.options,{style,rays:4,raySpeed:-45});
    const on=at(build(cue),.4);
    cue.options.coreDisplay='숨김';
    const off=at(build(cue),.4);
    const center=off.width*(off.height/2)+off.width/2;
    assert.equal(on.frame.color[center]>>>24,255);
    assert.equal(off.frame.color[center],0);
    assert.ok(off.stats.lightPixels>0&&off.stats.colorPixels>0);
    for(let y=-8;y<=8;y++)for(let x=-8;x<=8;x++)
      assert.equal(off.frame.color[center+y*off.width+x],0,style);
    cue.options.glow=0;
    const unlit=at(build(cue),.4);
    assert.equal(unlit.stats.lightPixels,0);
    assert.deepEqual(unlit.frame.color,off.frame.color);
  }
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
