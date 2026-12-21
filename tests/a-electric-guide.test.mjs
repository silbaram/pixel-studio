import test from 'node:test';
import assert from 'node:assert/strict';
import {electricCases,materialStudy} from '../docs/design-system/material-cases.js';
import {electricBurstStudy} from '../tools/material-research/electric-burst.js';

test('lightning guide shows the selected orb, straight wake with orb, and ring-on impact at native speed',()=>{
  for(const seed of [5,53,17,79,3,73,0,0xffffffff]){
    const guide=materialStudy('lightning',seed,'guide');
    const orb=materialStudy('lightning',seed,'orb');
    const trail=materialStudy('lightning',seed,'trail','normal');
    const burst=electricBurstStudy(seed);
    assert.equal(guide.length,36);
    assert.equal(guide.length,orb.length);
    assert.equal(guide.length,trail.length);
    for(let n=guide.length-1;n>=0;n--){
      const [ball,wake,impact]=guide.read(n);
      assert.deepEqual(ball,orb.compareCharge(n)[1]);
      assert.deepEqual(wake,trail.read(n,'trail',true)[1]);
      assert.deepEqual(guide.point(n),trail.point(n));
      if(n<burst.length){
        assert.deepEqual(impact,burst.read(n,'burst2',true)[1]);
        if(n>=1&&n<=4)assert.notDeepEqual(impact.color,burst.read(n,'burst2')[1].color);
      }else{
        assert.ok(!impact.color.some(Boolean)&&!impact.light.some(Boolean));
      }
    }
  }
});

test('guide frame links survive seeking without changing the selected reference',()=>{
  const guide=materialStudy('lightning',5,'guide');
  for(const [,n] of electricCases.guide.marks){
    assert.deepEqual(guide.read(n),materialStudy('lightning',5,'guide').read(n));
  }
  for(const n of [-1,1.5,guide.length])assert.throws(()=>guide.read(n),RangeError);
  assert.throws(()=>electricBurstStudy(5).reference(22),RangeError);
});
