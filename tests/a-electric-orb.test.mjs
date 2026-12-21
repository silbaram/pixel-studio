import test from 'node:test';
import assert from 'node:assert/strict';
import {electricCases,materialStudy} from '../docs/design-system/material-cases.js';
import {cycle,standalone} from '../tools/material-research/combinations/forms.js';
import {render} from '../tools/material-research/combinations/render.js';

const seeds=[5,53,17,79,0,0xffffffff];
const pulses=[[2,5],[13,17],[27,30]];
const white=f=>f.color.map(c=>Number(c===0xffffffff));
const sum=f=>f.light.reduce((s,c)=>s+(c&255)+(c>>8&255)+(c>>16&255),0);

test('lightning defaults to the original strike. Orb controls share the original 5-4 clock and pivot',()=>{
  assert.equal(materialStudy('lightning',5).length,90);
  for(const seed of seeds){
    const s=materialStudy('lightning',seed,'orb');
    assert.equal(s.length,cycle);
    for(let n=0;n<cycle;n++){
      const part=standalone('orb','electric',seed,n);
      const [base,orb]=s.read(n);
      assert.deepEqual(base,render(part));
      assert.deepEqual([orb.w,orb.h,orb.ox,orb.oy],[base.w,base.h,base.ox,base.oy]);
      for(const f of [base,orb]){
        for(let i=0;i<f.color.length;i++){
          if(!f.color[i]&&!f.light[i])continue;
          const x=i%f.w-part.pivot.x,y=Math.floor(i/f.w)-part.pivot.y;
          if(x< -40||x>=40||y< -40||y>=40)assert.fail([seed,n,x,y].join('/'));
        }
      }
    }
  }
});

test('the white path disappears between pulses, returns at the same pixels with less light, then changes direction',()=>{
  for(const seed of seeds){
    const s=materialStudy('lightning',seed,'restrike');
    const at=n=>s.read(n)[1];
    for(const [first,again] of pulses){
      const peak=at(first),low=at(first+2),back=at(again);
      assert.deepEqual(white(peak),white(back));
      assert.ok(sum(peak)>sum(back)&&sum(back)>sum(low));
      assert.ok(white(peak).filter(Boolean).length>50);
      assert.ok(white(low).filter(Boolean).length<10);
    }
    assert.notDeepEqual(white(at(2)),white(at(13)));
    assert.notDeepEqual(white(at(13)),white(at(27)));
    assert.notDeepEqual(white(at(27)),white(at(2)));
  }
});

test('removing a restrike or thin branches changes exactly the marked intervals and keeps the main stroke',()=>{
  for(const seed of seeds){
    const s=materialStudy('lightning',seed,'orb');
    for(let n=0;n<cycle;n++){
      const [single,full]=s.read(n,'restrike');
      const [trunk,same]=s.read(n,'branches');
      assert.equal(full,same);
      const repeat=pulses.some(([,r])=>n===r||n===r+1);
      const lit=repeat||pulses.some(([f])=>n===f||n===f+1);
      if(repeat)assert.ok(sum(full)>sum(single));
      else assert.deepEqual(single,full);
      assert.deepEqual(white(trunk),white(full));
      if(lit){
        assert.notDeepEqual(trunk.color,full.color);
        assert.ok(sum(full)>sum(trunk));
      }else assert.deepEqual(trunk,full);
    }
  }
});

test('frame links are reproducible across seeking, seed changes and tab changes',()=>{
  const s=materialStudy('lightning',5,'orb');
  for(const axis of ['orb','restrike','branches']){
    const fresh=materialStudy('lightning',5,axis);
    const {marks,mark}=electricCases[axis];
    assert.ok(marks.some(([,n])=>n===mark));
    const [left,right]=fresh.read(mark);
    assert.notDeepEqual(left.color,right.color);
    for(const n of [35,0,...marks.map(m=>m[1])])assert.deepEqual(fresh.read(n),s.read(n,axis));
  }
  assert.notDeepEqual(s.read(2)[1],materialStudy('lightning',17,'orb').read(2)[1]);
  for(const n of [-1,.5,36])assert.throws(()=>s.read(n),RangeError);
  assert.throws(()=>s.read(0,'strike'),RangeError);
  assert.throws(()=>materialStudy('lightning',5,'unknown'),RangeError);
  assert.throws(()=>materialStudy('lightning',-1,'orb'),RangeError);
});
