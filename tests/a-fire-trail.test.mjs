import test from 'node:test';
import assert from 'node:assert/strict';
import {fireTrailStudy} from '../tools/material-research/fire-trail.js';
import {fireTrailViews,materialStudy} from '../docs/design-system/material-cases.js';
import {cycle,scene,standalone} from '../tools/material-research/combinations/forms.js';
import {render} from '../tools/material-research/combinations/render.js';
import {orbStudy} from '../tools/material-research/orb-study.js';
import {fireInk} from '../tools/material-research/study-paint.js';

const seeds=[53,5,17,79,3,73,0,0xffffffff];
const routes=['solo','normal','bend'];
const selection={orb:'fire',trail:'fire',burst:'fire'};
const colors=new Set(fireInk.map(c=>c>>>0));

test('fire comparison reproduces the 5-4 trail at every age and leaves the launch clear',()=>{
  for(const route of routes){
    const s=materialStudy('fire',53,'trail',route);
    const flight=route==='solo'?null:scene(selection,route,53);
    assert.equal(s.length,flight?.stop??cycle);
    for(const [,n] of fireTrailViews[route].marks)assert.ok(n>=0&&n<s.length);
    for(let n=0;n<s.length;n++){
      const [a,b]=s.read(n);
      const part=flight?flight.states[n].parts.trail:standalone('trail','fire',53,n);
      if(!part){
        assert.equal(n,0);
        for(const f of [a,b])assert.ok(!f.color.some(Boolean)&&!f.light.some(Boolean));
        continue;
      }
      assert.deepEqual(a,render(part));
      assert.notDeepEqual(a.color,b.color);
      assert.ok(b.color[72*b.w+88]);
      assert.ok(b.color.every(c=>!c||colors.has(c)));
    }
    for(const n of [-1,.5,s.length])assert.throws(()=>s.read(n),RangeError);
    assert.throws(()=>s.read(0,'orb'),RangeError);
    assert.throws(()=>s.read(0,'trail','other'),RangeError);
  }
  assert.throws(()=>fireTrailStudy(-1),RangeError);
  assert.throws(()=>fireTrailStudy(5,'cancel'),RangeError);
});

test('both approved heads match the orb study, including turns and the cycle boundary',()=>{
  for(const route of routes){
    const s=fireTrailStudy(17,route),orb=orbStudy(17,route);
    for(const n of [s.length-1,0,1,16,17,24,29,35,...(route==='bend'?[36,37]:[])]){
      const bare=s.read(n),baseline=orb.read(n);
      if(route!=='solo')assert.deepEqual(s.point(n),baseline.point);
      for(const name of ['original','flow']){
        const body=name==='original'?baseline.base:baseline.flow;
        const pair=s.read(n,'trail',name);
        if(n===0&&route!=='solo')assert.deepEqual(pair,[body,body]);
        for(const [j,f] of pair.entries()){
          assert.notEqual(f.color,bare[j].color);
          for(let i=0;i<f.color.length;i++){
            assert.equal(f.color[i],body.color[i]||bare[j].color[i]);
            if(body.color[i])assert.equal(f.light[i],body.light[i]);
          }
        }
      }
      assert.deepEqual(bare,fireTrailStudy(17,route).read(n));
    }
  }
});

// Compare ink only, away from the fixed attachment and the cooling tip.
// Lower error after shifting toward the tail indicates rearward flow.
test('hot folds travel back through the loop, with no flat cut at the end',()=>{
  const sum=c=>(c&255)+(c>>>8&255)+(c>>>16&255);
  for(const seed of seeds){
    const s=fireTrailStudy(seed);
    const shifts=[-4,0,4],error=[0,0,0];
    for(let n=0;n<cycle;n++){
      const a=s.read(n)[1],b=s.read((n+1)%cycle)[1];
      for(let y=54;y<=90;y++){
        assert.equal(a.color[y*a.w+6],0);
        for(let d=21;d<=66;d++){
          const i=y*a.w+88-d;
          for(let j=0;j<shifts.length;j++)error[j]+=Math.abs(sum(a.color[i])-sum(b.color[i-shifts[j]]));
        }
      }
    }
    assert.ok(error[2]<error[1]&&error[2]<error[0],String(seed));
  }
});

test('all three head options fit the viewer and the bare wake stays within the past path',()=>{
  for(const route of routes)for(const seed of seeds){
    const s=fireTrailStudy(seed,route);
    const flight=route==='solo'?null:scene(selection,route,seed);
    for(let n=0;n<s.length;n++){
      const path=flight?.states[n].parts.trail?.path;
      const last=path?.at(-1),prior=path?.at(-2);
      const point=s.point(n);
      for(const head of [false,'flow','original'])for(const f of s.read(n,'trail',head)){
        for(let i=0;i<f.color.length;i++){
          if(!f.color[i]&&!f.light[i])continue;
          const x=i%f.w-88,y=Math.floor(i/f.w)-72;
          const tx=x+(head?24:40),half=route==='bend'?60:40;
          if(tx< -63||tx>=63||y< -half||y>=half)assert.fail([route,seed,n,head,x,y].join('/'));
          if(point)assert.ok(Math.abs(point.x+x-213)<174&&Math.abs(point.y+y-(route==='bend'?107:135))<84);
          if(path&&!head){
            assert.ok(x*path[1].x+y*path[1].y>=0);
            assert.ok((x-last.x)*(last.x-prior.x)+(y-last.y)*(last.y-prior.y)<=0);
          }
        }
      }
    }
  }
});
