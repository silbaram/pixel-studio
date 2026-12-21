import test from 'node:test';
import assert from 'node:assert/strict';
import {paths} from '../tools/material-research/fire-end.js';
import {thirdEndingStudy} from '../tools/material-research/fire-end-third.js';
import {volleyStudy} from '../tools/material-research/fire-volley.js';

const seeds=[53,5,17,79,3,73];
const empty=f=>!f.color.some(Boolean)&&!f.light.some(Boolean);
const area=f=>f.color.reduce((n,c)=>n+Number((c>>>24)>=128),0);
function radius(f){
  let max=0;
  f.color.forEach((c,i)=>{
    if(c)max=Math.max(max,Math.hypot(i%f.w-f.w/2,Math.floor(i/f.w)-f.h/2));
  });
  return max;
}

test('third cancellation retracts only the wake and ends with the second head',()=>{
  for(const path of paths)for(const orb of ['flow','original'])for(const seed of [53,17,0,4294967295]){
    const s=thirdEndingStudy(seed,path,orb),{stop}=s;
    assert.deepEqual(s.readThird(stop-1,'cancel'),s.read(stop-1,'cancel'));
    let lastArea=Infinity,lastRadius=Infinity;
    for(let age=0;age<5;age++){
      const n=stop+age;
      assert.deepEqual(s.readThird(n,'cancel','effect'),s.readSecond(n,'cancel','effect'));
      assert.deepEqual(s.readThird(n,'expire'),s.readSecond(n,'expire'));
      assert.deepEqual(s.readSecond(n,'cancel','wake'),s.read(n,'cancel','wake'));
      const wake=s.readThird(n,'cancel','wake'),all=s.readThird(n,'cancel');
      if(age>=3){
        assert.ok(empty(wake)&&empty(all));
        continue;
      }
      assert.ok(area(all)>0&&area(all)<lastArea);
      assert.ok(radius(wake)>0&&radius(wake)<lastRadius);
      lastArea=area(all);
      lastRadius=radius(wake);
    }
    assert.ok(empty(s.readThird(s.length-1,'cancel')));
    assert.deepEqual(s.readThird(stop,'cancel'),s.readThird(stop,'cancel'));
  }
});

test('new rapid fire keeps contact, cools in stages and clears before the next cycle',()=>{
  for(const seed of seeds){
    const s=thirdEndingStudy(seed);
    const samples=[];
    for(let age=0;age<=24;age++){
      const n=s.stop+age;
      const f=s.readThird(n);
      if(age<7)assert.deepEqual(f,s.readSecond(n,'hit','all',true));
      if(age<12)assert.deepEqual(s.readThird(n,'hit','wake'),s.readSecond(n,'hit','wake'));
      if(age>=10&&age<=18)samples.push(area(f));
      if(age>=12)assert.ok(!f.light.some(Boolean));
      if(age===24)assert.ok(empty(f));
    }
    for(let i=1;i<samples.length;i++){
      assert.ok(samples[i]<samples[i-1]&&samples[i]>0);
      assert.ok(samples[i-1]-samples[i]<samples[0]*.36);
    }
    const oldArea=j=>area(s.readSecond(s.stop+j,'hit','all',true));
    assert.ok(oldArea(12)-oldArea(14)>samples[2]-samples[4]);
    console.log('seed',seed,'+10..18',samples.join(' '));
  }
});

test('four independent owners hit the same target at 15 and 10 frame intervals',()=>{
  for(const rate of [2,3])for(const path of paths){
    const s=volleyStudy(53,path,'flow',rate);
    const step=30/rate;
    assert.deepEqual(s.starts,[0,step,step*2,step*3]);
    const last=s.stop+step*3;
    assert.equal(s.length,last+61);
    for(const [i,start] of s.starts.entries()){
      const shot=s.frames[start].bodies.find(b=>b.entityId===i+1);
      assert.equal(shot.age,0);
      assert.equal(s.frames[start+s.stop-1].hits,i);
      const hit=s.frames[start+s.stop];
      assert.equal(hit.hits,i+1);
      assert.equal(hit.impacts.at(-1).entityId,i+1);
      assert.equal(hit.impacts.at(-1).age,0);
      assert.equal(hit.bodies.some(b=>b.entityId===i+1),false);
    }
    const impacts=s.frames[last].impacts;
    assert.deepEqual(impacts.map(p=>p.age),[3*step,2*step,step,0]);
    assert.ok(impacts.every(p=>p.x===impacts[0].x&&p.y===impacts[0].y));
    for(const k of ['old','new','long']){
      assert.ok(empty(s.sample(last+60,k).frame));
      assert.equal(empty(s.sample(last+24,k).frame),k!=='long');
    }
  }
});

test('coverage measures combined visible residue separately from the next projectile',()=>{
  for(const rate of [2,3])for(const seed of seeds){
    const s=volleyStudy(seed,'normal','flow',rate);
    for(const start of s.starts.slice(1)){
      const at=s.stop+start-1;
      const [long,old,next]=['long','old','new'].map(k=>s.sample(at,k,'residue'));
      const q=next.stats;
      assert.equal(q.area,area(next.frame));
      assert.equal(q.disk,529);
      assert.ok(q.headArea>0&&q.covered<old.stats.covered&&q.overlap<old.stats.overlap);
      assert.ok(q.covered<long.stats.covered&&q.overlap<long.stats.overlap);
      if(rate===2)assert.ok(!q.covered&&q.overlap/q.headArea<.01);
      if(rate===3)assert.ok(q.covered/q.disk<.2&&q.overlap/q.headArea<.36);
      assert.deepEqual(s.sample(at,'old','shots').frame,s.sample(at,'new','shots').frame);
      console.log(rate,seed,at,...[long,old,next].map(({stats:t})=>[t.area,t.covered,t.overlap,t.headArea].join('/')));
    }
  }
});

test('single shot and volley seek are deterministic and reject invalid samples',()=>{
  const s=volleyStudy();
  assert.deepEqual(s.starts,[0]);
  const first=s.sample(s.stop+9,'new');
  s.sample(s.stop+43,'long');
  assert.deepEqual(s.sample(s.stop+9,'new'),first);
  assert.deepEqual(s.sample(s.stop,'new'),s.sample(s.stop,'long'));
  assert.ok(empty(s.sample(s.stop-1,'new','residue').frame));
  assert.ok(empty(s.sample(s.stop,'new','shots').frame));
  assert.throws(()=>volleyStudy(53,'normal','flow',1),RangeError);
  assert.throws(()=>s.sample(-1,'old'),RangeError);
  assert.throws(()=>s.sample(s.length,'new'),RangeError);
  assert.throws(()=>s.sample(0,'other'),RangeError);
  assert.throws(()=>s.sample(0,'new','other'),RangeError);
});
