import test from 'node:test';
import assert from 'node:assert/strict';
import {iceOrbStudy,icePalette} from '../tools/material-research/ice-orb.js';
import {standalone,cycle} from '../tools/material-research/combinations/forms.js';
import {render} from '../tools/material-research/combinations/render.js';
import {materialStudy,iceCases} from '../docs/design-system/material-cases.js';

const seeds=[53,5,17,79,3,73];
const indices=f=>Array.from(f.color.keys()).filter(i=>f.color[i]);
function histogram(f,mask){
  const counts=icePalette.map(()=>0);
  for(const i of mask){
    const tone=icePalette.indexOf(f.color[i]);
    assert.ok(tone>=0);
    counts[tone]++;
  }
  return counts;
}
function difference(a,b,mask){
  return mask.filter(i=>a.color[i]!==b.color[i]);
}
function checkStable(a,b,mask,before,now){
  for(const i of difference(a,b,mask))assert.ok(before.has(i)||now.has(i),'motion outside the reflection');
}

test('ice studies render the original 5-4 drawing unchanged, sharing its mask, pivot, light and clock',()=>{
  const first=iceOrbStudy(seeds[0]);
  for(const seed of seeds){
    const s=iceOrbStudy(seed);
    assert.equal(s.length,cycle);
    const mask=indices(s.read(0).base);
    assert.equal(mask.length,796);
    for(let n=0;n<s.length;n++){
      const {base,facets,angular,pulse,round}=s.read(n);
      assert.deepEqual(base,render(standalone('orb','ice',seed,n)));
      assert.deepEqual(base,first.read(n).base);
      for(const f of [base,facets,angular,pulse,round]){
        assert.deepEqual([f.w,f.h,f.ox,f.oy],[base.w,base.h,base.ox,base.oy]);
        assert.equal(f.light,base.light);
        assert.deepEqual(indices(f),mask);
      }
    }
  }
});

test('curved and angular fields keep the same rim, cracks, highlights and histogram at all times',()=>{
  for(const seed of seeds){
    const s=iceOrbStudy(seed),mask=indices(s.read(0).base);
    const initial=difference(s.read(0).round,s.read(0).angular,mask);
    assert.ok(initial.length>300);
    for(let n=0;n<s.length;n++){
      const {facets,round,angular,shared}=s.read(n);
      assert.deepEqual(histogram(round,mask),histogram(angular,mask));
      assert.deepEqual(difference(round,angular,mask),initial);
      for(const i of s.locked){
        assert.equal(round.color[i],facets.color[i]);
        assert.equal(angular.color[i],facets.color[i]);
      }
      for(const [i,tone] of shared){
        assert.equal(round.color[i],icePalette[tone]);
        assert.equal(angular.color[i],icePalette[tone]);
      }
      const prev=s.read((n+s.length-1)%s.length);
      checkStable(prev.round,round,mask,prev.shared,shared);
      checkStable(prev.angular,angular,mask,prev.shared,shared);
    }
  }
});

test('the fixed and travelling reflections move only highlight pixels, including the seam',()=>{
  for(const seed of seeds){
    const s=iceOrbStudy(seed),mask=indices(s.read(0).base);
    const centres=[];
    for(let n=0;n<s.length;n++){
      const {facets,pulse,sweep,fixed}=s.read(n);
      assert.deepEqual(histogram(facets,mask),histogram(pulse,mask));
      assert.deepEqual([...sweep.values()],[...fixed.values()]);
      assert.ok(difference(facets,pulse,mask).length>0);
      checkStable(facets,pulse,mask,sweep,fixed);
      const prev=s.read((n+s.length-1)%s.length);
      checkStable(prev.facets,facets,mask,prev.sweep,sweep);
      checkStable(prev.pulse,pulse,mask,prev.fixed,fixed);
      centres.push([...sweep.keys()].reduce((sum,i)=>sum+(i%facets.w),0)/sweep.size);
    }
    assert.ok(Math.max(...centres)-Math.min(...centres)>8);
  }
});

test('the public comparison returns the designated pair, independent of seek order and reproducible for a seed',()=>{
  const ref=iceOrbStudy(53),s=materialStudy('ice',53);
  for(const n of [35,0,15,35]){
    const sample=ref.read(n);
    for(const [id,axis] of Object.entries(iceCases)){
      assert.deepEqual(s.read(n,id),[sample[axis.key],id==='faces'?sample.angular:sample.facets]);
    }
  }
  assert.notDeepEqual(materialStudy('ice',5).read(0)[1].color,s.read(0)[1].color);
  for(const seed of [0,4294967295])assert.equal(materialStudy('ice',seed).read(0).length,2);
  for(const seed of [-1,1.25,4294967296])assert.throws(()=>materialStudy('ice',seed),RangeError);
  assert.throws(()=>s.read(0,'missing'),RangeError);
  assert.throws(()=>materialStudy('unknown',5),RangeError);
});

test('all four material references fit the native view for each review seed',()=>{
  for(const [key,count,cx,cy,rx,ry] of [
    ['smoke',41,144,106,64,73],['fire',36,88,72,31,31],
    ['lightning',90,120,132,120,132],['ice',36,88,72,31,31]
  ]){
    for(const seed of seeds){
      const s=materialStudy(key,seed);
      assert.equal(s.length,count);
      assert.throws(()=>s.read(count),RangeError);
      assert.throws(()=>s.read(-1),RangeError);
      const seen=[false,false];
      for(let n=0;n<s.length;n++){
        const pair=s.read(n);
        assert.equal(pair.length,2);
        pair.forEach((f,j)=>{
          for(let i=0;i<f.color.length;i++){
            if(!f.color[i]&&!f.light[i])continue;
            seen[j]=true;
            const x=i%f.w-cx,y=Math.floor(i/f.w)-cy;
            if(x< -rx||x>=rx||y< -ry||y>=ry)assert.fail([key,seed,n,x,y].join('/'));
          }
        });
      }
      assert.deepEqual(seen,[true,true]);
    }
  }
});
