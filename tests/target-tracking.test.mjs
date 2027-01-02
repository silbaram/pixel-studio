import test from 'node:test';
import assert from 'node:assert/strict';
import {createEasyDocument} from '../studio/easy/easy-model.js';
import {prepareStage,castSequence,createStagePlayer} from '../studio/combat/stage-playback.js';
import {practiceTarget,practiceTargets,separation} from '../src/core/flight-pattern.js';
import {trialTargets,firstReply} from '../studio/combat/target-tracking.js';

const origin={x:65,y:139},target=practiceTarget(338,139),radius=13;
const stageFor=(path,extra={})=>prepareStage({...createEasyDocument(),seed:5,flight:{path,count:1,interval:.18,links:0,...extra}});
const cast=(stage,targets,options={})=>castSequence(stage,1,origin,targets(0)[0],target,radius,{speed:260,targets,...options});
const point=({at,event:e})=>[at,e.x,e.y].map(v=>+v.toFixed(6));
const contacts=run=>run.events.filter(a=>a.score);

test('moving target baseline: only homing turns after the target at this phase',()=>{
  const targets=t=>practiceTargets(target,3,true,t+.78);
  for(const [path,mid,end,hits] of [
    ['straight',[.39518,167.375,147.73168],[1.053812,338,162.284481],0],
    ['curve',[.46069,167.375,80.23168],[1.223321,338,162.284481],0],
    ['follow',[.4,168.620142,147.876534],[1.006493,325.682746,145.662295],1]
  ]){
    const run=cast(stageFor(path),targets);
    assert.deepEqual(point(run.events[12]),mid);
    assert.deepEqual(point(run.events.at(-1)),end);
    assert.equal(contacts(run).length,hits);
    if(hits){
      const {at,event,targetIndex}=contacts(run)[0];
      assert.equal(targetIndex,0);
      assert.ok(Math.abs(separation(event,targets(at)[0])-radius)<1e-5);
      assert.equal(event.groundY,targets(at)[0].groundY);
    }
  }
});

const trial=(delay=4,mode='normal',smooth=true)=>({delay,mode,smooth});
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b);

test('same trajectories and hit metadata, regardless of smoothing, packet delay and frame rate',()=>{
  for(const path of ['straight','curve','follow']){
    const stage=stageFor(path,{count:2,links:2});
    const saved=structuredClone(stage.doc);
    for(const n of [1,2,3])for(const speed of [60,260,1200])for(const outcome of ['auto','cancel','miss']){
      const targets=t=>trialTargets(target,n,true,t,'normal',260,speed);
      const original=cast(stage,targets,{speed,outcome});
      for(const delay of [0,4,8])for(const smooth of [false,true]){
        const options={speed,outcome,trial:trial(delay,'normal',smooth)};
        const run=cast(stage,targets,options);
        assert.equal(contacts(run).length,contacts(original).length);
        if(outcome!=='auto')assert.equal(contacts(run).length,0);
        const byId=new Map();
        for(const action of run.events){
          const {event:e,at}=action;
          const prev=byId.get(e.entityId);
          assert.equal(e.sequence,(prev?.event.sequence??0)+1);
          assert.ok(!prev||prev.at<=at&&prev.event.type!=='end');
          assert.ok(Number.isFinite(e.x+e.y+e.angle));
          byId.set(e.entityId,action);
        }
        for(const {event} of byId.values())assert.equal(event.type,'end');
        for(const {at,targetIndex,event:e} of contacts(run)){
          const expected=contacts(original).find(a=>a.event.entityId===e.entityId);
          close(at,expected.at+delay/30);
          assert.equal(targetIndex,expected.targetIndex);
          for(const key of ['x','y','angle','groundY'])close(e[key],expected.event[key]);
        }
        const hits=[];
        const player=createStagePlayer(stage,{...options,origin,target,radius,targets:ms=>targets(ms/1000),
          onHit:(t,i)=>hits.push([t,i])});
        assert.ok(player.cast(targets(0)[0],0));
        for(const ms of [0,21,87,601,901,1109,1120,1842,3121,7121,10000])player.advance(ms);
        const done=player.advance(40000);
        assert.equal(done.stats.rejected,0);
        assert.equal(done.stats.activeProjectiles+done.stats.activeImpacts+done.stats.activeTrails,0);
        assert.equal(player.playing,false);
        assert.deepEqual(hits,contacts(run).map(a=>[a.at*1000,a.targetIndex]));
      }
    }
    assert.deepEqual(stage.doc,saved);
  }
});

test('smoothing advances instead of holding, recovers after dodge and never steers a straight shot',()=>{
  const stage=stageFor('straight');
  const sequence=(mode,smooth)=>cast(stage,t=>trialTargets(target,1,false,t,mode,260,260),
    {trial:trial(8,mode,smooth)}).events.filter(a=>a.event.type==='move'&&!a.event.teleport).map(a=>a.event);
  const positions=smooth=>sequence('normal',smooth).map(e=>Math.round(e.x));
  const still=xs=>xs.filter((x,i)=>i>0&&x===xs[i-1]).length;
  assert.ok(still(positions(false))>=6);
  assert.ok(still(positions(true))<=2);
  assert.ok(Math.abs(positions(true).at(-1)-325)<=3);
  const dodge=sequence('dodge',true);
  assert.ok(dodge.every(p=>p.y===139));
  const steps=dodge.slice(1).map((p,i)=>p.x-dodge[i].x);
  assert.ok(steps[22]<6&&steps[26]>8);
  const targets=t=>trialTargets(target,1,false,t,'dodge',260,260);
  assert.equal(contacts(cast(stage,targets,{trial:trial(4,'dodge')})).length,0);
  assert.equal(contacts(cast(stageFor('follow'),targets,{trial:trial(4,'dodge')})).length,1);
});

test('a lost or late confirmation never starts a chain, a retry can score only once per target',()=>{
  assert.deepEqual(firstReply(1,[1,1.1]),{at:1,lost:true});
  assert.deepEqual(firstReply(1,[.8,.8,.9]),{at:.8,lost:false});
  const stage=stageFor('follow',{links:2});
  const targets=t=>practiceTargets(target,3,true,t);
  for(const mode of ['late','lost','retry']){
    const hits=[],replies=[];
    const player=createStagePlayer(stage,{origin,target,radius,targets:t=>targets(t/1000),speed:260,
      trial:trial(4,mode),onHit:(t,i)=>hits.push(i),onReceipt:r=>replies.push(r)});
    player.cast(target,0);
    player.advance(1000);
    assert.equal(hits.length+replies.length,0);
    const end=player.advance(9000);
    player.advance(10000);
    assert.equal(replies.length,1);
    assert.equal(replies[0].lost,mode!=='retry');
    assert.equal(end.stats.activeProjectiles,0);
    assert.equal(end.lifecycles.length,mode==='retry'?3:1);
    assert.deepEqual(hits.sort(),mode==='retry'?[0,1,2]:[]);
  }
});

test('observations alone drive prior frames, correction never bridges the smoke trail',()=>{
  const stage=stageFor('straight'),targets=()=>[target];
  const prior=outcome=>cast(stage,targets,{outcome,trial:trial(8)}).events
    .filter(a=>a.at<.77).map(point);
  assert.deepEqual(prior('auto'),prior('cancel'));
  const corrected=cast(stage,targets,{trial:trial(4,'correct')});
  const receipt=contacts(corrected)[0];
  const move=corrected.events.at(-3);
  assert.equal(move.event.teleport,true);
  assert.equal(move.at,receipt.at);
  close(move.event.x,325);
  assert.ok(corrected.events.at(-4).event.x<320);
  const player=createStagePlayer(stage,{origin,target,radius,targets,speed:260,trial:trial(4,'correct')});
  player.cast(target,0);
  const before=player.advance(receipt.at*1000-.1),after=player.advance(receipt.at*1000+.1);
  assert.equal(before.stats.activeProjectiles,1);
  assert.equal(after.stats.activeProjectiles,0);
  assert.ok(after.trails.every(t=>before.trails.some(u=>t.id===u.id&&u.x===t.x&&u.y===t.y)));
});

test('high-speed off-center clicks can cross a target in one frame without tunneling',()=>{
  const stage=stageFor('straight');
  const run=castSequence(stage,1,origin,{x:450,y:139},target,radius,{speed:1200,
    targets:()=>[target,practiceTarget(388,139)],trial:trial(4)});
  assert.deepEqual(contacts(run).map(a=>a.targetIndex),[0]);
  // The first contact search bisects a segment of at most 40 px 22 times.
  const error=contacts(run)[0].event.x-325;
  assert.ok(error>=0&&error<=40/2**22);
  assert.throws(()=>cast(stage,()=>[target],{trial:trial(99)}));
});

test('short and fast approaches still reach the edge without a long final jump',()=>{
  const stage=stageFor('straight');
  for(const distance of [30,60,260,370])for(const speed of [60,260,360,1200])for(const delay of [4,8]){
    const aim=practiceTarget(origin.x+radius+distance,139);
    const run=cast(stage,()=>[aim],{speed,trial:trial(delay)});
    const hit=contacts(run)[0].event;
    const delta=hit.x-run.events.at(-4).event.x;
    assert.ok(delta>=-3.001&&delta<=6,[distance,speed,delay,delta].join('/'));
  }
});

// Display samples up to the delivery, excluding the correction drawn with it.
function approach(stage,{mode='normal',outcome='auto',moving=false,distance,speed,delay}){
  const center=practiceTarget(origin.x+radius+distance,139);
  const targets=t=>trialTargets(center,1,moving,t,mode,distance,speed);
  const play=trial=>castSequence(stage,1,origin,targets(0)[0],center,radius,{speed,outcome,targets,trial}).events;
  const real=play().at(-1),events=play(trial(delay,mode)),hit=events.some(a=>a.score);
  const shown=events.filter(a=>['shot','move'].includes(a.event.type)&&!a.event.teleport).map(a=>a.event);
  let still=0;
  while(still<shown.length-1&&separation(shown.at(-1-still),shown.at(-2-still))<.3)still++;
  return {hit,still,gap:separation(real.event,shown.at(-1))};
}
const conditions=[];
for(const moving of [false,true])for(const distance of [60,130,260,370])for(const speed of [130,260,500,1200])
  for(const delay of [4,8])conditions.push({moving,distance,speed,delay});

test('a miss eases into the end of its range instead of hovering or vanishing beside a target it passed',()=>{
  for(const path of ['straight','curve','follow']){
    const stage=stageFor(path);
    for(const kind of [{},{mode:'dodge'},{outcome:'miss'}])for(const condition of conditions){
      const {hit,still,gap}=approach(stage,{...kind,...condition});
      if(hit)continue;
      assert.ok(still<=4&&gap<=10,JSON.stringify({path,...kind,...condition,still,gap}));
    }
  }
  const {hit,gap}=approach(stageFor('curve'),{mode:'dodge',distance:130,speed:260,delay:4});
  assert.ok(!hit&&gap<6,'curve past a dodging target: '+gap);
});

test('the final correction stays short on moving targets along every path',()=>{
  for(const [path,limit] of [['straight',5.5],['curve',7],['follow',8.5]]){
    const stage=stageFor(path);
    let hits=0;
    for(const mode of ['normal','dodge'])for(const condition of conditions){
      const {hit,gap}=approach(stage,{mode,...condition});
      if(!hit)continue;
      hits++;
      assert.ok(gap<=limit,JSON.stringify({path,mode,...condition,gap}));
    }
    assert.ok(hits>50);
  }
});
