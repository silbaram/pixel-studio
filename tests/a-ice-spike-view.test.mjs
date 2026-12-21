import test from 'node:test';
import assert from 'node:assert/strict';
import {spikeStage,spikeView} from '../tools/material-research/ice-spike-view.js';
import {CrystalPanes} from '../tools/material-research/ice-crystal-mesh.js';

const differs=(a,b)=>a.some((v,i)=>v!==b[i]);
const white=0xffffffff;

test('spatial spike playback is seekable and camera changes leave the current frame intact',()=>{
  assert.deepEqual(spikeStage,{width:320,height:208,x:48,y:120});
  for(const seed of [5,3,17,73,53,79]){
    const read=spikeView(seed);
    let sample;
    for(const n of [7,22,30,43,51,61]){
      const side=read(n,0).color.slice();
      const middle=structuredClone(read(n));
      const overhead=read(n,90);
      assert.ok(differs(side,middle.color)&&differs(middle.color,overhead.color),seed+' / '+n);
      assert.deepEqual(read(n,45),middle);
      if(n===51)sample=middle;
    }
    read(7,90,'body');
    assert.deepEqual(read(51),sample);
    const end=read(89);
    assert.ok(!end.color.some(Boolean)&&!end.light.some(c=>c&0xffffff));
  }
  const read=spikeView(5);
  const sample=read(30).color.slice();
  assert.ok(differs(sample,spikeView(73)(30).color));
  assert.ok(differs(sample,spikeView(5,true)(30).color));
  assert.throws(()=>spikeView(-1),RangeError);
  assert.throws(()=>spikeView(5,false,4),RangeError);
  for(const args of [[90],[-1],[.5],[30,91],[30,NaN],[30,45,'bad']])
    assert.throws(()=>read(...args),RangeError);
});

test('the standing ice itself foreshortens at 45 degrees, with the ground and light removed',()=>{
  const height=frame=>spikeStage.y-Math.floor(frame.color.findIndex(Boolean)/frame.w);
  for(const seed of [5,3,17,73,53,79]){
    const first=spikeView(seed,false,1),second=spikeView(seed);
    const heights=[];
    for(let a=0;a<=90;a++){
      const h=height(second(22,a,'body'));
      if(a)assert.ok(Math.abs(h-heights[a-1])<=1,'height jump at '+a+' degrees');
      heights.push(h);
    }
    const side=height(first(22,0,'body'));
    assert.equal(heights[0],side);
    assert.ok(height(first(22,45,'body'))>=side);
    assert.ok(heights[45]/side>.64&&heights[45]/side<.78);
    assert.ok(heights[90]>0&&heights[90]<heights[45]);
  }
});

test('the shoulder and tip belong to the same solid before and after the cut',t=>{
  const corners=CrystalPanes.prototype.corners;
  const standing=new Set(),fragments=new Set();
  t.mock.method(CrystalPanes.prototype,'corners',function(q){
    const points=q.mesh.vertices;
    // Both sides of the shoulder meet, the cross-section has depth, and
    // both parts remain present in the physical fragments after shattering.
    const key=([x,y,z])=>[x,y,z].map(v=>Math.round(v*1e6)).join(',');
    const lower=new Set(points.filter(v=>!v[6]).map(key));
    const seam=points.filter(v=>v[6]&&lower.has(key(v)));
    if(seam.length){
      const result=q.tip?standing:fragments;
      for(const [,,,s,v,side] of seam)result.add(key([s,v,side]));
      assert.ok(seam.some(a=>seam.some(b=>Math.abs(a[2]-b[2])>.1)));
    }
    return corners.call(this,q);
  });
  const read=spikeView(5);
  read(22,45,'body');
  assert.ok(standing.size>0);
  read(43,45,'body');
  assert.deepEqual(fragments,standing);
});

test('high views narrow the shoulder progressively while retaining the feet and tips',t=>{
  const corners=CrystalPanes.prototype.corners;
  const shapes=[];
  t.mock.method(CrystalPanes.prototype,'corners',function(q){
    const pts=corners.call(this,q);
    if(q.tip){
      const section=pts.filter((_,i)=>q.mesh.vertices[i][6]).map(p=>p[2]);
      const roots=pts.filter((_,i)=>Math.abs(q.mesh.vertices[i][4])<1e-6);
      shapes.push({tip:q.tip,roots,height:-q.y,depth:Math.max(...section)-Math.min(...section)});
    }
    return pts;
  });
  const measure=(read,a)=>{
    shapes.length=0;
    read(22,a,'body');
    return shapes.reduce((x,y)=>x.height>y.height?x:y);
  };
  for(const seed of [5,3,17,73,53,79]){
    const old=spikeView(seed,false,2),latest=spikeView(seed);
    let previous=Infinity;
    for(let a=70;a<=90;a++){
      const first=measure(old,a),current=measure(latest,a);
      assert.deepEqual(current.tip,first.tip);
      assert.deepEqual(current.roots,first.roots);
      assert.ok(current.depth<=previous+1e-6);
      if(a>=80)assert.ok(current.depth<first.depth*.7);
      if(a===90)assert.ok(current.depth>0&&current.depth<first.depth*.5);
      previous=current.depth;
    }
    for(const n of [7,22,30,41,43,48,61]){
      for(const a of [0,45,60,70])assert.deepEqual(latest(n,a),old(n,a));
      if(n>=48)assert.deepEqual(latest(n,90),old(n,90));
    }
  }
});

test('the fifth reflection travels on fixed planes, then the two white warning frames precede the split',()=>{
  for(const angle of [0,2,30,45,80,85,90]){
    const read=spikeView(5);
    const rest=read(22,angle,'body').color.slice();
    const lit=read(30,angle,'body');
    assert.ok(!lit.light.some(Boolean));
    assert.ok(rest.every((c,i)=>Boolean(c)===Boolean(lit.color[i])));
    assert.ok(lit.color.filter(c=>c===white).length>rest.filter(c=>c===white).length);
    for(const n of [41,42]){
      const body=read(n,angle,'body');
      assert.ok(body.color.some(Boolean)&&body.color.every(c=>!c||c===white));
    }
    assert.ok(read(43,angle,'body').color.some(c=>c&&c!==white));
    for(const n of [7,22,30,41,42,51]){
      const full=read(n,angle).color.slice();
      assert.equal(differs(full,read(n,angle,'glint').color),n===30);
    }
  }
});

test('changing elevation during the spike wave preserves the time and vertex of every shard landing',t=>{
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
  const simulate=(angleAt,revision=3)=>{
    const read=spikeView(53,false,revision);
    events=[];step=0;
    for(let n=0;n<90;n++)read(n,angleAt(n));
    return events;
  };
  const contacts=simulate(()=>0);
  assert.ok(contacts.length>20);
  assert.ok(contacts.every(([,,y])=>Math.abs(y+.5)<1e-6));
  assert.ok(contacts.some(([,,,z])=>z>10)&&contacts.some(([,,,z])=>z< -10));
  assert.deepEqual(simulate(()=>90),contacts);
  assert.deepEqual(simulate(()=>90,2),contacts);
  assert.deepEqual(simulate(n=>n*13%91),contacts);
});

test('spike ink and glow clear all four canvas edges throughout the wave',()=>{
  const read=spikeView(5);
  for(let n=0;n<90;n++)for(const angle of [0,45,90]){
    const {color,light,w,h}=read(n,angle);
    const empty=i=>!color[i]&&!(light[i]&0xffffff);
    for(let x=0;x<w;x++)assert.ok(empty(x)&&empty((h-1)*w+x));
    for(let y=1;y<h-1;y++)assert.ok(empty(y*w)&&empty((y+1)*w-1));
  }
});
