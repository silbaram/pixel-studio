import test from 'node:test';
import assert from 'node:assert/strict';
import {clearFrame,createFrame,createFx} from '../upstream/src/core/fx.js';
import * as spikes from '../upstream/src/fx/ice/ice-spikes.js';
import {frames,fps,width,height,x,y} from '../tools/material-research/ice-analysis.js';
import {spikeStudy} from '../tools/material-research/ice-spike-paint.js';

const seeds=[5,3,17,73,53,79];
const white=pixels=>pixels.reduce((sum,v)=>sum+Number(v===0xffffffff),0);
const changes=(a,b)=>a.reduce((sum,v,i)=>sum+Number(v!==b[i]),0);

test('spikes: both sides keep the native simulation, coverage, white cues and light for all 90 frames',()=>{
  for(const seed of seeds){
    const draw=spikeStudy(seed),fx=createFx(spikes,{seed});
    const expected=createFrame(width,height,-x,-y);
    for(let n=0;n<frames;n++){
      fx.draw(clearFrame(expected));
      const {original,variant}=draw(n);
      const label='seed '+seed+', frame '+n;
      assert.deepEqual(original,expected,label);
      assert.deepEqual(variant.light,expected.light,label);
      assert.ok(variant.color.every((v,i)=>v>>>24===expected.color[i]>>>24),label);
      if(n===41||n===42)assert.deepEqual(variant.color,expected.color,label);
      const painted=variant.color.slice();
      const {original:body,variant:cut}=draw(n,'body');
      assert.ok(cut.color.every((v,i)=>v>>>24===body.color[i]>>>24),label);
      assert.ok(painted.every((v,i)=>v===expected.color[i]||body.color[i]>>>24),label);
      assert.ok(cut.light.every(v=>v===0));
      fx.update(1/fps);
    }
  }
});

test('spikes: hold painted planes still, pass a reflection across them and keep the white shatter cue',()=>{
  for(const seed of seeds){
    const draw=spikeStudy(seed);
    const still=draw(16,'body').variant.color.slice();
    for(let n=17;n<=22;n++)assert.deepEqual(draw(n,'body').variant.color,still);
    const {original,variant}=draw(22,'body');
    assert.ok(white(original.color)>0);
    assert.equal(white(variant.color),0);
    const lit=draw(30,'body').variant.color;
    assert.ok(white(lit)>0);
    assert.ok(lit.every((v,i)=>v>>>24===still[i]>>>24));
    const on=draw(30).variant.color.slice();
    const off=draw(30,'glint').variant.color;
    assert.ok(changes(on,off)>0);
    if(seed===5)assert.equal(changes(on,off),184);
    assert.deepEqual(draw(22,'body').variant.color,still);
    const {original:a,variant:b}=draw(41,'body');
    assert.deepEqual(b,a);
    assert.ok(white(b.color)>white(still));
  }
});

test('spikes: a shared palette still reveals different planes, including in the tumbling fragments',()=>{
  const draw=spikeStudy(5,true),other=spikeStudy(5);
  for(const [n,count] of [[7,455],[22,1440],[30,1517],[43,1216],[51,911]]){
    const {original,variant}=draw(n,'body');
    const full=other(n,'body');
    assert.deepEqual(original,full.original);
    assert.equal(changes(original.color,variant.color),count);
    assert.ok(changes(variant.color,full.variant.color)>0);
  }
});

test('spikes: seeking across the break, palette and diagnostic changes leave no frame history',()=>{
  const read=spikeStudy(73);
  const snapshot=structuredClone(read(51));
  read(89,'glint');
  read(30,'body');
  assert.deepEqual(read(51),snapshot);
  assert.deepEqual(read(30,'glint'),spikeStudy(73)(30,'glint'));
  assert.throws(()=>read(90),RangeError);
  assert.throws(()=>read(3,'other'),RangeError);
});
