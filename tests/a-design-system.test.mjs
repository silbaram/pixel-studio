import test from 'node:test';
import assert from 'node:assert/strict';
import {principles,comparePlanes} from '../docs/design-system/principles.js';
import {inspectStrike,groups,frames,measure} from '../tools/electric-study/strike-analysis.js';
import {createFrame} from '../upstream/src/core/fx.js';

const pair=id=>principles.find(item=>item.id===id).samples.map(([key,n])=>inspectStrike(key)(n));

test('the five common principles use inspectable pairs from the native reference',()=>{
  assert.deepEqual(principles.map(p=>p.id),['form','light','energy','response','decay']);
  for(const {id,focus,samples} of principles){
    assert.ok(Object.hasOwn(groups,focus));
    assert.equal(samples.length,2);
    for(const [key,n] of samples){
      assert.ok(Object.hasOwn(groups,key)&&Number.isInteger(n)&&n>=0&&n<frames);
    }
    for(const frame of pair(id))assert.ok(measure(frame).ink>0,id);
  }
});

test('the lightning examples distinguish changes in light from changes in shape',()=>{
  assert.deepEqual(comparePlanes(...pair('light')),{color:0,coverage:0,light:11583});
  const [full,weak]=pair('energy');
  assert.ok(comparePlanes(full,weak).coverage>0);
  assert.ok(measure(full).white>0&&measure(weak).white===0&&measure(weak).ink>0);
});

test('the lightning example shows the ground and late residue independently of the channel',()=>{
  const [scene,ground]=pair('response');
  assert.ok(measure(ground).ink<measure(scene).ink);
  const [[,early],[,late]]=principles.find(p=>p.id==='decay').samples;
  const channel=inspectStrike('channel');
  assert.ok(measure(channel(early)).ink>0);
  assert.equal(measure(channel(late)).ink,0);
  assert.ok(measure(inspectStrike('particles')(late)).lit>0);
  assert.ok(measure(inspectStrike('ground')(late)).ink>0);
});

test('colour and alpha changes are counted separately from additive RGB at the same origin',()=>{
  const a=createFrame(2,1),b=createFrame(2,1);
  b.color.set([0x1000000,0xffaa0000]);
  a.color[1]=0xffbb0000;
  b.light.set([0xff000000,0xff000001]);
  assert.deepEqual(comparePlanes(a,b),{color:2,coverage:1,light:1});
  assert.throws(()=>comparePlanes(a,createFrame(2,1,1,0)),/origin/);
  assert.throws(()=>comparePlanes(a,createFrame(1,2)),/size/);
});
