import test from 'node:test';
import assert from 'node:assert/strict';
import {createCatalogCueProject,createGuidedCue,compileGuidedDocument,parseGuidedDocument,
  serializeGuidedDocument,validateGuidedDocument} from '../src/core/guided-authoring.js';
import {renderProject} from '../src/core/runtime.js';
import {prepareLiveScene} from '../src/core/skill-recipe.js';
import {addEffect,createStarterSkill,cueFocusTime} from '../studio/easy/easy-model.js';
import {createLayerDocument} from '../studio/easy/layer-model.js';
import {composeMaterials,materialRows} from '../studio/easy/material-model.js';
import {createStagePlayer,prepareStage} from '../studio/combat/stage-playback.js';

const make=(patch={},duration=.65)=>{
  const cue=createGuidedCue('part-ring');
  Object.assign(cue.options,patch);
  cue.duration=duration;
  return createCatalogCueProject(cue,42);
};
const sample=(project,q=.36)=>renderProject(project,project.duration*q);
const plain={glow:0};
const extent=(patch,q)=>sample(make({...plain,...patch}),q).stats.bounds;

test('one ring renderer changes silhouette, motion, glow, repetition and colour independently',()=>{
  const base=make(),frame=sample(base);
  for(const patch of [{radius:88},{width:12},{color:'#ffa123'},{aspect:29},{count:3},{ease:1},{opacity:.5},{glow:0}]){
    const variant=make(patch);
    assert.equal(variant.source,base.source);
    assert.notDeepEqual(sample(variant).rgba,frame.rgba);
  }
  const off=sample(make(plain));
  assert.deepEqual(off.frame.color,frame.frame.color);
  assert.equal(off.stats.lightPixels,0);
  assert.ok(frame.stats.lightPixels>0);
  assert.equal(sample(make({opacity:0})).stats.bounds,null);
  assert.ok(extent({aspect:48}).height>extent({aspect:7}).height);
  assert.ok(extent({radius:138}).width>extent({radius:30}).width);
  assert.ok(extent({ease:5},.2).width>extent({ease:1},.2).width);
  assert.ok(sample(make({width:14})).stats.colorPixels>sample(make({width:1})).stats.colorPixels);
  assert.deepEqual(sample(make({},1.3)).rgba,frame.rgba);
  assert.notDeepEqual(renderProject(make({},1.3),.2).rgba,renderProject(base,.2).rgba);
  assert.equal(sample(base,1).stats.bounds,null);
});

test('the front and rear split both passes exactly, including the two glowing tips',()=>{
  const options={aspect:15,count:3,glow:1.5,opacity:.75};
  const projects=['전체 고리','앞쪽 절반','뒤쪽 절반'].map(style=>make({...options,style}));
  for(const t of [0,.12,.31,.47,.72,.91]){
    const [whole,near,far]=projects.map(p=>sample(p,t));
    const mid=whole.width*whole.height/2;
    for(const channel of ['color','light']){
      const full=whole.frame[channel],a=near.frame[channel],b=far.frame[channel];
      assert.ok(!a.subarray(0,mid).some(Boolean)&&!b.subarray(mid).some(Boolean));
      assert.deepEqual(a.subarray(mid),full.subarray(mid));
      assert.deepEqual(b.subarray(0,mid),full.subarray(0,mid));
    }
  }
});

test('thin and thick ground rings remain centred, visible and within source bounds over time',()=>{
  for(const [radius,width,aspect,count,ease] of [[30,1,7,1,1],[138,14,48,3,5],[138,1,7,3,3],[30,14,48,2,5]]){
    const project=make({radius,width,aspect,count,ease,glow:1.5},1);
    for(let i=0;i<30;i++){
      const frame=sample(project,i/30);
      assert.ok(frame.stats.colorPixels>0);
      assert.equal(frame.stats.clipped,false);
      const {x,y,width:w,height:h}=frame.stats.bounds;
      assert.equal(x*2+w,project.width);
      assert.equal(y*2+h,project.height);
    }
  }
});

test('ring travel controls the radius separately from age and keeps both halves aligned',()=>{
  const inward={expansion:'안쪽으로',ease:1.5},returning={expansion:'퍼졌다 모이기',ease:1.5};
  assert.ok(extent(inward,.2).width>extent(inward,.8).width);
  assert.ok(extent(returning,.5).width>extent(returning,.2).width);
  assert.ok(extent(returning,.5).width>extent(returning,.8).width);
  const options={...returning,count:3,spacing:10,ending:'중심으로 수축',accentColor:'#ff927a'};
  const [full,near,far]=['전체 고리','앞쪽 절반','뒤쪽 절반'].map(style=>make({...options,style}));
  for(const time of [.18,.39,.72,.85,.94]){
    const frames=[full,near,far].map(project=>sample(project,time).frame);
    for(const pass of ['color','light']){
      const [one,a,b]=frames.map(f=>f[pass]);
      const mid=one.length/2;
      assert.deepEqual(one.subarray(0,mid),b.subarray(0,mid));
      assert.deepEqual(one.subarray(mid),a.subarray(mid));
      assert.ok(!a.subarray(0,mid).some(Boolean)&&!b.subarray(mid).some(Boolean));
    }
  }
});

test('a single ring stays connected without relying on glow, including at flat tips',()=>{
  for(const [radius,width,aspect] of [[104,7,22],[138,1,7],[138,1,48],[30,1,7],[30,14,7],[118,10,32]]){
    const project=make({radius,width,aspect,glow:0});
    for(let i=0;i<30;i++){
      const {frame,stats}=sample(project,i/30);
      assert.ok(!stats.clipped&&stats.colorPixels>0);
      // Flood the opaque and translucent colour pixels, including diagonal neighbours.
      const {color,w}=frame,stack=[color.findIndex(Boolean)];
      color[stack[0]]=0;
      const steps=[-w-1,-w,-w+1,-1,1,w-1,w,w+1];
      while(stack.length){
        const k=stack.pop();
        for(const step of steps)if(color[k+step]){
          color[k+step]=0;
          stack.push(k+step);
        }
      }
      assert.ok(!color.some(Boolean),JSON.stringify({radius,width,aspect,i}));
    }
  }
});

test('ring is opt-in, keeps old starters, survives edits, and rejects malformed settings',()=>{
  const doc=createLayerDocument(),mode={type:'add',stage:'impact'},rows=materialRows(doc,mode,2);
  for(const row of rows)row.enabled=row.id==='part-ring';
  const {document:edited,cueId}=composeMaterials(doc,mode,rows);
  const cue=edited.cues[0];
  assert.equal(cue.options.style,'전체 고리');
  Object.assign(cue.options,{count:3,width:11,glow:1.4,ease:2.1,aspect:31});
  cue.duration=1.5;
  const next=parseGuidedDocument(serializeGuidedDocument(edited));
  assert.deepEqual(next,edited);
  const {scenario,recipe}=compileGuidedDocument(next);
  const original=compileGuidedDocument(edited).recipe.assets[0].project;
  const restored=recipe.assets[0].project;
  for(let i=0;i<45;i++){
    const a=sample(original,i/45),b=sample(restored,i/45);
    assert.deepEqual(a.frame.color,b.frame.color);
    assert.deepEqual(a.frame.light,b.frame.light);
  }
  const t=cueFocusTime(cue,scenario);
  assert.ok(t>cue.duration*.38&&t<cue.duration*.62);
  const swap={type:'replace',cueId,keepStyle:true};
  assert.deepEqual(composeMaterials(edited,swap,materialRows(edited,swap)).document,edited);
  const twice=addEffect(edited,'part-ring','impact').document;
  assert.equal(twice.cues[1].options.count,1);
  assert.deepEqual(twice.cues[0],cue);
  for(const bad of [{count:1.5},{count:4},{aspect:0},{ease:Infinity},{width:15},{glow:-1},{radius:139},{style:'wrong'},{draw:'code'}]){
    const invalid=structuredClone(edited);
    Object.assign(invalid.cues[0].options,bad);
    assert.throws(()=>validateGuidedDocument(invalid));
  }
});

test('a skill ring waits for actual contact and stays at the contact point',()=>{
  const {document,cueId}=addEffect(createStarterSkill(),'part-ring','impact');
  const origin={x:60,y:128},stage=prepareStage(document),radius=13,speed=260;
  for(const distance of [130,260]){
    const target={x:origin.x+distance+radius,y:128},hits=[];
    const player=createStagePlayer(stage,{origin,target,radius,speed,onHit:at=>hits.push(at)});
    const draw=prepareLiveScene(stage.recipe);
    const ringAt=ms=>draw(player.advance(ms),{width:480,height:216,pickRegions:true}).stats.regions.find(r=>r.id===cueId);
    const impact=1000+distance/speed*1000;
    player.cast(target,1000);
    assert.equal(ringAt(impact-20),undefined);
    const ring=ringAt(impact+170);
    assert.deepEqual(hits,[impact]);
    assert.ok(ring&&!ring.empty);
    assert.equal(ring.x,target.x-radius);
    assert.equal(ring.y,target.y);
    assert.equal(ringAt(impact+700),undefined);
  }
});
