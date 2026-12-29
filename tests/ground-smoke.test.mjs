import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import {createCatalogCueProject,createGuidedCue,compileGuidedDocument,
  parseGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {compileProject,fx,renderProject} from '../src/core/runtime.js';
import {composeProjects} from '../src/core/composition.js';
import {atlasLayout,buildAtlas,frameSchedule} from '../src/core/export.js';
import {renderRecipeScene,sampleScenario} from '../src/core/skill-recipe.js';
import {groundSmoke} from '../src/effects/pixel-style.js';
import {materialById,materialProject,baseStyles,restyle,styleOptions,styleRule} from '../src/effects/stage-materials.js';
import {snapshotMaterial} from '../src/effects/material-presets.js';
import {listPresets,presetCue,savePreset} from '../studio/materials/preset-library.js';
import {composeMaterials,materialRows,placePreset} from '../studio/easy/material-model.js';
import {REDRAWN} from '../src/effects/basic-materials/edition.js';
import {createLayerDocument} from '../studio/easy/layer-model.js';
import {smokeStudy} from '../tools/material-research/smoke-study.js';
import {cx,ground,smokeInk} from '../tools/material-research/study-paint.js';
import {extent,groundSmokeProject,style} from '../tools/audit-ground-smoke.mjs';
import {addedSamples,materialSamples} from '../tools/material-samples.mjs';

const spec=materialById('part-smoke');
const cueFor=patch=>{
  const cue=createGuidedCue('part-smoke');
  cue.options={...restyle(spec,cue.options,style),...patch};
  return cue;
};
// Read both drawings around the foot, over the whole of the editor canvas.
function difference(project,study,n,compiled){
  const {frame}=renderProject(project,n/project.fps,{compiled}),[from]=study.read(n,'guide');
  let pixels=0;
  for(let i=0;i<frame.color.length;i++){
    const x=i%frame.w-frame.w/2+cx,y=Math.floor(i/frame.w)-frame.h/2+ground.smoke;
    const c=x>=0&&y>=0&&x<from.w&&y<from.h?from.color[y*from.w+x]:0;
    if(frame.color[i]!==c)pixels++;
    assert.equal(frame.light[i]&0xffffff,0);
  }
  return pixels;
}

test('every registered value names its reference and the range it holds for',()=>{
  const {evidence,material,reference,...values}=groundSmoke;
  assert.equal(material,'smoke');
  assert.equal(reference,'smoke.ground');
  assert.deepEqual(Object.keys(evidence).sort(),Object.keys(values).sort());
  for(const {source,scope} of Object.values(evidence))assert.ok(source&&scope);
  assert.throws(()=>{groundSmoke.ink[0]='#ffffff';},TypeError);
  assert.throws(()=>{groundSmoke.rolls[0][0]=0;},TypeError);
  assert.deepEqual(values.ink.map(c=>fx.hex(c)&0xffffff),smokeInk.map(c=>c&0xffffff));
  // Twelve rolls start over frames 0–5 and the last drawing before 40 is 39.
  assert.equal(values.rolls.length,12);
  assert.deepEqual([...new Set(values.rolls.map(r=>r[3]))].sort(),[0,1,2,3,4,5]);
  assert.ok(values.rolls.every(r=>r[6]>.4&&r[6]<.63));
  assert.equal(Math.ceil(values.clock.duration*values.clock.fps),values.clock.frames);
  assert.equal(values.clock.duration,spec.duration);
  assert.deepEqual([...values.keep].sort((a,b)=>a-b),values.rolls.map((_,i)=>i));
});

test('the default drawing is the approved study, pixel for pixel',()=>{
  for(const seed of [3,5,17,53,73,79]){
    const project=groundSmokeProject(seed),compiled=compileProject(project),study=smokeStudy('ground',seed);
    assert.equal(Math.ceil(project.duration*project.fps),study.length);
    for(let n=0;n<study.length;n++)assert.equal(difference(project,study,n,compiled),0,seed+' F'+n);
  }
});

test('a changed reference value is caught by the comparison with the study',()=>{
  const study=smokeStudy('ground',5),project=groundSmokeProject(5);
  for(const [from,to] of [['"#8b8198"','"#8b8199"'],['"reach":6.2','"reach":6.1'],['[1,54,16,0,','[1,54,16,1,'],['"end":40','"end":41']]){
    assert.equal(project.source.split(from).length,2,from);
    const changed={...project,source:project.source.replace(from,to)};
    assert.ok(difference(changed,study,16)>0,from);
  }
});

test('seeds 1–100 never reach the edge of the 256 px canvas in any frame',()=>{
  for(let seed=1;seed<=100;seed++){
    const box=extent(groundSmokeProject(seed));
    assert.equal(box.edge,0,'seed '+seed);
    assert.equal(box.frames,41);
    assert.ok(box.top<=112&&box.left<=51&&box.right<=75&&box.bottom<=3,JSON.stringify({seed,...box}));
  }
  // The same check reports the cut that the earlier 192 px plan had.
  assert.ok(extent({...groundSmokeProject(3),height:192}).edge>0);
});

test('both ends of every control stay inside, and wider stored values draw as the limit',()=>{
  const limits=groundSmoke.limits,keys=Object.keys(limits);
  for(const seed of [439,688,700,888]){
    for(const rise of limits.rise)for(const drift of limits.drift)for(const turbulence of limits.turbulence)
      for(const spread of limits.spread){
        const box=extent(groundSmokeProject(seed,{rise,drift,turbulence,spread,startSize:14}));
        assert.equal(box.edge,0,JSON.stringify({seed,rise,drift,turbulence,spread}));
      }
  }
  const at=options=>renderProject(createCatalogCueProject(cueFor(options),5),.6).frame.color;
  for(const key of keys){
    const {min,max}=spec.options.find(o=>o.key===key),[low,high]=limits[key];
    assert.ok(min<=low&&high<=max,key);
    assert.deepEqual(at({[key]:min}),at({[key]:low}),key);
    assert.deepEqual(at({[key]:max}),at({[key]:high}),key);
    const early=options=>renderProject(createCatalogCueProject(cueFor(options),5),4/30).frame.color;
    assert.notDeepEqual(early({[key]:low}),early({[key]:high}),key);
  }
});

test('controls keep the foot in place and the tones in order',()=>{
  // Until frame 16 the lowest pixel stays within a pixel of the foot, with or
  // without wind. It is a repeatable observation, not a judgement of contact.
  for(const seed of [3,5,17,53,73,79])for(const drift of [-32,0,32]){
    const project=groundSmokeProject(seed,{drift}),compiled=compileProject(project);
    for(let n=2;n<=16;n++){
      const {bounds}=renderProject(project,n/30,{compiled}).stats;
      assert.ok(Math.abs(bounds.y+bounds.height-1-128)<=(drift?2:1),[seed,drift,n].join(' '));
    }
  }
  const luma=c=>.2126*(c&255)+.7152*(c>>>8&255)+.0722*(c>>>16&255);
  const rank=groundSmoke.ink.map(c=>fx.hex(c)&0xffffff);
  const reference=renderProject(groundSmokeProject(5),.5).frame.color;
  for(const options of [{color:'#e0433a'},{color:'#5aa0e0',accentColor:'#401020'},{color:'#ffffff'},{color:'#101010'}]){
    const drawn=renderProject(groundSmokeProject(5,options),.5).frame.color,tones=Array(8);
    for(let i=0;i<drawn.length;i++){
      assert.equal(drawn[i]>>>24,reference[i]>>>24);
      const tone=rank.indexOf(reference[i]&0xffffff);
      if(reference[i]>>>24===255&&tone>=0)tones[tone]??=luma(drawn[i]);
    }
    const seen=tones.filter(v=>v!==undefined);
    assert.ok(seen.length>=6);
    assert.ok(seen.every((v,i)=>!i||v>=seen[i-1]),JSON.stringify(options)+seen);
  }
});

test('only the new shape changes size, controls and defaults',()=>{
  const styles=spec.options[0].values;
  assert.deepEqual(styles,['뭉게연기','서리 안개','마력 소용돌이',style]);
  assert.deepEqual(baseStyles(spec),styles.slice(0,3));
  assert.equal(createGuidedCue('part-smoke').options.style,styles[0]);
  const base=createGuidedCue('part-smoke');
  for(const from of baseStyles(spec)){
    assert.equal(styleOptions(spec,from),spec.options);
    const project=materialProject({...base,options:{...base.options,style:from}},5);
    assert.deepEqual([project.width,project.height],[256,192]);
    assert.ok(!project.source.includes('createGroundSmoke'));
    const adjusted={...base.options,style:from,count:21,rise:52,spread:10,glow:1.5,color:'#123456'};
    for(const to of baseStyles(spec))assert.deepEqual(restyle(spec,adjusted,to),{...adjusted,style:to});
    const next=restyle(spec,adjusted,style);
    assert.deepEqual([next.count,next.rise,next.spread,next.glow,next.color],[12,44,60,1.5,'#123456']);
    // Untouched settings follow each shape's own defaults, in both directions.
    const plain={...base.options,style:from};
    assert.deepEqual(restyle(spec,restyle(spec,plain,style),from),plain);
  }
  const project=groundSmokeProject(5);
  assert.deepEqual([project.width,project.height,project.fps],[256,256,30]);
  assert.ok(!styleOptions(spec,style).some(o=>o.key==='glow'));
  assert.equal(renderProject(groundSmokeProject(5,{glow:2}),.5).stats.lightPixels,0);
  for(const material of ['part-body','part-ring'])
    assert.equal(styleOptions(materialById(material),'x'),materialById(material).options);
});

test('the adopted shape has samples of its own and advises a range without narrowing the limits',()=>{
  assert.equal([...materialSamples()].length,63);
  assert.ok([...materialSamples()].every(s=>s.cue.options.style!==style));
  assert.equal(createGuidedCue('part-smoke').options.style,'뭉게연기');
  assert.deepEqual([...addedSamples()].map(s=>s.kind),['기본','권장 아래 끝','권장 위 끝']);
  const {recommended,guide,options}=styleRule(spec,style);
  assert.deepEqual(recommended,{count:[11,12],rise:[36,44],spread:[85,100],turbulence:[0,7],lifetime:[75,100]});
  for(const text of ['11~12개','36~44px','85~100%','0~7px','75~100%','12개, 퍼짐 90% 이상'])assert.ok(guide.includes(text),text);
  for(const [key,[min,max]] of Object.entries(recommended)){
    const limit=styleOptions(spec,style).find(o=>o.key===key);
    assert.ok(limit.min<=min&&max<=limit.max,key);
  }
  assert.deepEqual([options.count.min,options.rise.min,options.spread.min],[6,24,60]);
  for(const other of baseStyles(spec))assert.equal(styleRule(spec,other),undefined);
});

test('the exported source runs in an empty realm with four runtime helpers',()=>{
  const project=JSON.parse(JSON.stringify(groundSmokeProject(79)));
  const {source,duration}=project;
  const {layers}=runInNewContext('(function(fx){"use strict";'+source+'})(fx)',{fx:{hex:fx.hex,mix:fx.mix,scale:fx.scale,rand:fx.rand}});
  for(const q of [.1,.9,.4,1])assert.deepEqual(
    renderProject(project,q*duration,{compiled:{source,duration,layers}}).frame,renderProject(project,q*duration).frame);
});

test('any allowed length still exports as one sheet without clipped frames',()=>{
  const {width,height,frames}=groundSmoke.canvas,size={width,height};
  for(let n=1;n<=frames;n++)assert.equal(atlasLayout(size,n).limitError,undefined);
  assert.ok(atlasLayout(size,frames+1).limitError);
  for(let duration=.05;duration<=30;duration+=.05){
    const project=createCatalogCueProject({...cueFor({}),duration},5),count=frameSchedule(project).length;
    assert.ok(count<=frames&&!atlasLayout(project,count).limitError,duration+' '+count);
  }
  for(const duration of [1.35,8.26]){
    const atlas=buildAtlas(createCatalogCueProject({...cueFor({}),duration},5),{});
    assert.equal(atlas.metadata.frames.length,duration===1.35?41:248);
    assert.equal(atlas.stats.clippedFrames,0);
    assert.deepEqual(atlas.metadata.frames[0].pivot,{x:.5,y:.5});
  }
});

test('documents, saved materials, undo snapshots and other layers keep the same drawing',()=>{
  const map=new Map(),store={get length(){return map.size;},key:i=>[...map.keys()][i],
    getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
  const cue=snapshotMaterial(cueFor({color:'#7088a8',count:9,drift:12}),53);
  savePreset(store,'지면 연막 시험',cue);
  const saved=presetCue(listPresets(store).items[0],1);
  assert.deepEqual(saved,cue);
  const layer=placePreset({...createLayerDocument(),seed:111},{type:'add',stage:'impact'},saved).document;
  const reopened=parseGuidedDocument(serializeGuidedDocument(layer));
  assert.deepEqual(reopened,layer);
  const {recipe}=compileGuidedDocument(reopened),[asset]=recipe.assets,expected=createCatalogCueProject(cue,7);
  assert.deepEqual([asset.project.width,asset.project.height],[256,256]);
  for(const t of [.1,.5,.9])assert.deepEqual(renderProject(asset.project,t).frame,renderProject(expected,t).frame);
  // A 256 px layer and a 320 px ring share one centre.
  const ring=materialProject(createGuidedCue('part-ring'),5);
  const both=composeProjects([{project:ring,enabled:false},{project:expected}]);
  assert.deepEqual([both.width,both.height],[320,256]);
  const whole=renderProject(both,.5).stats.bounds,own=renderProject(expected,.5).stats.bounds;
  assert.deepEqual([whole.x-160,whole.y-128,whole.width,whole.height],[own.x-128,own.y-128,own.width,own.height]);
});

test('the material dialog adds and replaces with the shape\'s own defaults',()=>{
  const doc=createLayerDocument(),mode={type:'add',stage:'impact',name:'시험',id:'ground-test'};
  const rows=materialRows(doc,mode);
  for(const row of rows)row.enabled=row.id==='part-smoke';
  Object.assign(rows.find(r=>r.enabled),{style,color:'#8b8198'});
  const added=composeMaterials(doc,mode,rows).document,cue=added.cues.at(-1);
  // The approved study is also what a new layer is drawn with, under the name all basic materials use.
  assert.deepEqual(cue.options,{...cueFor({}).options,edition:REDRAWN});
  const back=materialRows(added,{type:'replace',cueId:cue.id,keepStyle:true});
  assert.equal(back.find(r=>r.enabled).style,style);
  back.find(r=>r.enabled).style='서리 안개';
  const replaced=composeMaterials(added,{type:'replace',cueId:cue.id},back).document.cues.at(-1);
  assert.equal(replaced.options.count,10);
  const {recipe,scenario}=compileGuidedDocument(added);
  const scene=renderRecipeScene(sampleScenario(recipe,scenario,.6),recipe,{...recipe.preview,pickRegions:true});
  assert.ok(scene.stats.regions.some(r=>r.id===cue.id&&!r.empty));
});

// The text a user already has on disk. If the shape is ever withdrawn, hide it
// from the list only: this must keep opening and drawing the same picture.
const layer=(id,options)=>'{"id":"'+id+'","effect":"part-smoke","phase":"impact","trigger":"contact","attachment":"snapshot",'+
  '"delay":0,"duration":1.35,"offsetX":0,"offsetY":18,"enabled":true,"options":{"style":"지면 연막","color":"#8b8198",'+
  options+',"lifetime":100,"glow":0,"accentColor":"#ffffff","ending":"기본","opacity":1,"patternSeed":53}}';
const stored='{"schema":"vfx-studio/guided-authoring@1","id":"ground-stored","name":"저장한 지면 연막","seed":5,"cues":['+
  // Both ends of every limited control, so a narrower limit also shows up here.
  layer('low','"count":6,"rise":24,"drift":-32,"startSize":2,"spread":60,"turbulence":0')+','+
  layer('high','"count":12,"rise":44,"drift":32,"startSize":14,"spread":100,"turbulence":14')+
  '],"scene":{"type":"layers","duration":0}}';
test('a stored document keeps its values and its picture',()=>{
  const doc=parseGuidedDocument(stored);
  assert.deepEqual(doc,JSON.parse(stored));
  const {recipe}=compileGuidedDocument(doc);
  const prints=recipe.bindings.map(({assetId})=>{
    const {project}=recipe.assets.find(a=>a.id===assetId),hash=createHash('sha256');
    for(let n=0;n<41;n++){
      const {color}=renderProject(project,n/30).frame;
      hash.update(new Uint8Array(color.buffer,color.byteOffset,color.byteLength));
    }
    return hash.digest('hex');
  });
  assert.deepEqual(prints,['6a6030b046c1fbeb34f1213be301501493f1a9bd51d010f4496054919a563cae',
    '323b5615cd10c9532683f0e6ef7027653c55e9d9b8e9ee787986f9ad5aa91cf4']);
});

test('the smoke is gone when its time ends, at any length and lifetime',()=>{
  for(const duration of [.3,.7,1.35,8,30])for(const lifetime of [20,75,100]){
    const project=createCatalogCueProject({...cueFor({lifetime}),duration},5),compiled=compileProject(project);
    const strongest=t=>renderProject(project,t,{compiled}).frame.color.reduce((most,c)=>Math.max(most,c>>>24),0);
    assert.equal(strongest(project.duration),0,duration+' '+lifetime);
    // A shorter clip shows its last frame just before that moment, almost clear.
    if(duration>=.7)assert.ok(strongest((frameSchedule(project).length-1)/project.fps)<=5,duration+' '+lifetime);
  }
});
