import test from 'node:test';
import assert from 'node:assert/strict';
import * as strike from '../upstream/src/fx/lightning/lightning-strike.js';
import {createFrame,createFx,clearFrame,composite} from '../upstream/src/core/fx.js';
import {parts} from '../src/effects/material-parts/generated/lightning-strike.js';
import {inspectStrike,measure,frames,fps,width,height,groups} from '../tools/electric-study/strike-analysis.js';

test('strike analysis partitions the native draw passes and counts RGB separately from alpha',()=>{
  assert.deepEqual([width,height,fps,frames],[240,264,30,90]);
  const keys=Object.values(groups).flatMap(g=>g.keys??[]);
  assert.deepEqual(keys.sort(),parts.map(p=>p.key).sort());
  assert.throws(()=>inspectStrike('previous'),/Unknown/);
  const frame=createFrame(5,1);
  frame.color.set([0xffffffff,0x01000000,0x00ffffff,0,0]);
  frame.light.set([0xff000000,0x10,0x1000,0x100000,0xff0f0f0f]);
  assert.deepEqual(measure(frame),{ink:2,white:1,lit:3,outside:2});
});

for(const seed of [5,73,17])test('original colour and light match the upstream strike at all 90 frames · '+seed,()=>{
  const original=createFx(strike,{seed});
  const expected=createFrame(...strike.meta.size,...strike.meta.origin.map(n=>-n));
  const read=inspectStrike('all',seed);
  for(let n=0;n<frames;n++){
    original.draw(clearFrame(expected));
    const actual=read(n);
    assert.deepEqual(actual,expected,'original differs at frame '+n);
    original.update(1/fps);
  }
});

test('seed 5 · the white core disappears between pulses while the channel persists',()=>{
  const read=inspectStrike('channel');
  const samples=[];
  for(let n=0;n<frames;n++){
    const row=measure(read(n));
    assert.equal(row.ink>0,n>=15&&n<=67,'channel at '+n);
    if([23,24,25,26,30,32,38,50].includes(n))samples.push([n,row.ink,row.white,row.lit,row.outside]);
  }
  assert.deepEqual(samples,[
    [23,2613,1005,9159,6589],
    [24,2613,403,8590,6035],
    [25,1263,0,5803,4590],
    [26,2613,403,9083,6514],
    [30,244,0,396,357],
    [32,1311,410,5686,4417],
    [38,999,291,5253,4293],
    [50,227,0,46,24]
  ]);
  const peak=read(23).color.slice();
  assert.deepEqual(peak.map(Boolean),read(26).color.map(Boolean));
  for(const group of ['ground','particles']){
    const sample=inspectStrike(group);
    assert.ok(measure(sample(72)).ink>0);
    const last=sample(89);
    assert.ok(last.color.every(c=>!c)&&last.light.every(l=>!l));
  }
});

test('seed 5 · channel at 24 and 26 changes only in the light plane',()=>{
  const read=inspectStrike('channel');
  // The player reuses its buffers. Keep a copy before requesting frame 26.
  const a=structuredClone(read(24)),b=read(26);
  assert.deepEqual(a.color,b.color);
  const pixels=f=>new Uint32Array(composite(f,new Uint8ClampedArray(width*height*4),0x221710).buffer);
  const left=pixels(a),right=pixels(b);
  assert.equal(left.reduce((n,c,i)=>n+Number(c!==right[i]),0),11161);
});
