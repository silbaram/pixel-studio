import test from 'node:test';
import assert from 'node:assert/strict';
import {composite} from '../upstream/src/core/fx.js';
import {paths,endings,wakeLife,heatOf} from '../tools/material-research/fire-end.js';
import {secondEndingStudy,quickLife,cancelLife,heatLife} from '../tools/material-research/fire-end-second.js';

const seeds=[53,5,17,79,3,73,0,4294967295];
const clear=f=>!f.color.some(Boolean)&&!f.light.some(Boolean);
function measure(f){
  const rgba=new Uint8ClampedArray(f.w*f.h*4);
  composite(f,rgba,0x221710,1);
  let sum=0,area=0,x=0,y=0;
  for(let i=0;i<f.color.length;i++){
    const j=i*4;
    sum+=Math.max(0,.2126*(rgba[j]-16)+.7152*(rgba[j+1]-23)+.0722*(rgba[j+2]-34));
    if(f.color[i]>>>24<128)continue;
    area++;
    x+=i%f.w-f.w/2;y+=Math.floor(i/f.w)-f.h/2;
  }
  return {sum,area,x:x/area,y:y/area};
}

test('same seed, both heads and all four routes keep the flight and detached paths intact',()=>{
  for(const path of paths)for(const orb of ['flow','original']){
    const s=secondEndingStudy(53,path,orb);
    for(const reason of endings){
      for(const n of [0,1,s.stop-1])assert.deepEqual(s.readSecond(n,reason),s.read(n,reason));
      for(let age=0;age<=wakeLife[reason];age++){
        const n=age+s.stop;
        assert.deepEqual(s.readSecond(n,reason,'wake'),s.read(n,reason,'wake'));
        if(age===wakeLife[reason])assert.ok(clear(s.readSecond(n,reason,'wake')));
      }
      assert.ok(clear(s.readSecond(s.length-1,reason)));
    }
  }
});

test('contact retains the actual hot centre for two frames, expands on arrival and peaks one frame later',()=>{
  for(const seed of seeds)for(const path of paths)for(const orb of ['flow','original']){
    const s=secondEndingStudy(seed,path,orb);
    const last=s.read(s.stop-1,'hit','effect');
    const first=s.readSecond(s.stop,'hit','effect'),second=s.readSecond(s.stop+1,'hit','effect');
    let carried=0;
    for(let y=-14;y<=14;y++)for(let x=-14;x<=14;x++){
      const i=(last.h/2+y)*last.w+last.w/2+x,c=last.color[i];
      if(c>>>24===255&&heatOf(c)===8){
        carried++;
        assert.equal(first.color[i],c);
        assert.equal(second.color[i],c);
      }
    }
    assert.ok(carried>10);
    const [before,at,peak,after]=[-1,0,1,2].map(j=>measure(s.readSecond(s.stop+j)));
    assert.ok(at.area>before.area&&at.sum>before.sum);
    assert.ok(peak.sum>at.sum&&peak.sum>after.sum);
  }
});

test('normal impacts rejoin the exact A-5 colour and light planes after the transition',()=>{
  const s=secondEndingStudy(53);
  for(let n=s.stop+7;n<s.length;n++){
    assert.deepEqual(s.readSecond(n),s.read(n));
  }
  const frame=s.readSecond(s.stop);
  s.readSecond(s.stop+42);
  assert.deepEqual(s.readSecond(s.stop),frame);
});

test('short impact keeps the shared strike, drops the smoke, and fully clears after 24 frames',()=>{
  const s=secondEndingStudy(53);
  for(let age=0;age<=60;age++){
    const n=s.stop+age;
    const quick=s.readSecond(n,'hit','all',true);
    if(age<8)assert.deepEqual(quick,s.readSecond(n));
    if(age===17)assert.ok(measure(quick).area<measure(s.readSecond(n)).area/5);
    if(age>=quickLife)assert.ok(clear(quick));
  }
  assert.ok(!clear(s.readSecond(s.stop+40)));
});

test('expiry carries the final velocity with drag and erodes on the way, without a hit or a white flash',()=>{
  for(const seed of seeds)for(const path of paths){
    const s=secondEndingStudy(seed,path),{stop,states}=s;
    const dir=s.move(1);
    const frame=j=>s.readSecond(stop+j,'expire','effect');
    const projection=f=>(dir.x*f.x+dir.y*f.y)/Math.hypot(dir.x,dir.y);
    const trail=states.expire;
    const dx=trail[stop].x-trail[stop-3].x,dy=trail[stop].y-trail[stop-3].y;
    assert.ok(Math.abs(dx*dir.y-dy*dir.x)<1e-8&&dx*dir.x+dy*dir.y>0);
    let delta=Infinity;
    for(let j=1;j<heatLife;j++){
      const a=s.move(j-1),b=s.move(j);
      const step=Math.hypot(b.x-a.x,b.y-a.y);
      assert.ok(step>0&&step<delta);
      delta=step;
      const f=frame(j);
      assert.equal(f.color.includes(0xffffffff),false);
      assert.equal(trail[stop+j].impact,null);
    }
    const [first,next,five]=[0,1,5].map(j=>measure(frame(j)));
    assert.ok(first.area>five.area&&first.sum>five.sum);
    assert.ok(projection(next)-projection(first)>2);
    assert.ok(projection(five)-projection(first)>5);
    assert.ok(projection(next)-projection(first)>(projection(five)-projection(next))/4);
    assert.ok(clear(frame(heatLife)));
    assert.ok(clear(s.readSecond(stop+15,'expire')));
  }
});

test('candidate cancellation contracts over three frames without light, then leaves exactly the original five-frame wake',()=>{
  for(const seed of seeds)for(const orb of ['original','flow']){
    const s=secondEndingStudy(seed,'normal',orb);
    let area=Infinity;
    for(let j=0;j<=5;j++){
      const n=s.stop+j;
      assert.ok(clear(s.read(n,'cancel','effect')));
      const f=s.readSecond(n,'cancel','effect');
      assert.ok(!f.light.some(Boolean)&&!f.color.includes(0xffffffff));
      const size=measure(f).area;
      if(j<cancelLife){assert.ok(size>0&&size<area);area=size}
      else{
        assert.ok(clear(f));
        assert.deepEqual(s.readSecond(n,'cancel'),s.read(n,'cancel'));
      }
    }
  }
});

test('bad sample coordinates and unknown events never select a drawing',()=>{
  const s=secondEndingStudy();
  for(const args of [[-1],[s.length],[s.stop+.2],[s.stop,'miss'],[s.stop,'expire','bad']])
    assert.throws(()=>s.readSecond(...args),RangeError);
});
