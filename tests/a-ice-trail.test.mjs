import test from 'node:test';
import assert from 'node:assert/strict';
import {cycle,scene,standalone} from '../tools/material-research/combinations/forms.js';
import {render} from '../tools/material-research/combinations/render.js';
import {iceTrailStudy} from '../tools/material-research/ice-trail.js';

const seeds=[53,5,17,79,3,73];
const white=0xffffffff;

test('ice wake retains the native attachment, path, ink coverage and original frames on all routes',()=>{
  for(const seed of seeds)for(const route of ['solo','normal','bend']){
    const s=iceTrailStudy(seed,route);
    const flight=route==='solo'?null:scene({orb:'ice',trail:'ice',burst:'ice'},route,seed);
    assert.equal(s.length,flight?flight.stop:cycle);
    for(let n=0;n<s.length;n++){
      const part=flight?flight.states[n].parts.trail:standalone('trail','ice',seed,n);
      const sample=s.read(n);
      if(!part){
        assert.equal(n,0);
        assert.equal(sample,null);
        continue;
      }
      const {original,planes,candidate,steadyPlanes,steady,cold,frost,pivot,point}=sample;
      const label=[seed,route,n].join('/');
      assert.deepEqual(original,render(part),label);
      assert.deepEqual(point,part.point);
      assert.deepEqual(pivot,part.pivot);
      const {w,h}=original;
      // Even the fine translucent streaks must be identical to round two.
      // Check this after path sampling so the two turns are covered too.
      assert.deepEqual(frost.light,steady.light,label);
      assert.ok(cold.color.some(v=>v),label);
      assert.ok(cold.color.every((v,i)=>!v||(
        !steady.color[i] && v>>>24<255 &&
        i>=w&&i<w*(h-1)&&i%w>0&&i%w<w-1
      )),label);
      assert.ok(frost.color.every((v,i)=>v===(steady.color[i]||cold.color[i])),label);
      for(const f of [planes,candidate,steadyPlanes,steady]){
        assert.deepEqual(f.light,original.light,label);
        assert.ok(f.color[pivot.y*w+pivot.x]>>>24,label);
        const mask=f===steady||f===steadyPlanes?steadyPlanes:original;
        assert.ok(f.color.every((v,i)=>v>>>24===mask.color[i]>>>24),label);
        assert.ok(f.color.every((v,i)=>!v||(i>=w&&i<w*(h-1)&&i%w>0&&i%w<w-1)),label);
        assert.ok(!f.color.includes(0xff000000),label);
      }
    }
  }
});

test('third paint: mist touches the bevel, sparse grains clear it, and the loop stays continuous',()=>{
  for(const seed of seeds){
    const s=iceTrailStudy(seed);
    let previous=s.read(cycle-1).cold.color;
    const jumps=[];
    for(let n=0;n<cycle;n++){
      const {cold,steady}=s.read(n);
      let grains=0,contact=0,jump=0;
      const ink=steady.color;
      for(let i=0;i<cold.color.length;i++){
        const alpha=cold.color[i]>>>24;
        jump+=Math.abs(alpha-(previous[i]>>>24));
        if(!alpha)continue;
        if(alpha>102)grains++;
        else if(ink[i-1]||ink[i+1]||ink[i-cold.w]||ink[i+cold.w])contact++;
      }
      assert.ok(contact>0);
      assert.ok(grains>0&&grains<=10);
      jumps.push(jump);
      previous=cold.color;
    }
    const typical=jumps.reduce((sum,v)=>sum+v,0)/cycle;
    assert.ok(typical>0&&jumps[0]<1.5*typical);
  }
});

test('second paint: rigid 24px root, unchanged tail and continuous reflected sweep',()=>{
  for(const seed of seeds){
    const s=iceTrailStudy(seed);
    const fixed=s.read(0).steadyPlanes.color;
    const widths=[];
    let previous=-1,tailMoves=false;
    for(let n=0;n<cycle;n++){
      const {pivot,planes,candidate,steadyPlanes,steady}=s.read(n);
      let count=0,sum=0,before=0,after=0;
      for(let i=0;i<fixed.length;i++){
        const d=pivot.x-i%steady.w;
        const v=steady.color[i],p=steadyPlanes.color[i];
        if(d<=24&&fixed[i]!==p)assert.fail('moving root at '+[seed,n,d]);
        if(d===11){
          before+=Number(!!candidate.color[i]);
          after+=Number(!!v);
        }
        if(d>=34){
          if(v!==candidate.color[i]||p!==planes.color[i])assert.fail('tail changed');
          if(p!==fixed[i])tailMoves=true;
        }
        if(v!==p){count++;sum+=d}
      }
      widths.push(before);
      assert.equal(after,19);
      if(n%18===17){
        assert.equal(count,0);
        previous=-1;
      }else{
        assert.ok(count>0&&sum/count>previous);
        previous=sum/count;
      }
    }
    assert.ok(tailMoves);
    if(seed===53)assert.deepEqual([widths[3],widths[7]],[21,17]);
  }
});

test('reflection advances down the attached strip and tapers to a single line before the next pass',()=>{
  for(const seed of seeds){
    const s=iceTrailStudy(seed);
    let previous=-1;
    for(let n=0;n<s.length;n++){
      const {planes,candidate,pivot}=s.read(n);
      let count=0,sum=0;
      const rows=new Set();
      for(let i=0;i<candidate.color.length;i++){
        const v=candidate.color[i];
        if(v===planes.color[i])continue;
        assert.ok(v>>>24);
        rows.add(Math.floor(i/candidate.w)-pivot.y);
        sum+=pivot.x-i%candidate.w;
        count++;
      }
      assert.ok(!planes.color.includes(white));
      const step=n%(cycle/2);
      if(step===17){
        assert.equal(count,0);
        previous=-1;
        continue;
      }
      assert.ok(count&&sum/count>previous,'reflection reversed at '+n+' seed '+seed);
      previous=sum/count;
      if(step===3)assert.ok(rows.has(0)&&rows.has(-1)&&rows.has(1));
      if(step>=15)assert.deepEqual([...rows],[0]);
      if(seed===53&&step===3)assert.equal(count,84);
    }
  }
});

test('the ice trail study supports seeded random access across the loop and rejects invalid samples',()=>{
  const a=iceTrailStudy(53),b=iceTrailStudy(5);
  const before=structuredClone(a.read(6));
  a.read(35);
  a.read(0);
  assert.deepEqual(a.read(6),before);
  assert.deepEqual(iceTrailStudy(53).read(6),before);
  assert.notDeepEqual(b.read(6).candidate.color,before.candidate.color);
  assert.notDeepEqual(b.read(6).cold.color,before.cold.color);
  for(const n of [-1,1.2,36])assert.throws(()=>a.read(n),RangeError);
  for(const seed of [-1,2**32,1.5])assert.throws(()=>iceTrailStudy(seed),RangeError);
  assert.throws(()=>iceTrailStudy(0,'other'),RangeError);
});
