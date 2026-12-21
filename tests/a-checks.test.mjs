import test from 'node:test';
import assert from 'node:assert/strict';
import {seeds,session} from '../docs/design-system/study-model.js';
import {changeStats,checkAirBurst,heatCheck,transitionCheck} from '../tools/material-research/burst-checks.js';

test('A-6 counts signed composite changes and smoke coverage separately',()=>{
  const a=Uint8Array.of(0,0,0,255,100,80,30,255,0,0,0,255);
  const b=Uint8Array.of(48,0,0,255,40,80,30,255,47,0,0,255);
  assert.deepEqual(changeStats(a,b,[0,0,0],[23<<24,24<<24,255<<24]),
    {changed:2,brighter:1,darker:1,covering:1});
  assert.throws(()=>checkAirBurst(null,5,'missing'),RangeError);
});

test('A-6 suppresses sparse dots, intended fade, and a half-life at the threshold',()=>{
  const heat=(warm,area)=>heatCheck([{n:16,warm:100,area:200},{n:17,warm,area}]);
  assert.equal(heat(50,200).warn,false);
  assert.equal(heat(49,200).warn,true);
  assert.equal(heat(0,20).reason,'insufficient');
  assert.equal(heatCheck([{n:16,warm:12,area:400},{n:17,warm:0,area:400}]).warn,false);
  assert.equal(heatCheck([{n:30,warm:300,area:400},{n:31,warm:0,area:400}]).warn,false);
});

test('A-6 distinguishes a second flash from a background change and the first hit',()=>{
  const event=(n,count,gain)=>({n,lightGain:gain,visible:{changed:count,brighter:count,darker:0,covering:0},dark:{changed:count}});
  const sequence=[event(2,800,5000),event(9,100,0),event(10,50,0)];
  assert.equal(transitionCheck([...sequence,event(12,121,1500)]).reason,'flash');
  assert.equal(transitionCheck([...sequence,event(12,150,0)]).warn,false);
  assert.equal(transitionCheck([...sequence,event(12,120,1500)]).warn,false);
});

for(const seed of seeds)test('A-6 distinguishes the three historical defects from the chosen handoff · '+seed,()=>{
  for(const bg of ['dark','bright','gray','arena']){
    const pair=axis=>checkAirBurst(session('fire',axis,'start',seed).read,seed,bg);
    const [legacy,early]=pair('combine'),[soft,chosen]=pair('cooling');
    assert.equal(legacy.space.hits,({5:7,3:16,17:20,73:5})[seed]);
    assert.equal(legacy.space.warn,true);
    assert.equal(early.space.warn,false);
    assert.equal(early.transition.reason,'rush');
    assert.equal(early.heat.warn,true);
    assert.equal(soft.heat.warn,true);
    assert.equal(soft.transition.warn,false);
    assert.equal(chosen.transition.reason,bg==='bright'?'cover':'steady');
    assert.ok(Object.values(chosen).every(check=>!check.warn));
    if(seed===5){
      assert.equal(soft.heat.before,1050);
      assert.equal(soft.heat.after,12);
      assert.equal(soft.heat.frame,17);
      if(bg==='dark'){
        assert.equal(early.transition.changed,1726);
        assert.equal(chosen.transition.changed,1006);
      }
    }
  }
});
