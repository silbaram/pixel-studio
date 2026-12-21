import test from 'node:test';
import assert from 'node:assert/strict';
import {drawFlowOrb,plumeMotion} from '../tools/material-research/orb-flow.js';
import {orbStudy} from '../tools/material-research/orb-study.js';
import {scene,standalone,cycle} from '../tools/material-research/combinations/forms.js';

const seeds=[53,5,17,79,3,73];
const fire={orb:'fire',trail:'fire',burst:'fire'};
const bright=c=>.2126*(c&255)+.7152*((c>>>8)&255)+.0722*((c>>>16)&255)>200;
const degrees=path=>plumeMotion(path).tilt*180/Math.PI;
const changes=(a,b)=>{
  let d=0;
  for(let i=0;i<a.length;i++)if(a[i]!==b[i])d++;
  return d;
};

test('hot area is stable across seeds and surface chatter falls without freezing the loop',()=>{
  for(const seed of seeds){
    const study=orbStudy(seed);
    let total=0,delta=0,previousDelta=0;
    for(let n=0;n<cycle;n++){
      const {core,flow,surface}=study.read(n);
      const prev=study.read((n+cycle-1)%cycle);
      const step=changes(flow.color,prev.flow.color);
      assert.ok(step>0);
      delta+=step;
      previousDelta+=changes(surface.color,prev.surface.color);
      let tips=0,white=0;
      for(let i=0;i<flow.color.length;i++){
        const pixel=flow.color[i];
        if(bright(pixel))total++;
        if(pixel===0xffffffff)white++;
        if(core.color[i]&&core.color[i]!==pixel)assert.fail('interior differs');
        if(!pixel&&flow.light[i]!==core.light[i])assert.fail('light differs');
        if(!core.color[i]&&pixel)tips++;
      }
      assert.ok(tips>0&&white>0);
    }
    // The review compares average bright pixel counts, not pure white or
    // a fixed per-frame quota. Preserve natural variation inside the cycle.
    assert.ok(total/cycle>=280&&total/cycle<=330);
    assert.ok(delta<previousDelta*.6);
    const part=standalone('orb','fire',seed,0);
    assert.deepEqual(drawFlowOrb({...part,age:cycle}).surface,study.read(0).flow);
  }
});

test('the plume uses recent displacements and eases through both rounded turns',()=>{
  const {states,stop}=scene(fire,'bend',53);
  const tilt=states.slice(0,stop).map(s=>degrees(s.parts.trail?.path));
  assert.equal(tilt[0],0);
  assert.deepEqual([tilt[10],tilt[23],tilt[35]].map(Math.round),[55,45,35]);
  for(let i=1;i<stop;i++){
    assert.ok(Math.abs(tilt[i]-tilt[i-1])<(i<=8?11:4));
  }
  const {orb,trail}=states[25].parts;
  assert.deepEqual(drawFlowOrb({...orb,angle:180},trail.path.slice(0,9)),drawFlowOrb(orb,trail.path));
  assert.equal(degrees([{x:0,y:0},{x:0,y:0}]),0);
  assert.equal(degrees(Array.from({length:9},(_,i)=>({x:7*i,y:0}))),-45);
});

function checkHead(frame,pivot,motion){
  const {color,w}=frame;
  const remaining=new Set();
  for(let i=0;i<color.length;i++)if(color[i]){
    const x=i%w-pivot.x,y=Math.floor(i/w)-pivot.y;
    const r=Math.hypot(x,y);
    if(motion.wind===1&&r>24)assert.fail('flight plume extends into distant wake');
    remaining.add(i);
  }
  const origin=pivot.y*w+pivot.x;
  assert.ok(remaining.delete(origin));
  const stack=[origin];
  const offsets=[-w-1,-w,-w+1,-1,1,w-1,w,w+1];
  while(stack.length){
    const i=stack.pop();
    for(const d of offsets)if(remaining.delete(i+d))stack.push(i+d);
  }
  assert.equal(remaining.size,0,'no sparks fixed to a flying head');
}

for(const route of ['normal','bend'])test('bounded fire tips follow the same wake · '+route,()=>{
  let exposed=0,lost=0,maxLoss=0;
  for(const seed of seeds){
    const study=orbStudy(seed,route);
    const {states}=scene(fire,route,seed);
    for(let n=study.length-1;n>=0;n--){
      const {pivot,trail,core,flow}=study.read(n);
      const {orb,trail:history}=states[n].parts;
      const path=history?.path??[],motion=plumeMotion(path);
      checkHead(flow,pivot,motion);
      assert.deepEqual(flow,drawFlowOrb(orb,path).surface);
      let count=0;
      for(let i=0;i<core.color.length;i++){
        if(core.color[i]){
          if(core.color[i]!==flow.color[i])assert.fail('core changed');
          const x=i%core.w-pivot.x,y=Math.floor(i/core.w)-pivot.y;
          if(y>=0||motion.wind===1&&motion.backX*x+motion.backY*y<=0){
            if(Math.hypot(x,y)>16.45)assert.fail('rough leading or bottom edge');
          }
        }else if(trail?.color[i]){
          exposed++;
          if(flow.color[i])count++;
        }
      }
      maxLoss=Math.max(maxLoss,count);
      lost+=count;
      if(route==='bend'&&seed===79&&n===33)assert.equal(count,15);
    }
  }
  // Regression snapshot only. A smaller overlap alone cannot decide preference.
  assert.deepEqual([lost,exposed,maxLoss],route==='normal'?[816,94843,16]:[1747,116964,28]);
});
