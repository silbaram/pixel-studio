import test from 'node:test';
import assert from 'node:assert/strict';
import {bothText,frameText,frameTime,framesOf,moveFrames,moveTogether,settleSum,stepFrames} from '../studio/easy/frame-time.js';
import {shiftFrames,shiftTiming} from '../studio/easy/stage-edit-model.js';
import {createLayerDocument,changeLayer,setKey} from '../studio/easy/layer-model.js';
import {groupLayers,groupOf,groupsOf,ungroupLayers} from '../studio/easy/layer-groups.js';
import {editLayers,copyLayers,pasteLayers} from '../studio/easy/layer-batch.js';
import {seedTarget} from '../studio/easy/layer-seed-model.js';
import {addEffect,effectById,replaceEffect} from '../studio/easy/easy-model.js';
import {neutralKey} from '../src/core/layer-playback.js';
import {compileGuidedDocument,parseGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {prepareRecipePreview} from '../src/core/skill-recipe.js';
import {buildStageAtlas} from '../src/core/stage-atlas.js';

function work(...rows){
  let doc=createLayerDocument();
  doc.seed=41;
  for(const [effect,patch={},motion] of rows){
    doc=addEffect(doc,effect,'impact').document;
    const cue=doc.cues.at(-1);
    if(motion)cue.options.motion=motion;
    Object.assign(cue,patch);
  }
  return doc;
}
const starts=doc=>doc.cues.map(c=>c.delay);
const ids=doc=>doc.cues.map(c=>c.id);
function pictures(doc){
  const {recipe,scenario}=compileGuidedDocument(doc),run=prepareRecipePreview(recipe);
  return n=>Buffer.from(run(scenario.id,n/30,recipe.preview).rgba);
}
const samePictures=(a,b,frames,message)=>{
  const one=pictures(a),two=pictures(b);
  for(const n of frames)assert.ok(one(n).equals(two(n)),message+' '+n);
};
const plain=doc=>({...doc,cues:doc.cues.map(({group,...cue})=>cue)});

test('one, two and twelve pictures are exact, and a hundred moves later still are',()=>{
  for(const step of [1,2,12]){
    let at=frameTime(26);
    for(let i=1;i<=100;i++){at=moveFrames(at,step);assert.equal(at,(26+i*step)/30);}
    for(let i=0;i<100;i++)at=moveFrames(at,-step);
    assert.equal(at,26/30);
  }
  // What used to be kept: two decimals.
  assert.notEqual(shiftTiming({delay:26/30,duration:1},{},'delay',2/30).delay,28/30);
  assert.equal(shiftFrames({delay:26/30,duration:1},{},'delay',2).delay,28/30);
  assert.equal(settleSum(.866666667),26/30);
  assert.equal(settleSum(.1+.2),.3);
});

test('a time is shown in both units and is never changed by that',()=>{
  assert.equal(bothText(26/30),'0.867초 (26장)');
  assert.equal(frameText(.7333),'22장');
  assert.equal(frameText(.87),'26.1장');
  assert.equal(frameText(.8671),'26.01장');
  assert.deepEqual(framesOf(.12),{count:3.6,exact:false});
  for(const time of [.87,.8667,.12,26/30]){
    assert.equal(moveFrames(time,0),time);
    assert.equal(stepFrames(time,0),time);
    assert.deepEqual(shiftFrames({delay:time,duration:1},{},'delay',0),{});
  }
});

test('one layer comes to lie on a picture; trimming keeps its end and its limits',()=>{
  assert.equal(stepFrames(.87,1),27/30);
  assert.equal(stepFrames(.87,-1),26/30);
  const cue={delay:10/30,duration:20/30};
  assert.deepEqual(shiftFrames(cue,{},'trim',3),{delay:13/30,duration:17/30});
  assert.deepEqual(shiftFrames(cue,{},'trim',-20),{delay:0,duration:1});
  assert.deepEqual(shiftFrames(cue,{},'duration',1),{duration:21/30});
  assert.deepEqual(shiftFrames(cue,{minDuration:1/120},'duration',-40),{duration:1/30});
  assert.deepEqual(shiftFrames(cue,{},'duration',-40),{duration:2/30});
  assert.deepEqual(shiftFrames(cue,{},'delay',-40),{delay:0});
  assert.deepEqual(shiftFrames(cue,{},'delay',400),{delay:3});
  // The length of a material is kept with four decimals. Moving its start leaves it alone.
  assert.deepEqual(shiftFrames({delay:0,duration:.7333},{},'delay',2),{delay:2/30});
  // An end between two pictures stays where it is.
  const trimmed=shiftFrames({delay:.1,duration:.52},{},'trim',2);
  assert.equal(trimmed.delay,5/30);
  assert.ok(Math.abs(trimmed.delay+trimmed.duration-.62)<1e-9);
});

test('several layers move by one distance, also at both ends of the time',()=>{
  const rows=[{id:'a',delay:.12,limit:3},{id:'b',delay:26/30,limit:3},{id:'c',delay:1,limit:3}];
  const gaps=map=>{const [a,b,c]=map.values();return [b-a,c-b];};
  const before=[26/30-.12,1-26/30];
  for(const distance of [{frames:12},{frames:-2},{frames:-90},{frames:900},{seconds:.1},{seconds:-9},{seconds:9}]){
    const moved=moveTogether(rows,distance);
    gaps(moved).forEach((gap,i)=>assert.ok(Math.abs(gap-before[i])<2e-9,JSON.stringify(distance)));
    assert.ok([...moved.values()].every(t=>t>=0&&t<=3));
  }
  // In pictures the group stops at the last whole one, so that the way back ends where it began.
  let there=rows;
  for(const frames of [-90,3,900,-900,3])there=[...moveTogether(there,{frames})].map(([id,delay])=>({id,delay,limit:3}));
  assert.deepEqual(there.map(r=>r.delay),[.12,26/30,1]);
  assert.equal(moveTogether(rows,{seconds:-9}).get('a'),0);
});

test('grouping and ungrouping write nothing but the group, and draw the same',async()=>{
  const doc=work(['kit-fire-grain',{delay:0,offsetX:12},'burst.round'],['flash',{delay:.12}],['smoke',{delay:2/30,offsetY:-9}],['kit-stone-facet',{delay:4/30},'stones.fireball']);
  setKey(doc.cues[1],{...neutralKey,x:-16});
  setKey(doc.cues[1],{...neutralKey,time:1,x:16,opacity:.4});
  const saved=serializeGuidedDocument(doc),members=ids(doc).slice(1);
  const {document:grouped,name,id}=groupLayers(doc,members);
  assert.equal(serializeGuidedDocument(doc),saved);
  assert.equal(name,'묶음 1');
  assert.deepEqual(plain(grouped),doc);
  assert.deepEqual(groupOf(grouped,members[0]),{id,name,ids:members});
  assert.equal(groupOf(grouped,doc.cues[0].id),null);
  assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(grouped)),grouped);
  samePictures(doc,grouped,[0,3,6,12,20],'grouped');
  const [a,b]=await Promise.all([doc,grouped].map(d=>buildStageAtlas(compileGuidedDocument(d))));
  assert.deepEqual(a.metadata.frames,b.metadata.frames);
  assert.ok(Buffer.from(a.rgba).equals(Buffer.from(b.rgba)));
  const loose=ungroupLayers(grouped,[id]);
  assert.equal(loose.count,3);
  assert.equal(serializeGuidedDocument(loose.document),saved);
  assert.throws(()=>groupLayers(doc,members.slice(0,1)),/두 개/);
  // Copied as a whole, a group is another group.
  const pasted=pasteLayers(grouped,copyLayers(grouped,members));
  assert.deepEqual(groupsOf(pasted.document).map(g=>g.ids),[members,pasted.ids]);
});

test('groups that are already there are kept, with the seeds of their layers',()=>{
  const doc=work(['smoke'],['embers',{delay:.1}],['flash',{delay:.2}],['smoke',{delay:.3}]);
  const old={id:'batch-1',name:'어설트 라이플'};
  doc.cues[0].group={...old,seed:900};
  doc.cues[1].group={...old,seed:901};
  const all=ids(doc);
  assert.throws(()=>groupLayers(doc,[all[1],all[2]]),/「어설트 라이플」 묶음/);
  const {document:both}=groupLayers(doc,all.slice(2));
  assert.deepEqual(both.cues.slice(0,2),doc.cues.slice(0,2));
  assert.deepEqual(groupsOf(both).map(g=>[g.id,g.ids]),[['batch-1',all.slice(0,2)],['batch-2',all.slice(2)]]);
  // Their seeds are not the one of the work. Without them the picture would be another one.
  const loose=changeLayer(doc,all[0],'ungroup').document;
  assert.deepEqual(groupsOf(loose),[]);
  assert.deepEqual(loose.cues.slice(0,2).map(c=>seedTarget(loose,c.id)).map(t=>[t.type,t.value]),[['group',900],['group',901]]);
  assert.notEqual(loose.cues[0].group.id,loose.cues[1].group.id);
  samePictures(doc,loose,[3,8,14],'ungrouped');
  const dropped=structuredClone(doc);
  for(const cue of dropped.cues)delete cue.group;
  assert.ok(!pictures(doc)(8).equals(pictures(dropped)(8)));
  // Put together again, each still with its own.
  const again=groupLayers(loose,all.slice(0,2)).document;
  assert.deepEqual(again.cues.slice(0,2).map(c=>c.group.seed),[900,901]);
  samePictures(doc,again,[3,8,14],'grouped again');
  // A copy of one of them is no member, and draws what it is a copy of.
  const copy=changeLayer(doc,all[0],'duplicate').document;
  assert.equal(groupOf(copy,copy.cues[1].id),null);
  assert.equal(copy.cues[1].group.seed,900);
});

test('fireball: explosion and debris two pictures apart go twelve pictures on, and nothing else does',()=>{
  const doc=work(['kit-fire-ball',{duration:12/30}],['kit-fire-grain',{delay:12/30},'burst.round'],['kit-stone-facet',{delay:14/30},'stones.fireball']);
  const {document,id}=groupLayers(doc,ids(doc).slice(1));
  const moved=editLayers(document,groupsOf(document)[0].ids,'shift',12,'frame');
  assert.deepEqual(starts(moved),[0,24/30,26/30]);
  assert.deepEqual(moved.cues[0],doc.cues[0]);
  assert.deepEqual(moved.cues.map(c=>c.duration),doc.cues.map(c=>c.duration));
  assert.equal(moved.cues[1].group.id,id);
  const before=pictures(document),after=pictures(moved);
  for(const n of [12,13,14,15,20,40])assert.ok(before(n).equals(after(n+12)),'picture '+n);
  assert.throws(()=>editLayers(moved,ids(doc).slice(1),'shift',80,'frame'),/범위/);
  assert.deepEqual(starts(editLayers(moved,ids(doc).slice(1),'shift',-12,'frame')),starts(doc));
});

test('ground pound: one layer of a group is replaced and goes on with the others',()=>{
  const doc=work(['kit-stone-facet',{delay:4/30},'stones.ground'],['kit-smoke-grain',{delay:6/30,offsetX:-8},'dust.ground'],['part-ring',{delay:4/30}]);
  const {document}=groupLayers(doc,ids(doc)),next=replaceEffect(document,doc.cues[1].id,'kit-smoke-curl');
  const swapped=next.document??next;
  assert.equal(swapped.cues[1].effect,'kit-smoke-curl');
  assert.deepEqual([swapped.cues[1].delay,swapped.cues[1].offsetX,swapped.cues[1].group],[6/30,-8,document.cues[1].group]);
  assert.deepEqual([swapped.cues[0],swapped.cues[2]],[document.cues[0],document.cues[2]]);
  const moved=editLayers(swapped,ids(swapped),'shift',5,'frame');
  assert.deepEqual(starts(moved),[9/30,11/30,9/30]);
  for(const [i,cue] of moved.cues.entries())assert.deepEqual({...cue,delay:swapped.cues[i].delay},swapped.cues[i]);
  assert.equal(effectById('kit-smoke-curl').id,'kit-smoke-curl');
});
