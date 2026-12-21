import test from 'node:test';
import assert from 'node:assert/strict';
import {castStudy,castPhase,release,cruise} from '../tools/material-research/orb-cast.js';
import {orbStudy} from '../tools/material-research/orb-study.js';
import {cycle,source} from '../tools/material-research/combinations/forms.js';

const seeds=[53,5,17,79,3,73];

test('cast study has a full stationary cycle, a contextual launch loop and no impact frame',()=>{
  assert.equal(release,cycle);
  assert.equal(cruise,44);
  assert.deepEqual([0,35,36,43,44,77].map(castPhase),['charge','charge','launch','launch','flight','flight']);
  for(const path of ['normal','bend']){
    const clip=castStudy(0,path);
    const end=path==='normal'?72:78;
    assert.equal(clip.length,end);
    assert.deepEqual(clip.ranges,{all:[0,end],charge:[0,36],launch:[30,48],flight:[44,end]});
    for(const n of [-1,2.5,end])assert.throws(()=>clip.read(n),RangeError);
  }
  assert.throws(()=>castStudy(2**32),RangeError);
  assert.throws(()=>castStudy(9,'solo'),RangeError);
  assert.deepEqual(castStudy(0xffffffff,'bend').read(69).point,orbStudy(0xffffffff,'bend').read(33).point);
});

test('charging preserves the native heads, shares incoming sparks and settles before release',()=>{
  for(const seed of seeds){
    const straight=castStudy(seed),turn=castStudy(seed,'bend'),solo=orbStudy(seed);
    let sparks=0;
    for(let n=0;n<release;n++){
      const shot=straight.read(n),original=solo.read(n);
      assert.deepEqual(shot.point,source);
      assert.equal(shot.trail,null);
      assert.deepEqual(shot,turn.read(n));
      for(let i=0;i<shot.base.color.length;i++){
        const l=original.base.color[i],r=original.flow.color[i];
        if(l&&shot.base.color[i]!==l||r&&shot.flow.color[i]!==r)assert.fail('occluded orb');
        if(!l&&!r){
          if(shot.base.color[i]!==shot.flow.color[i])assert.fail('different charge cue');
          if(shot.base.color[i])sparks++;
        }
      }
      if(n>=32)for(const key of ['base','flow'])assert.deepEqual(shot[key],original[key]);
    }
    assert.ok(sparks>0);
    assert.notDeepEqual(straight.read(0).base.light,solo.read(0).base.light);
  }
});

for(const path of ['normal','bend'])test('cast replays both original flight drawings and the same trail · '+path,()=>{
  for(const seed of seeds){
    const cast=castStudy(seed,path),flight=orbStudy(seed,path);
    for(let n=flight.length-1;n>=0;n--){
      const actual=cast.read(release+n),expected=flight.read(n);
      for(const key of ['base','flow','point','pivot','trail'])assert.deepEqual(actual[key],expected[key]);
    }
    assert.equal(cast.read(release).trail,null);
    assert.ok(cast.read(release+1).trail.color.some(Boolean));
    assert.deepEqual(cast.read(release).point,cast.read(release-1).point);
    if(path==='bend'){
      assert.deepEqual(cast.read(52).point,{x:193,y:78});
      assert.deepEqual(cast.read(60).point,{x:244,y:78});
    }
  }
});

test('the same frame survives arbitrary seeking without recording animation history',()=>{
  const clip=castStudy(53,'bend');
  for(const n of [76,25,2,37,36,35,0,69,25]){
    assert.deepEqual(clip.read(n),castStudy(53,'bend').read(n));
  }
  assert.notDeepEqual(clip.read(12).flow,castStudy(17,'bend').read(12).flow);
});
