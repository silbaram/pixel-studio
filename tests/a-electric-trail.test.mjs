import test from 'node:test';
import assert from 'node:assert/strict';
import {materialStudy,trailViews} from '../docs/design-system/material-cases.js';
import {electricTrailStudy,trailRoutes} from '../tools/material-research/electric-trail.js';
import {electricOrbStudy,orbPower} from '../tools/material-research/electric-orb.js';
import {cycle,scene,standalone} from '../tools/material-research/combinations/forms.js';
import {render} from '../tools/material-research/combinations/render.js';

const seeds=[5,53,17,79,3,73,0,0xffffffff];
const selection={orb:'electric',trail:'electric',burst:'electric'};

test('three trail views preserve the 5-4 baseline and stop before impact',()=>{
  assert.deepEqual(Object.keys(trailViews),trailRoutes);
  for(const route of trailRoutes){
    const s=materialStudy('lightning',5,'trail',route);
    const flight=route==='solo'?null:scene(selection,route,5);
    assert.equal(s.length,flight?.stop??cycle);
    for(const [,n] of trailViews[route].marks)assert.ok(n>=0&&n<s.length);
    for(let n=0;n<s.length;n++){
      const [base,trail]=s.read(n);
      const part=flight?flight.states[n].parts.trail:standalone('trail','electric',5,n);
      if(flight)assert.deepEqual(s.point(n),flight.states[n].parts.orb.point);
      if(!part){
        for(const f of [base,trail])assert.ok(!f.color.some(Boolean)&&!f.light.some(Boolean));
        continue;
      }
      assert.deepEqual(base,render(part));
      assert.notDeepEqual(base.color,trail.color);
      assert.ok(trail.color[part.pivot.y*trail.w+part.pivot.x]);
    }
    for(const n of [-1,.5,s.length])assert.throws(()=>s.read(n),RangeError);
    assert.throws(()=>s.read(0,'orb'),RangeError);
  }
  assert.throws(()=>electricTrailStudy(5,'miss'),RangeError);
  assert.throws(()=>electricTrailStudy(-1),RangeError);
});

test('the chosen orb overlays both trails identically, including after the 36-frame wrap',()=>{
  const orb=electricOrbStudy(53);
  const s=electricTrailStudy(53,'bend');
  for(const n of [41,0,2,16,24,29,35,36,37]){
    const body=orb.read(n%cycle)[1];
    const before=s.read(n);
    const together=s.read(n,'trail',true);
    if(!n)assert.deepEqual(together,[body,body]);
    for(let j=0;j<2;j++){
      const f=together[j];
      assert.notEqual(f.color,before[j].color);
      assert.notEqual(f.light,before[j].light);
      for(let i=0;i<f.color.length;i++){
        if(body.color[i]){
          assert.equal(f.color[i],body.color[i]);
          assert.equal(f.light[i],body.light[i]);
        }else assert.equal(f.color[i],before[j].color[i]);
      }
    }
    assert.deepEqual(before,electricTrailStudy(53,'bend').read(n));
  }
});

test('a flash travels down the channel, leaving a thin blue tip beyond the white core',()=>{
  assert.deepEqual([2,4,5,13,17,27,30].map(orbPower),[1,0,.85,1,.85,1,.85]);
  for(const seed of seeds){
    const s=electricTrailStudy(seed);
    for(let n=0;n<cycle;n++){
      const f=s.read(n)[1];
      const white=d=>f.color.some((c,i)=>c===0xffffffff&&i%f.w===88-d);
      assert.equal(white(48),orbPower(n-3)>.5);
      assert.ok(!white(68));
      assert.ok(f.color.some((c,i)=>c&&i%f.w===88-68));
    }
  }
});

test('the old part of the trail stays closer to its world position than to the moving head',()=>{
  for(const seed of seeds){
    const s=electricTrailStudy(seed,'normal');
    let anchored=0,attached=0;
    for(let n=13;n<s.length;n++){
      const a=s.read(n-1)[1],b=s.read(n)[1],step=s.point(n).x-s.point(n-1).x;
      for(let i=0;i<b.color.length;i++){
        const d=88-i%b.w;
        if(d<18||d>60||!b.color[i])continue;
        if(a.color[i+step])anchored++;
        if(a.color[i])attached++;
      }
    }
    assert.ok(anchored>attached,`seed ${seed}`);
  }
});

test('both layers fit at native size and while tracking turns, with no wake past either end',()=>{
  for(const route of trailRoutes)for(const seed of seeds){
    const s=electricTrailStudy(seed,route);
    const flight=route==='solo'?null:scene(selection,route,seed);
    for(let n=0;n<s.length;n++){
      const path=flight?.states[n].parts.trail?.path;
      const previous=path?.at(-2),last=path?.at(-1);
      for(const overlay of [false,true])for(const f of s.read(n,'trail',overlay)){
        for(let i=0;i<f.color.length;i++){
          if(!f.color[i]&&!f.light[i])continue;
          const x=i%f.w-88,y=Math.floor(i/f.w)-72;
          const tx=x+(overlay?24:40),half=route==='bend'?60:40;
          if(tx< -63||tx>=63||y< -half||y>=half)assert.fail([route,seed,n,x,y].join('/'));
          if(flight){
            const pos=s.point(n);
            assert.ok(Math.abs(pos.x+x-213)<174&&Math.abs(pos.y+y-(route==='bend'?107:135))<84);
          }
          if(path&&!overlay){
            assert.ok(x*path[1].x+y*path[1].y>=0);
            assert.ok((x-last.x)*(last.x-previous.x)+(y-last.y)*(last.y-previous.y)<=0);
          }
        }
      }
    }
  }
});
