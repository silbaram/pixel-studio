import test from 'node:test';
import assert from 'node:assert/strict';
import {iceImpact} from '../tools/material-research/ice-impact.js';
import {fractureBlock,world} from '../tools/material-research/ice-block-mesh.js';
import {CrystalPanes} from '../tools/material-research/ice-crystal-mesh.js';

const seeds=[53,5,17,79,3,73];
const white=f=>f.color.reduce((sum,c)=>sum+(c===0xffffffff),0);
const volume=([x,y,z],[u,v,w],[a,b,c])=>Math.abs(x*(v*c-w*b)+y*(w*a-u*c)+z*(u*b-v*a))/6;

test('the closed pieces reconstruct the whole block and its actual surface seams',()=>{
  for(const seed of [...seeds,0,0xffffffff]){
    const {pieces,seams}=fractureBlock(seed);
    const cuts=[];
    let total=0;
    for(const q of pieces){
      const {vertices,faces}=q.mesh;
      const edges=new Map();
      for(const v of vertices){
        const source=world(v.slice(3,6));
        assert.ok(Math.hypot(v[0]+q.x-source[0],v[1]+q.y-source[1],v[2]+q.z-source[2])<1e-8);
        if(v[6]==='cut')cuts.push(v.slice(3,6));
      }
      for(const face of faces){
        const pts=face.map(i=>vertices[i]);
        for(let i=2;i<pts.length;i++)total+=volume(pts[0],pts[i-1],pts[i]);
        for(let i=0;i<pts.length;i++){
          const edge=[pts[i],pts[(i+1)%pts.length]].map(v=>v.slice(0,3).join()).sort().join('|');
          edges.set(edge,(edges.get(edge)??0)+1);
        }
      }
      assert.ok(edges.size>=6&&[...edges.values()].every(count=>count===2));
    }
    assert.ok(Math.abs(total-30*30*24)<1e-6);
    for(const kind of ['front','side','top'])assert.ok(seams.some(s=>s.kind===kind));
    for(const {ends} of seams)for(const point of ends){
      assert.ok(cuts.some(v=>point.every((x,i)=>Math.abs(x-v[i])<1e-8)));
    }
  }
});

test('both native scale references retain their entire original frame on the taller stage',()=>{
  const old=iceImpact('shatter'),view=iceImpact('shatterView');
  assert.deepEqual([view.width,view.height,view.length,view.fps],[256,192,84,30]);
  for(let n=0;n<view.length;n++){
    const refs=old.read(n);
    const [left,right]=view.read(n);
    const [first,again]=view.read(n,{reference:'first'});
    assert.deepEqual(right,again);
    for(const [i,f] of [left,first].entries())for(const channel of ['color','light']){
      const src=refs[i];
      for(let y=0;y<src.h;y++){
        const offset=(y+src.oy-f.oy)*f.w+src.ox-f.ox;
        assert.deepEqual(f[channel].subarray(offset,offset+src.w),src[channel].subarray(y*src.w,(y+1)*src.w));
      }
    }
  }
});

test('the reflection, two white frames, break and landing remain legible at every preset',()=>{
  for(const seed of seeds){
    const scene=iceImpact('shatterView',seed);
    for(const angle of [0,15,30,45,60,90]){
      const draw=(n,options)=>scene.read(n,{angle,...options})[1];
      const bright=draw(5);
      assert.notDeepEqual(draw(5,{shine:false}).color,bright.color);
      const cracks=draw(17),warn=draw(19);
      assert.ok(white(warn)>white(cracks)*3);
      assert.ok(white(draw(20))>white(cracks)*3);
      assert.ok(white(draw(21))<white(warn)/2);
      const fragments=draw(26);
      assert.notDeepEqual(draw(26,{mist:false}).color,fragments.color);
      assert.ok(draw(45).color.some(Boolean));
      const last=draw(83);
      assert.ok(!last.color.some(Boolean)&&!last.light.some(v=>v&0xffffff));
      assert.deepEqual(draw(26),fragments);
    }
  }
  for(const angle of [-1,91,NaN,'30'])assert.throws(()=>iceImpact('shatterView').read(0,{angle}),RangeError);
});

test('rotating the viewer during playback cannot move a contact, rebound or skid',t=>{
  const update=CrystalPanes.prototype.update;
  let events,step;
  t.mock.method(CrystalPanes.prototype,'update',function(dt){
    const land=this.onLand,skid=this.onSkid;
    this.onLand=(q,...args)=>{
      const point=this.corners(q).reduce((a,b)=>a[1]>b[1]?a:b);
      assert.ok(Math.abs(point[1]+.5)<1e-6);
      events.push(['land',step,...point]);
      land(q,...args);
    };
    this.onSkid=(q,...args)=>{events.push(['skid',step,q.x,q.z]);skid(q,...args)};
    update.call(this,dt);
    this.onLand=land;
    this.onSkid=skid;
    step++;
  });
  const simulate=angleAt=>{
    events=[];step=0;
    const scene=iceImpact('shatterView');
    for(let n=0;n<scene.length;n++)scene.read(n,{angle:angleAt(n)});
    return events;
  };
  const events0=simulate(()=>0);
  assert.ok(events0.some(([type,,,y,z])=>type==='land'&&z>10));
  assert.ok(events0.some(([type,,,y,z])=>type==='land'&&z< -10));
  assert.ok(events0.some(([type])=>type==='skid'));
  assert.deepEqual(simulate(()=>90),events0);
  assert.deepEqual(simulate(n=>n*23%91),events0);
});
