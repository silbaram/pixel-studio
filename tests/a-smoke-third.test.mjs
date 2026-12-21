import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createFrame} from '../upstream/src/core/fx.js';
import {scene} from '../tools/material-research/combinations/forms.js';
import {smokeStudy,smokeScenes,approvedColumn,selectionStep,paintContactWake} from '../tools/material-research/smoke-study.js';

const seeds=[5,17,53,79];
// Right column of step=second captured before promotion. Both color (RGBA)
// and light, including the legacy hit foreground and the isolated smoke.
const golden={
  camp:'e4e417df82f02bd55a9ef0aca138f165de1a7084eccbe463b8c465ae018307bb',
  hold:'cdb53febbc9ca10da7c6907766924f461bf3fc3ad847bcffaf9fce8033ffc6ee',
  torch:'6a2b241d35ebf0290b8610a0b87acebdf8ed457e54ff406a4e9d5b06590067bd',
  normal:'22afe92b292515f614c323e844502b2fdad61adb6895a2964864f707b5c99a6a',
  bend:'9a09495c790840e627abb78dcbc5ee8ee8dc4f3eae4f30de05f71ead88779a20',
  burst:'412f26a693e467c76c0390618592e77be62418c59f70b958520c25da2409a424'
};
for(const [key,expected] of Object.entries(golden)){
  test('selected smoke and preserved burst comparison · '+key,()=>{
    const view=['bend','normal'].includes(key)?'trail':key==='hold'?'camp':key;
    const hash=createHash('sha256');
    for(const seed of seeds){
      const s=smokeStudy(view,seed,{hold:key==='hold',route:key==='normal'?'normal':'bend'});
      const layers=view==='trail'?['all','smoke','impact']:['all','smoke'];
      for(const layer of layers){
        for(let n=0;n<s.lengthFor(layer);n++){
          const [f]=s.read(n,view==='burst'?'third':'guide',layer,n%91);
          hash.update(f.color).update(f.light);
          if(n%23===0)assert.deepEqual(s.read(n,'second',layer,n%91)[1],f);
        }
      }
    }
    assert.equal(hash.digest('hex'),expected);
  });
}

// Captured from the right of step=third before registering the burst guide.
const burstPrints={
  5:'3a1ec0b0bdd38df35fe6f7630fd829162448dd179e76ff9e5080d5a18a0b56e9',
  17:'00e2bc9b2efa5aae64de2e3fa4be1671d6d35eabc9a479b3a1453e5678eeef7c',
  53:'2304acc9ec936c3eebfd4b388975e1cd29b57ccde521067f2122ce63c9f32e70',
  79:'ac64a5d90f7febf7832a425e3253058497aefc772267452fb1fb413fb542fb08'
};
for(const seed of seeds)test('approved burst RGBA and light · '+seed,()=>{
  const s=smokeStudy('burst',seed),hash=createHash('sha256');
  assert.equal(s.length,60);
  for(const layer of ['all','smoke'])for(let n=0;n<s.length;n++){
    const [f]=s.read(n,'guide',layer);
    assert.deepEqual(f,s.read(n,'third',layer)[1]);
    hash.update(f.color).update(f.light);
    if(n===24||n===34||n===59)
      assert.deepEqual(s.read(n,'baseline',layer),[s.read(n,'full',layer)[0],f]);
  }
  assert.equal(hash.digest('hex'),burstPrints[seed]);
});

test('selection follows the approved column only',()=>{
  assert.equal(Object.values(smokeScenes).filter(s=>s.approved).length,7);
  for(const [view,spec] of Object.entries(smokeScenes)){
    assert.ok(spec.steps.includes(selectionStep(view)));
    assert.equal(approvedColumn(view,selectionStep(view)),view==='ground'?0:1);
  }
  for(const view of ['torch','camp','trail']){
    assert.equal(approvedColumn(view,'second'),1);
    assert.equal(approvedColumn(view,'original'),1);
    assert.equal(approvedColumn(view,'full'),-1);
  }
  assert.equal(approvedColumn('trail','reactive'),0);
  assert.equal(approvedColumn('trail','signal'),-1);
  assert.equal(approvedColumn('burst','baseline'),1);
  for(const step of ['full','original','second'])assert.equal(approvedColumn('burst',step),-1);
});

// Measure the isolated smoke, not the highlights or background. Additional
// coverage probes are one bullseye radius at 48px above and to either side.
function measure(f,view){
  const [cx,cy]=smokeScenes[view].target;
  let mass=0,moment=0,center=0,upper=0,sides=0;
  for(let j=0;j<f.color.length;j++){
    const alpha=(f.color[j]>>>24)/255;
    if(!alpha)continue;
    const col=j%f.w,row=Math.floor(j/f.w),x=col-cx,y=row-cy;
    assert.ok(col>0&&col<f.w-1&&row>0&&row<f.h-1);
    mass+=alpha;moment-=alpha*y;
    if(x*x+y*y<=100)center+=alpha;
    if(x*x+(y+48)**2<=169)upper+=alpha;
    if((Math.abs(x)-48)**2+y*y<=169)sides+=alpha;
  }
  return {mass,height:mass?moment/mass:0,center:center*100/317,upper:upper*100/529,sides:sides*100/1058};
}

test('unannounced contact affects old parcels only after the confirmed sample',()=>{
  // Branch at arbitrary times, before the scheduled endpoint. A rejected
  // contact must give the same result as not receiving that event.
  const {states}=scene({orb:'fire',trail:'smoke',burst:'fire'},'bend',53);
  const render=history=>{
    const f=createFrame(416,210);
    paintContactWake(f,53,history);
    return f;
  };
  for(const t of [12,24,32]){
    const prefix=states.slice(0,t);
    const without=prefix.slice(),withHit=prefix.slice(),rejected=prefix.slice();
    for(let n=t;n<t+12;n++){
      for(const [history,confirmed] of [[withHit,true],[rejected,false],[without,null]]){
        const events=n===t&&confirmed!==null?[{type:'contact',confirmed}]:[];
        history.push({n,events,parts:{}});
      }
      const control=render(without);
      assert.deepEqual(control,render(rejected));
      if(n===t)assert.deepEqual(control,render(withHit));
      if(n===t+5)assert.notDeepEqual(control,render(withHit));
    }
  }
});

for(const route of ['normal','bend'])test('contact, guide and unbraked wake · '+route,t=>{
  const stop=route==='normal'?36:42;
  for(const seed of seeds){
    const s=smokeStudy('trail',seed,{route});
    for(let n=0;n<=stop;n++)assert.deepEqual(...s.read(n,'signal','all'));
    const mass=[];
    for(let n=stop;n<=stop+20;n++){
      const [fixed,live]=s.read(n,'reactive','smoke');
      const [unbraked,copy]=s.read(n,'signal','smoke');
      assert.deepEqual(copy,live);
      const [a,b]=s.read(n,'reactive','impact');
      assert.deepEqual(a.light,b.light);
      if(n===stop)assert.ok(a.light.some(Boolean));
      const m=measure(live,'trail');
      mass.push(m.mass);
      if(n===stop+5){
        const values=[unbraked,fixed,live].map(f=>measure(f,'trail').center);
        assert.ok(values[2]<values[0]);
        t.diagnostic(seed+' center % control/guide/signal '+values.map(v=>v.toFixed(1)).join('/'));
      }
    }
    assert.ok(mass[5]>0&&mass.at(-1)===0);
    assert.ok(mass.slice(1).every((v,i)=>mass[i]-v<mass[0]*.3));
    assert.ok(s.read(stop+59,'reactive','impact').every(f=>!f.color.some(Boolean)&&!f.light.some(Boolean)));
  }
});

test('burst changes vertical timing with no pre-hit or early cooling change',t=>{
  for(const seed of seeds){
    const s=smokeStudy('burst',seed);
    const rows=[[],[]];
    for(let n=0;n<s.length;n++){
      const [a,b]=s.read(n,'third');
      if(n<=17)assert.deepEqual(a,b);
      assert.deepEqual(a.light,b.light);
      s.read(n,'third','smoke').forEach((f,i)=>rows[i].push(measure(f,'burst')));
    }
    const peak=rows.map(r=>{
      const speeds=r.slice(23,35).map((sample,i)=>sample.height-r[i+22].height);
      const mean=key=>r.slice(28,45).reduce((sum,m)=>sum+m[key],0)/17;
      const values=[(r[34].height-r[22].height)/12,Math.max(...speeds),
        r[24].center,r[32].center,r[36].center,mean('upper'),mean('sides')];
      t.diagnostic(seed+' mean/peak/center24/32/36/upper/sides '+values.map(v=>v.toFixed(2)).join('/'));
      assert.ok(r[24].center>90&&r[44].center<5&&r[50].mass>0&&r[59].mass===0);
      return Math.max(...speeds);
    });
    assert.ok(peak[1]<peak[0]);
    assert.ok(rows[1][24].mass>rows[0][24].mass*.9);
  }
});
