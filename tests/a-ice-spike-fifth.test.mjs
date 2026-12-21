import test from 'node:test';
import assert from 'node:assert/strict';
import {frames} from '../tools/material-research/ice-analysis.js';
import {spikeFourth} from '../tools/material-research/ice-spike-fourth.js';
import {spikeFifth} from '../tools/material-research/ice-spike-fifth.js';

const seeds=[5,3,17,73,53,79];
const white=pixels=>pixels.reduce((sum,v)=>sum+Number(v===0xffffffff),0);
const alive=pixels=>pixels.reduce((sum,v)=>sum+Number(v>>>24>0),0);
const changes=(a,b)=>a.reduce((sum,v,i)=>sum+Number(v!==b[i]),0);
// The native renderer starts the reflection after the frame 22 rest and lets
// the last cluster finish before the frame 41 warning.
const sweep=[23,38];

test('fifth spikes change only the moving reflection of the fourth paint',()=>{
  for(const seed of seeds){
    const fourth=spikeFourth(seed),fifth=spikeFifth(seed);
    let changed=0;
    for(let n=0;n<frames;n++){
      const label='seed '+seed+', frame '+n;
      const {original,variant}=fifth(n);
      assert.deepEqual(variant.light,original.light,label);
      assert.ok(variant.color.every((v,i)=>v>>>24===original.color[i]>>>24),label);
      const own=variant.color.slice(),base=fourth(n).variant.color;
      if(n<sweep[0]||n>sweep[1])assert.deepEqual(own,base,label);
      else changed+=Number(changes(own,base)>0);
      assert.deepEqual(fifth(n,'glint').variant,fourth(n,'glint').variant,label);
    }
    assert.ok(changed>=12,'seed '+seed+': only '+changed+' reflection frames differ');
  }
});

test('fifth spikes reflect about half again as much white as the fourth and still reserve it',()=>{
  for(const seed of seeds){
    const fourth=spikeFourth(seed),fifth=spikeFifth(seed);
    const rest=white(fifth(22,'body').variant.color);
    assert.equal(rest,white(fourth(22,'body').variant.color),'seed '+seed);
    let peak4=0,peak5=0,share=0,previous=fifth(sweep[0],'body').variant.color.slice();
    for(let n=sweep[0];n<=sweep[1];n++){
      peak4=Math.max(peak4,white(fourth(n,'body').variant.color));
      const color=fifth(n,'body').variant.color.slice();
      peak5=Math.max(peak5,white(color));
      share=Math.max(share,white(color)/alive(color));
      if(n>sweep[0]&&n<=36)assert.ok(changes(color,previous)>0,'seed '+seed+' frame '+n+' holds still');
      previous=color;
    }
    assert.ok(peak5>=1.35*peak4,'seed '+seed+': '+peak5+' against '+peak4);
    assert.ok(peak5>=5*rest,'seed '+seed+': '+peak5+' against tips '+rest);
    assert.ok(share<.08,'seed '+seed+': white covers '+share.toFixed(3));
    if(seed===5)assert.deepEqual([rest,peak4,peak5],[36,130,193]);
  }
});

test('fifth spikes: shared palette, seeking and diagnostics leave no frame history',()=>{
  const draw=spikeFifth(5,true),other=spikeFifth(5);
  for(const n of [7,22,30,43,51]){
    const {original,variant}=draw(n,'body');
    const full=other(n,'body');
    assert.deepEqual(original,full.original);
    assert.ok(changes(original.color,variant.color)>0);
    assert.ok(changes(variant.color,full.variant.color)>0);
  }
  const read=spikeFifth(73);
  const snapshot=structuredClone(read(30));
  read(89,'glint');
  read(51,'body');
  assert.deepEqual(read(30),snapshot);
  assert.deepEqual(read(30,'glint'),spikeFifth(73)(30,'glint'));
  assert.throws(()=>read(90),RangeError);
  assert.throws(()=>read(3,'other'),RangeError);
});
