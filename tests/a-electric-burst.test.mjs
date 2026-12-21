import test from 'node:test';
import assert from 'node:assert/strict';
import {electricCases,materialStudy} from '../docs/design-system/material-cases.js';
import {electricBurstStudy} from '../tools/material-research/electric-burst.js';
import {standalone} from '../tools/material-research/combinations/forms.js';
import {render} from '../tools/material-research/combinations/render.js';

const seeds=[5,53,17,79,3,73,0,0xffffffff];
const energy=f=>f.light.reduce((s,c)=>s+(c&255)+(c>>8&255)+(c>>16&255),0);

test('the airborne comparison preserves the original 5-4 burst, clock and contact point',()=>{
  for(const seed of seeds){
    const s=materialStudy('lightning',seed,'burst');
    assert.equal(s.length,22);
    for(let n=0;n<s.length;n++){
      const part=standalone('burst','electric',seed,n);
      const [base,full]=s.read(n);
      assert.deepEqual(base,render(part));
      assert.deepEqual([full.w,full.h,full.ox,full.oy],[base.w,base.h,base.ox,base.oy]);
      if(n===0)assert.equal(full.color[part.pivot.y*full.w+part.pivot.x],0xffffffff);
    }
  }
});

test('one early peak falls off rapidly, with weaker local pulses and a clean final frame',()=>{
  for(const seed of seeds){
    const s=electricBurstStudy(seed);
    for(const echoOff of [false,true]){
      const frames=Array.from({length:s.length},(_,i)=>s.read(i,'burst',echoOff)[echoOff?0:1]);
      const e=frames.map(energy);
      assert.equal(e.indexOf(Math.max(...e)),1);
      assert.ok(e[2]<e[1]*.55&&e[3]<e[2]*.6);
      for(const v of e.slice(4))assert.ok(v<e[1]*.33);
      assert.ok(frames[13].color.some(Boolean));
      assert.ok(!frames.at(-1).color.some(Boolean)&&!frames.at(-1).light.some(Boolean));
    }
  }
});

test('only frames 5–6 and 9–10 restrike, reusing the hot paths without a second central flare',()=>{
  for(const seed of seeds){
    const s=electricBurstStudy(seed);
    const peak=s.read(1)[1];
    for(let n=0;n<s.length;n++){
      const [single,full]=s.read(n,'burst',true);
      assert.equal(full,s.read(n)[1]);
      if(![5,6,9,10].includes(n)){
        assert.deepEqual(single,full);
        continue;
      }
      assert.ok(energy(single)<energy(full));
      let hot=0;
      for(let i=0;i<full.color.length;i++){
        if(full.color[i]!==0xffffffff||single.color[i]===full.color[i])continue;
        const r=Math.hypot(i%full.w-88,Math.floor(i/full.w)-72);
        // The opaque contact flare covers the innermost section at peak.
        if(r>10)assert.equal(peak.color[i],0xffffffff);
        if(n>=9)assert.ok(r>8);
        hot++;
      }
      assert.ok(hot>0);
    }
  }
});

test('the color and light of all burst comparisons fit the native and magnified panels',()=>{
  for(const seed of seeds){
    const s=electricBurstStudy(seed);
    for(let n=0;n<s.length;n++){
      for(const f of [...s.read(n),s.read(n,'burst',true)[0],...s.read(n,'burst2',true)]){
        for(let i=0;i<f.color.length;i++){
          if(!f.color[i]&&!f.light[i])continue;
          const x=i%f.w-88,y=Math.floor(i/f.w)-72;
          if(x< -80||x>=80||y<= -72||y>=71)assert.fail([seed,n,x,y].join('/'));
        }
      }
    }
  }
});

test('round two preserves the first four frames and the previous comparison at every seed',()=>{
  for(const seed of seeds){
    const study=materialStudy('lightning',seed,'burst2');
    const first=electricBurstStudy(seed);
    assert.equal(study.length,22);
    const power=[];
    for(let n=0;n<study.length;n++){
      const [a,b]=study.read(n);
      assert.deepEqual(a,first.read(n,'burst',true)[1]);
      if(n<4)assert.deepEqual(b,a);
      if(n===21)assert.ok(!b.color.some(Boolean)&&!b.light.some(Boolean));
      power.push(energy(b));
    }
    assert.equal(power.indexOf(Math.max(...power)),1);
    assert.ok(power[5]>power[4]&&power[9]>power[8]);
    assert.ok(power.slice(4).every(e=>e<power[1]/3));
  }
});

// Follow painted pixels from the contact. A wide glow alone must not be
// enough to reconnect two floating tips.
function connectedInk(f){
  const origin=72*f.w+88;
  assert.ok(f.color[origin]);
  const seen=new Set([origin]);
  for(const i of seen){
    for(const dy of [-f.w,0,f.w])for(const dx of [-1,0,1]){
      if(f.color[i+dy+dx])seen.add(i+dy+dx);
    }
  }
  return seen.size;
}

test('residual charge shrinks along paths still connected to the impact',()=>{
  for(const seed of seeds){
    const study=electricBurstStudy(seed,'burst2');
    for(const n of [9,11,13,16]){
      const [a,b]=study.read(n);
      const ink=b.color.filter(Boolean).length;
      assert.ok(connectedInk(b)>.8*ink);
      if(n>=11)assert.ok(ink>2*a.color.filter(Boolean).length);
    }
    const at=n=>connectedInk(study.read(n)[1]);
    assert.ok(at(9)>at(13)&&at(13)>at(16)&&at(16)>at(19));
  }
});

test('the optional ring only changes frames 1–4 and leaves both studies reproducible',()=>{
  for(const seed of seeds){
    const study=electricBurstStudy(seed,'burst2');
    const other=electricBurstStudy(seed);
    for(let n=study.length-1;n>=0;n--){
      const [off,on]=study.read(n,'burst2',true);
      assert.equal(off,study.read(n)[1]);
      assert.deepEqual([off,on],other.read(n,'burst2',true));
      if(n>=1&&n<=4){
        assert.notDeepEqual(off.color,on.color);
        assert.ok(energy(on)>energy(off));
      }else assert.deepEqual(off,on);
    }
  }
});

test('burst markers and seed links reproduce the same frames in any order',()=>{
  const s=electricBurstStudy(5);
  for(const [,n] of [...electricCases.burst.marks].reverse()){
    assert.deepEqual(s.read(n),electricBurstStudy(5).read(n));
  }
  assert.notDeepEqual(s.read(1)[1],electricBurstStudy(17).read(1)[1]);
  for(const n of [-1,.25,s.length])assert.throws(()=>s.read(n),RangeError);
  assert.throws(()=>s.read(1,'orb'),RangeError);
  assert.throws(()=>electricBurstStudy(0x100000000),RangeError);
});
