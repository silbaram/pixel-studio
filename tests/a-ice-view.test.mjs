import test from 'node:test';
import assert from 'node:assert/strict';
import {effectView} from '../tools/material-research/effect-view.js';
import {iceImpact} from '../tools/material-research/ice-impact.js';
import {CrystalPanes} from '../tools/material-research/ice-burst-view.js';

test('elevation preserves world distances and uses the same floor for every material',()=>{
  assert.deepEqual(effectView(0).project(8,20,7),[8,-20,7]);
  assert.deepEqual(effectView(90).project(8,20,7),[8,7,20]);
  for(let angle=0;angle<=90;angle++){
    const view=effectView(angle);
    const [x,y,near]=view.project(8,20,-7);
    assert.equal(x,8);
    assert.ok(Math.abs(y*y+near*near-449)<1e-9);
    assert.equal(view.ground(-7),view.y(0,-7));
  }
  for(const angle of [NaN,Infinity,-1,91,'45'])assert.throws(()=>effectView(angle),RangeError);
});

test('both reference takes keep their pixels when padded for the rotating view',()=>{
  const s=iceImpact('burstView'),previous=iceImpact('burst3');
  assert.deepEqual([s.width,s.height,s.ground,s.length,s.fps],[176,216,128,54,30]);
  for(let n=0;n<s.length;n++){
    const pair=previous.read(n);
    const [left,right]=s.read(n);
    const [other,again]=s.read(n,{reference:'second',angle:45});
    assert.deepEqual(right,again);
    for(const [i,f] of [other,left].entries())for(const channel of ['color','light']){
      const a=(s.ground-previous.ground)*s.width,b=a+pair[i][channel].length;
      assert.deepEqual(f[channel].subarray(a,b),pair[i][channel]);
      assert.ok(!f[channel].subarray(0,a).some(Boolean)&&!f[channel].subarray(b).some(Boolean));
    }
  }
});

test('the burst sharpens the same anchored point from above, without changing the flash or the fall',()=>{
  for(const seed of [53,5,17,79,3,73]){
    const study=iceImpact('burstView',seed);
    const compare=(n,angle)=>study.read(n,{angle,reference:'view1'});
    const [old,sharp]=compare(0,90);
    // Scan only the centre blade, away from the ring and side blades.
    const row=(f,y)=>{
      const start=(study.ground+y)*f.w+f.w/2-12;
      return f.color.subarray(start,start+28).filter(c=>c>>>24>=250).length;
    };
    assert.equal(row(sharp,-42),row(old,-42));
    assert.ok(row(sharp,-42)>0);
    assert.ok(row(sharp,-22)<row(old,-22));
    assert.ok(row(sharp,-30)<row(sharp,-22));
    for(let n=0;n<study.length;n++){
      const angles=n<6?[0,45,70,80,85,90]:[90];
      for(const angle of angles){
        const [before,after]=compare(n,angle);
        assert.deepEqual(before.light,after.light);
        if(angle<=70||n>=6)assert.deepEqual(before.color,after.color);
        else if(n<=2)assert.notDeepEqual(before.color,after.color);
      }
    }
    assert.deepEqual(study.read(0,{angle:90})[1],sharp);
    assert.deepEqual(compare(0,90)[0],old);
  }
});

test('the same world contacts survive camera changes, including a mid-flight change',t=>{
  const update=CrystalPanes.prototype.update;
  let events,step;
  t.mock.method(CrystalPanes.prototype,'update',function(dt){
    const land=this.onLand;
    this.onLand=(q,...args)=>{
      const point=this.corners(q).reduce((a,b)=>a[1]>b[1]?a:b);
      events.push([step,...point]);
      land(q,...args);
    };
    update.call(this,dt);
    this.onLand=land;
    step++;
  });
  const simulate=angleAt=>{
    const s=iceImpact('burstView',53);
    events=[];step=0;
    for(let n=0;n<s.length;n++)s.read(n,{angle:angleAt(n)});
    return events;
  };
  const contacts=simulate(()=>0);
  assert.ok(contacts.length>20);
  assert.ok(contacts.some(([,,,z])=>z>12)&&contacts.some(([,,,z])=>z< -12));
  assert.deepEqual(simulate(()=>90),contacts);
  assert.deepEqual(simulate(n=>(n*19)%91),contacts);
});

test('spikes, shards and residue share the elevation even with the ground ring gone',()=>{
  for(const seed of [53,5,17,79,3,73]){
    const s=iceImpact('burstView',seed);
    for(const n of [0,5,17,25,36]){
      const views=[0,45,90].map(angle=>s.read(n,{angle,mist:false})[1]);
      assert.notDeepEqual(views[0].color,views[1].color);
      assert.notDeepEqual(views[1].color,views[2].color);
      if(n===36){
        const span=views.map(f=>{
          const rows=new Set();
          f.color.forEach((c,i)=>{if(c>>>24>=128)rows.add(Math.floor(i/f.w))});
          return Math.max(...rows)-Math.min(...rows);
        });
        assert.ok(span[0]<12&&span[1]>40&&span[2]>span[1],seed+' / '+span);
      }
    }
    const shot=s.read(17,{angle:30})[1];
    assert.notDeepEqual(shot.color,s.read(17,{angle:30,mist:false})[1].color);
    assert.notDeepEqual(s.read(1)[1].color,s.read(1,{shine:false})[1].color);
    s.read(0,{angle:90});
    assert.deepEqual(s.read(17,{angle:30})[1],shot);
    const end=s.read(53)[1];
    assert.ok(!end.color.some(Boolean)&&!end.light.some(c=>c&0xffffff));
  }
});
