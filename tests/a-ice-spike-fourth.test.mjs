import test from 'node:test';
import assert from 'node:assert/strict';
import {clearFrame,createFrame,createFx} from '../upstream/src/core/fx.js';
import * as spikes from '../upstream/src/fx/ice/ice-spikes.js';
import {frames,fps,width,height,x,y} from '../tools/material-research/ice-analysis.js';
import {spikeStudy} from '../tools/material-research/ice-spike-paint.js';
import {spikeFourth} from '../tools/material-research/ice-spike-fourth.js';

const seeds=[5,3,17,73,53,79];
const white=pixels=>pixels.reduce((sum,v)=>sum+Number(v===0xffffffff),0);
const changes=(a,b)=>a.reduce((sum,v,i)=>sum+Number(v!==b[i]),0);

// Count runs of one colour. Many tiny runs mean the blade reads as stripes.
function patches(color){
  const seen=new Uint8Array(color.length);
  let count=0;
  for(let i=0;i<color.length;i++){
    if(!(color[i]>>>24)||seen[i])continue;
    count++;
    const stack=[i];
    seen[i]=1;
    while(stack.length){
      const j=stack.pop();
      for(const k of [j-1,j+1,j-width,j+width]){
        if(k<0||k>=color.length||seen[k]||color[k]!==color[i])continue;
        if(Math.abs(k%width-j%width)>1)continue;
        seen[k]=1;
        stack.push(k);
      }
    }
  }
  return count;
}

test('fourth spikes keep the native simulation, coverage, white cues and light for all 90 frames',()=>{
  for(const seed of seeds){
    const draw=spikeFourth(seed),fx=createFx(spikes,{seed});
    const expected=createFrame(width,height,-x,-y);
    for(let n=0;n<frames;n++){
      fx.draw(clearFrame(expected));
      const {original,variant}=draw(n);
      const label='seed '+seed+', frame '+n;
      assert.deepEqual(original,expected,label);
      assert.deepEqual(variant.light,expected.light,label);
      assert.ok(variant.color.every((v,i)=>v>>>24===expected.color[i]>>>24),label);
      if(n===41||n===42)assert.deepEqual(variant.color,expected.color,label);
      fx.update(1/fps);
    }
  }
});

test('fourth spikes return to two broad planes with fewer colour runs than the third paint',()=>{
  for(const seed of seeds){
    const third=spikeStudy(seed),fourth=spikeFourth(seed);
    for(const n of [22,47]){
      const {original,variant:round3}=third(n,'body');
      const round4=fourth(n,'body').variant;
      const [a,b,c]=[original,round3,round4].map(f=>patches(f.color));
      assert.ok(c<b,'frame '+n+' seed '+seed+': '+c+' >= '+b);
      if(n===22)assert.ok(c<=a*1.2,'frame 22 seed '+seed+': '+c+' against '+a);
    }
  }
});

test('fourth spikes keep white tips at rest and let the moving reflection outshine them',()=>{
  for(const seed of seeds){
    const draw=spikeFourth(seed);
    const still=draw(16,'body').variant.color.slice();
    for(let n=17;n<=22;n++)assert.deepEqual(draw(n,'body').variant.color,still);
    const rest=white(still),native=white(draw(22,'body').original.color);
    assert.ok(rest>0&&rest<native/3,'rest white '+rest+' against '+native);
    let peak=0;
    for(let n=24;n<=36;n++)peak=Math.max(peak,white(draw(n,'body').variant.color));
    assert.ok(peak>=3*rest,'reflection '+peak+' against tips '+rest+' on seed '+seed);
    const on=draw(30).variant.color.slice();
    assert.ok(changes(on,draw(30,'glint').variant.color)>0);
    const {original:a,variant:b}=draw(41,'body');
    assert.deepEqual(b,a);
  }
});

test('fourth spikes: shared palette, seeking and diagnostics leave no frame history',()=>{
  const draw=spikeFourth(5,true),other=spikeFourth(5);
  for(const n of [7,22,30,43,51]){
    const {original,variant}=draw(n,'body');
    const full=other(n,'body');
    assert.deepEqual(original,full.original);
    assert.ok(changes(original.color,variant.color)>0);
    assert.ok(changes(variant.color,full.variant.color)>0);
  }
  const read=spikeFourth(73);
  const snapshot=structuredClone(read(51));
  read(89,'glint');
  read(30,'body');
  assert.deepEqual(read(51),snapshot);
  assert.deepEqual(read(30,'glint'),spikeFourth(73)(30,'glint'));
  assert.throws(()=>read(90),RangeError);
  assert.throws(()=>read(3,'other'),RangeError);
});
