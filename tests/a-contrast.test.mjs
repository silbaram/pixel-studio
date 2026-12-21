import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {sample} from '../docs/design-system/catalog-model.js';
import {contrastStudy} from '../tools/material-research/contrast-study.js';
import {orbPower} from '../tools/material-research/electric-orb.js';
import {fireZones,floorReference,hold,stop,last,risingHeat} from '../tools/material-research/fire-zones.js';
import {fireInk} from '../tools/material-research/study-paint.js';
import {spikeView} from '../tools/material-research/ice-spike-view.js';
import {iceImpact} from '../tools/material-research/ice-impact.js';

const seeds=[5,17,53,79],angles=[0,30,45,90];
const equal=(a,b)=>{
  assert.deepEqual(a.color,b.color);
  assert.deepEqual(a.light,b.light);
};
const changed=(a,b)=>a.color.some((c,i)=>c!==b.color[i]);
const ids={orb:'lightning.orb',spikes:'ice.spikes',block:'ice.block',floor:'fire.floor'};

const rightHashes={
  orb:'20512cfc0b8c57ebae3859a7b3b45dfcdc98b42a8b08e9dced561ec45491f758',
  block:'dfecf9fcb2b1ae0eb4031b871d94cbd5d98016ad497abde0231eea3239bde968',
  spikes:'5fc944106654f76db42b1cc58cd40f0174df2536b744d54e1c9b77433e6d200f',
  floor:'c8c9e19849892eb67f70d5d2373903aebce76e179ab23271e837d308c888c318'
};
for(const [key,id] of Object.entries(ids))test(key+' keeps both the archived comparison and selected guide',()=>{
  const selected={floor:'second',spikes:'seam'}[key]??'first';
  const hash=createHash('sha256');
  for(const seed of [5,53,17,79]){
    const source=sample(id,seed),pair=contrastStudy(key,seed);
    assert.equal(pair.length,source.length);
    for(let n=0;n<pair.length;n++)for(const a of key==='orb'?[45]:angles){
      const frames=pair.read(n,a);
      hash.update(frames[1].color).update(frames[1].light);
      if(a===45)equal(pair.read(n,a,selected)[1],source.read(n));
    }
    if(selected==='first')assert.throws(()=>pair.read(20,45,'second'),RangeError);
    assert.throws(()=>pair.read(-1),RangeError);
    assert.throws(()=>pair.read(pair.length),RangeError);
  }
  assert.equal(hash.digest('hex'),rightHashes[key]);
});

// Fingerprints from the two second-study right panels, before adoption.
// Include spot, inclined and overhead views, looping and end frames.
const views=[0,30,45,60,75,90];
test('the newly registered floor preserves every approved frame at six elevations',()=>{
  const digest=createHash('sha256');
  for(const seed of [5,53,17,79]){
    const zone=fireZones(seed);
    for(let n=0;n<=last;n++)for(const a of views){
      const f=zone.read(n,a,floorReference);
      digest.update(f.color).update(f.light);
      if(n===last)assert.ok(!f.color.some(Boolean)&&!f.light.some(Boolean));
      if(a===90||n<=24||n>=stop+8)equal(f,zone.read(n,a,'floorPlus'));
      if([32,89,102,120,179,182].includes(n)){
        equal(f,zone.compareFolds(n,a,'all','second')[1]);
        for(const layer of ['ground','ash'])
          equal(zone.read(n,a,floorReference,layer),zone.read(n,a,'floorPlus',layer));
      }
    }
  }
  assert.equal(digest.digest('hex'),'3f6cf418f4dd18e40a4f1f2ad18528d00aac47360e7061034ae380e65323ab61');
});

test('the high-angle study retains the left panel, low views and all non-warning frames',()=>{
  const digest=createHash('sha256');
  for(const seed of [5,53,17,79]){
    const study=contrastStudy('spikes',seed);
    for(let n=0;n<study.length;n++)for(const a of views){
      const [second,third]=study.read(n,a,'third');
      digest.update(second.color).update(second.light);
      if(a<=45||n<41||n>42){equal(second,third);continue}
      const [approved,candidate]=study.read(n,a,'reference');
      equal(candidate,third);
      equal(approved,study.read(n,a)[0]);
      equal(second,study.read(n,a,'second')[1]);
      const {w,color}=approved;
      let edges=0,gain=0;
      for(let i=0;i<color.length;i++){
        if(second.color[i]===third.color[i]&&second.light[i]===third.light[i])continue;
        assert.equal(color[i],0xffffffff);
        assert.equal(third.color[i]>>>24,255);
        gain+=(third.color[i]&255)-(second.color[i]&255);
        if([i-w,i+w,i-1,i+1].some(j=>color[j]>>>24<255)){
          assert.notEqual(third.color[i],0xffffffff);
          assert.equal(second.light[i],third.light[i]);
          edges++;
        }
      }
      assert.ok(gain>0&&edges>0);
    }
  }
  assert.equal(digest.digest('hex'),'847c3b18e58131957132922a87b0e0786b5f81f52982bf14b57513128ae678d9');
  assert.throws(()=>contrastStudy('floor',5).read(100,60,'third'),RangeError);
});

test('the selected seam preserves third and touches only the nearer side of overlaps',()=>{
  const digest=createHash('sha256');
  const elevations=[0,30,45,55,60,62,65,70,75,80,90];
  const all=Array.from({length:91},(_,i)=>i);
  for(const seed of seeds){
    const study=contrastStudy('spikes',seed),project=spikeView(seed),reference=sample('ice.spikes',seed);
    for(let n=0;n<study.length;n++){
      const warning=n===41||n===42;
      for(const angle of warning?all:elevations){
        const [old,early]=study.read(n,angle,'seam');
        digest.update(old.color).update(old.light);
        if(warning||n===43){
          const [prior,current]=study.read(n,angle,'adopted');
          equal(prior,study.read(n,angle)[0]);
          equal(early,current);
          equal(early,reference.read(n,angle));
        }
        if(!warning||angle<=45||angle===90){equal(old,early);continue}
        equal(old,study.read(n,angle,'third')[1]);
        const owner=project(n,angle,'owners').color;
        let count=0;
        for(let i=0;i<owner.length;i++){
          if(old.color[i]===early.color[i]&&old.light[i]===early.light[i])continue;
          const near=[i-1,i+1,i-old.w,i+old.w];
          assert.ok(near.some(j=>owner[j]&&owner[j]<owner[i]));
          assert.ok(near.every(j=>old.color[j]>>>24===255));
          assert.equal(old.color[i]>>>24,early.color[i]>>>24);
          count++;
        }
        if(angle>=55&&angle<=80)assert.ok(count>0);
      }
    }
  }
  // Right side of step=third, recorded before the seam experiment.
  assert.equal(digest.digest('hex'),'80a98fdf1180e7f2382d571f42bbeaa8a0ae07bcb51a86feb12496124084c551');
  for(const key of ['block','orb','floor'])for(const step of ['seam','adopted'])
    assert.throws(()=>contrastStudy(key,5).read(20,62,step),RangeError);
});

test('orb changes only between discharges and never shifts the live channel or its light',()=>{
  for(const seed of seeds){
    const pair=contrastStudy('orb',seed);
    for(let i=0;i<36;i++){
      const [a,b]=pair.read(i);
      assert.deepEqual(a.light,b.light);
      if(orbPower(i))equal(a,b);
      else assert.ok(changed(a,b));
    }
    for(const n of [35,0,20])equal(pair.read(n)[1],contrastStudy('orb',seed).read(n)[1]);
  }
});

for(const [key,first] of [['spikes',41],['block',19]])test(key+' only tints the two white warnings at all projections',()=>{
  for(const seed of seeds){
    const pair=contrastStudy(key,seed);
    const ref=key==='spikes'?spikeView(seed):iceImpact('shatterView',seed);
    for(let i=0;i<pair.length;i++)for(const angle of angles){
      const [a,b]=pair.read(i,angle);
      if([first-1,first,first+1,first+2,pair.length-1].includes(i))
        equal(a,key==='spikes'?ref(i,angle):ref.read(i,{angle})[1]);
      if(i<first||i>first+1){equal(a,b);continue}
      let count=0;
      for(let j=0;j<a.color.length;j++){
        if(a.color[j]===b.color[j]&&a.light[j]===b.light[j])continue;
        count++;
        assert.equal(a.color[j],0xffffffff);
        assert.equal(b.color[j]>>>24,255);
        assert.ok((b.color[j]>>16&255)>190);
      }
      assert.ok(count>40);
    }
  }
});

test('new spike warning restores the interior but keeps the blue perimeter and ridge',()=>{
  for(const seed of seeds){
    const s=contrastStudy('spikes',seed);
    for(const a of angles)for(let n=0;n<s.length;n++){
      const [base,next]=s.read(n,a,'baseline');
      if(n!==41&&n!==42){equal(base,next);continue}
      const [old,right]=s.read(n,a,'second');
      equal(old,s.read(n,a)[1]);
      equal(right,next);
      let restored=0,ridge=0;
      const {color,w}=base;
      for(let i=0;i<color.length;i++){
        if(old.color[i]===next.color[i]&&old.light[i]===next.light[i]){
          if(color[i]!==next.color[i]&&[i-w,i+w,i-1,i+1].every(j=>color[j]>>>24===255))ridge++;
          continue;
        }
        assert.equal(color[i],0xffffffff);
        assert.equal(next.color[i],color[i]);
        assert.equal(next.light[i],base.light[i]);
        assert.ok([i-w,i+w,i-1,i+1].every(j=>color[j]>>>24===255));
        restored++;
      }
      assert.ok(restored>20&&ridge>0);
    }
  }
});

for(const step of ['first','baseline'])test(step+' floor preserves the bed, particles, light, overhead balance and hold seam',()=>{
  const palette=new Set(fireInk.slice(0,7).map(c=>c>>>0));
  for(const seed of seeds){
    const zone=fireZones(seed);
    for(const angle of angles){
      const pair=(n,layer)=>zone.compareFolds(n,angle,layer,step);
      for(const n of [0,12,24,hold,102,120,stop-1,stop,stop+8,205,last]){
        const [a,b]=pair(n);
        assert.deepEqual(a.light,b.light);
        if(n<=24||angle===90||n>=stop+8)equal(a,b);
        else assert.ok(changed(a,b));
      }
      // 180 stops new sparks; compare the two live lead-ins to 90 instead.
      equal(pair(hold-1)[1],pair(stop-1)[1]);
      equal(pair(hold,'flame')[1],pair(stop,'flame')[1]);
      for(const layer of ['ground','ash'])for(const n of [102,120,182])equal(...pair(n,layer));
      for(const n of [102,120]){
        const [a,b]=pair(n,'flame');
        assert.ok(b.color.every(c=>!c||palette.has(c)));
        assert.ok(a.color.every((c,i)=>!c||b.color[i]));
      }
    }
  }
});

test('a crest travels from the lower tongue to its tip over six frames',()=>{
  const peak=u=>Array.from({length:12},(_,i)=>i).sort((a,b)=>risingHeat(0,b,u)-risingHeat(0,a,u))[0];
  assert.deepEqual([.15,.5,.85].map(peak),[1,4,7]);
  for(const u of [.15,.5,.85])assert.equal(risingHeat(2.3,89,u),risingHeat(2.3,179,u));
});

test('flow reduces low-angle crowding and restores elevated highlights',()=>{
  function bright(f){
    let result=0;
    for(const c of f.color)if(.2126*(c&255)+.7152*(c>>8&255)+.0722*(c>>16&255)>=160)result++;
    return result;
  }
  for(const a of [30,45,55,60,65,70,75]){
    let ref=0,first=0,second=0;
    for(const seed of seeds){
      const zone=fireZones(seed);
      for(const n of [90,102,120,148,163,179]){
        const [base,old]=zone.compareFolds(n,a,'flame');
        const [left,right]=zone.compareFolds(n,a,'flame','second');
        equal(old,left);
        ref+=bright(base);first+=bright(old);second+=bright(right);
      }
    }
    assert.ok(second>ref);
    if(a===30)assert.ok(second<first);
    if(a>=55)assert.ok(second>first);
  }
});

test('invalid scene and seed cannot leak into a different comparison',()=>{
  assert.throws(()=>contrastStudy('missing',5),RangeError);
  assert.throws(()=>contrastStudy('floor',-1),RangeError);
  assert.throws(()=>contrastStudy('block',17).read(20,91),RangeError);
});
