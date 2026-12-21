import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {materialCatalog,getMaterial} from '../src/effects/material-parts/catalog.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {verifiedRings,conversionFor,ringPresets} from '../src/effects/ground-ring-presets.js';
import {compileGuidedDocument,createGuidedCue,serializeGuidedDocument,parseGuidedDocument} from '../src/core/guided-authoring.js';
import {prepareRecipePreview,prepareLiveScene} from '../src/core/skill-recipe.js';
import {neutralKey} from '../src/core/layer-playback.js';
import {createStagePlayer,prepareStage} from '../studio/combat/stage-playback.js';
import {createLayerDocument} from '../studio/easy/layer-model.js';
import {createStarterSkill,replaceEffect} from '../studio/easy/easy-model.js';
import {conversionStatus,convertPart,restorePart} from '../studio/easy/material-conversion.js';
import {projectText,restoreProject} from '../studio/project.js';
import {savePreset,presetCue} from '../studio/materials/preset-library.js';
import {readSurvey} from '../tools/material-conversion/csv.js';
import {results} from '../tools/material-conversion/results.js';

const original=(i=0,id='part-1')=>createGuidedCue(partEffectId(getMaterial(ringPresets[i].reference)),id);
const layers=(...cues)=>({...createLayerDocument(),cues});
function digest(frame){return createHash('sha256').update(frame.color).update(frame.light).digest('hex');}
function preview(doc){
  const {recipe,scenario}=compileGuidedDocument(doc),draw=prepareRecipePreview(recipe);
  return t=>digest(draw(scenario.id,t,{...recipe.preview,includeFrame:true,planesOnly:true}).frame);
}

test('all 1890 IDs have a decision, only verified matches are available for conversion',()=>{
  const rows=readSurvey(readFileSync(new URL('../docs/archive/quality/CONVERSION.csv',import.meta.url),'utf8'));
  assert.equal(rows.size,1890);
  assert.deepEqual([...rows.keys()],materialCatalog.map(p=>p.id));
  const ids=decision=>[...rows].filter(([,r])=>r['전환 판정']===decision).map(([id])=>id);
  assert.deepEqual(ids('수동 전환'),verifiedRings.map(d=>d.reference));
  assert.deepEqual(ids('보완 후 재검토'),['shadow/dark-explosion#floor-ring']);
  const lines=[...rows.values()].filter(r=>r['역할']==='선'&&r['계산 방식']!=='chain');
  assert.equal(lines.length,136);
  assert.ok(lines.every(r=>r['대조 기본 재료']==='part-beam'&&+r['대조 설정 수']===6));
  const waves=[...rows.values()].filter(r=>r['대조 기본 재료']==='part-ring');
  assert.equal(waves.length,74);
  assert.ok(waves.every(r=>+r['대조 설정 수']===8));
  const seen=new Set();
  for(const {reason,decision,parts} of results)for(const [id,match] of Object.entries(parts)){
    const record=rows.get(id);
    assert.ok(record&&!seen.has(id));
    seen.add(id);
    assert.equal(decision,record['전환 판정']);
    assert.equal(reason,record['근거']);
    assert.equal(match?.[0]??0,+record['대조 설정 수']);
    assert.equal(String(match?.[1]??''),record['대표 F 최소 차이 px']);
  }
  assert.equal(seen.size,rows.size);
  for(const p of materialCatalog){
    const cue=createGuidedCue(partEffectId(p));
    assert.equal(conversionStatus(cue)?.preset,conversionFor(p.id));
  }
});

test('converted contact layers retain exact placement, channels and timing on every source frame',()=>{
  for(const [i,p] of verifiedRings.entries()){
    const part=original(i);
    Object.assign(part,{delay:.25,offsetX:17,offsetY:-4,group:{id:'mix',name:'혼합',seed:5}});
    part.placement.pivotX+=3;
    part.placement.pivotY-=5;
    const doc=layers(part),before=structuredClone(doc),converted=convertPart(doc,part.id);
    assert.deepEqual(doc,before);
    const a=preview(doc),b=preview(converted);
    for(let j=-1;j<=p.frames;j++){
      const t=part.delay+j/30;
      assert.equal(b(t),a(t),p.id+' frame '+j);
    }
    const loaded=parseGuidedDocument(serializeGuidedDocument(converted));
    assert.deepEqual(restorePart(loaded,part.id),doc);
    const changed=replaceEffect(loaded,part.id,'part-glow').document;
    assert.ok(!Object.hasOwn(changed.cues[0],'originalPart'));
    assert.deepEqual(restorePart(loaded,part.id),doc);
  }
});

test('edited source options and unsafe restoration references never get silently dropped',()=>{
  const cue=original(),doc=layers(cue);
  for(const patch of [{quality:{...cue.options.quality,strength:50}},{speed:2},{opacity:.45},
    {repeat:false},{timing:'original'},{color:'#33ccff'},{seed:6},{palette:['#aaff00','#123456']}]){
    const copy=structuredClone(doc);
    Object.assign(copy.cues[0].options,patch);
    assert.ok(conversionStatus(copy.cues[0]).reason);
    assert.throws(()=>convertPart(copy,cue.id));
  }
  for(const patch of [{duration:2},{delay:4},{placement:{...cue.placement,pivotY:-510}}]){
    assert.throws(()=>convertPart(layers({...cue,...patch}),cue.id));
  }
  assert.throws(()=>convertPart(layers(original(3)),cue.id));
  const changed=convertPart(doc,cue.id);
  for(const id of ['__proto__','shadow/dark-explosion#floor-ring','fire/fireball#body',null,{}]){
    const copy=structuredClone(changed);
    copy.cues[0].originalPart=id;
    assert.throws(()=>parseGuidedDocument(JSON.stringify(copy)));
  }
  assert.throws(()=>serializeGuidedDocument(layers({...cue,originalPart:verifiedRings[0].reference})));
});

test('a mixed 16-layer composition retains keys, cycle, blend, ordering and source after backup',()=>{
  const rows=Array.from({length:16},(_,i)=>{
    const cue=original(i%3,'layer-'+i);
    cue.offsetX=i*7-50;
    cue.delay=i*.01;
    if(i%2)cue.blend='add';
    cue.placement.rotation=17;
    cue.placement.scale=1.25;
    cue.motion=[{...neutralKey},{...neutralKey,time:1,x:17,opacity:.65}];
    cue.cycle=.4;
    return cue;
  });
  const old=layers(...rows);
  const changed=rows.reduce((doc,c)=>convertPart(doc,c.id),old);
  const a=preview(old),b=preview(changed);
  for(const t of [.12,.27,.53,.65,.1])assert.equal(b(t),a(t),'mixed '+t);
  const data=new Map(),storage={get length(){return data.size;},key:i=>[...data.keys()][i],
    getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
  const key='pixel-vfx-studio.layers.v1';
  const legacy=structuredClone(old);
  delete legacy.cues[0].options.quality;
  const backup=projectText('복원',[[key,serializeGuidedDocument(changed)],[key+'.previous',JSON.stringify(legacy)]]);
  restoreProject(storage,backup,[]);
  assert.deepEqual(parseGuidedDocument(storage.getItem(key+'.previous')),old);
  const loaded=parseGuidedDocument(storage.getItem(key));
  loaded.cues[3].options.count=3;
  const saved=savePreset(storage,'보관',loaded.cues[3]);
  assert.ok(!Object.hasOwn(presetCue(saved,1),'originalPart'));
  assert.deepEqual(rows.reduce((doc,c)=>restorePart(doc,c.id),loaded),old);
});

test('consecutive and chained casts keep every hit, pixel sequence, cancellation and cleanup',()=>{
  const doc=createStarterSkill();
  doc.cues=[original(1)];
  doc.flight={path:'straight',count:3,interval:.15,links:2};
  function play(work,outcome){
    const stage=prepareStage(work),draw=prepareLiveScene(stage.recipe);
    const origin={x:55,y:140},target={x:190,y:140},targets=()=>[target,{x:286,y:140},{x:390,y:140}];
    const hits=[],images=[];
    const player=createStagePlayer(stage,{origin,target,targets,speed:450,radius:10,outcome,onHit:(at,k)=>hits.push([at,k])});
    for(let i=0;i<2;i++)player.cast(target,i*40);
    for(let i=0;i<21;i++){
      const state=player.advance(100*i);
      images.push(digest(draw(state,{width:560,height:280,planesOnly:true}).frame));
    }
    const final=player.advance(6000);
    assert.equal(final.impacts.length+final.bodies.length+final.trails.length+player.count,0);
    assert.equal(hits.length,outcome==='auto'?18:0);
    if(hits.length){
      assert.ok(new Set(images).size>5);
      for(const index of [0,1,2])assert.equal(hits.filter(h=>h[1]===index).length,6);
    }
    return {hits,images};
  }
  for(const outcome of ['auto','cancel','miss']){
    assert.deepEqual(play(convertPart(doc,'part-1'),outcome),play(doc,outcome));
  }
});
