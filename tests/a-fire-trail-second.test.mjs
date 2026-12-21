import test from 'node:test';
import assert from 'node:assert/strict';
import {materialStudy,fireSteps} from '../docs/design-system/material-cases.js';
import {fireTrailStudy} from '../tools/material-research/fire-trail.js';
import {secondFireTrailStudy} from '../tools/material-research/fire-trail-second.js';
import {scene,standalone} from '../tools/material-research/combinations/forms.js';
import {render} from '../tools/material-research/combinations/render.js';
import {drawFlowOrb} from '../tools/material-research/orb-flow.js';
import {fireInk} from '../tools/material-research/study-paint.js';

const seeds=[53,5,17,79,3,73,0,0xffffffff];
const routes=['normal','bend','solo'];
const heads=['flow',false,'original'];
const selection={orb:'fire',trail:'fire',burst:'fire'};
const palette=new Set(fireInk.map(c=>c>>>0));

test('each comparison ends at the next starting drawing, with no contamination between heads or steps',()=>{
  for(const route of routes){
    const s=materialStudy('fire',53,'trail2',route);
    const previous=fireTrailStudy(53,route);
    assert.equal(s.length,previous.length);
    for(const n of [s.length-1,0,3,11,17,24,29,35]){
      assert.deepEqual(s.point(n),previous.point(n));
      for(const head of heads){
        const read=step=>s.read(n,'trail2',head,step);
        const [first,second]=read('compare');
        const [shape,flow]=read('flow');
        assert.deepEqual(first,previous.read(n,'trail',head)[1]);
        assert.deepEqual(read('shape'),[first,shape]);
        assert.deepEqual(read('finish'),[flow,second]);
        if(route==='solo')assert.deepEqual(shape,flow);
        if(n===17&&route!=='solo')assert.notDeepEqual(shape.color,flow.color);
        assert.deepEqual(second,secondFireTrailStudy(53,route).read(n,'trail2',head)[1]);
      }
    }
    for(const n of [-1,.5,s.length])assert.throws(()=>s.read(n),RangeError);
    for(const step of Object.keys(fireSteps))assert.equal(s.read(1,'trail2',false,step).length,2);
    assert.throws(()=>s.read(1,'trail2',false,'bogus'),RangeError);
    assert.throws(()=>s.read(1,'trail2','bogus'),RangeError);
  }
  assert.throws(()=>secondFireTrailStudy(-1),RangeError);
  assert.throws(()=>secondFireTrailStudy(53,'miss'),RangeError);
});

function span(f,d){
  let lo=f.h,hi=-1;
  for(let y=0;y<f.h;y++)if(f.color[y*f.w+88-d]){lo=Math.min(lo,y);hi=Math.max(hi,y)}
  return Math.max(0,hi-lo+1);
}

test('the second study opens at the shoulder and tapers before the end of the strip',()=>{
  for(const seed of seeds){
    const s=secondFireTrailStudy(seed);
    for(const step of ['shape','flow','compare']){
      const widths=[16,40,64].map(d=>{
        let total=0;
        for(let n=11;n<s.length;n++)total+=span(s.read(n,'trail2',false,step)[1],d);
        return total/(s.length-11);
      });
      assert.ok(widths[0]>=25&&widths[0]<=34,seed+' '+step+' '+widths);
      assert.ok(widths[0]>widths[1]&&widths[1]>widths[2]);
      assert.ok(widths[2]<widths[0]/2);
    }
  }
});

test('approved orb colours stay intact at the core and throughout the original ribbon',()=>{
  for(const route of routes){
    const s=secondFireTrailStudy(53,route);
    const flight=route==='solo'?null:scene(selection,route,53);
    for(let n=0;n<s.length;n++){
      const parts=flight?.states[n].parts;
      const part=parts?.orb??standalone('orb','fire',53,n);
      const original=render(part),flow=drawFlowOrb(part,parts?(parts.trail?.path??[]):null).surface;
      const ring=s.read(n,'trail2','original')[1],joined=s.read(n,'trail2','flow')[1];
      if(!n&&flight){
        assert.deepEqual(ring,original);
        assert.deepEqual(joined,flow);
      }
      for(let i=0;i<original.color.length;i++){
        if(original.color[i])assert.equal(ring.color[i],original.color[i]);
        if(flow.color[i]&&Math.hypot(i%flow.w-88,Math.floor(i/flow.w)-72)<=10)
          assert.equal(joined.color[i],flow.color[i]);
      }
    }
  }
});

test('no advance sparks, no spill beyond either tangent, no clipping at native size or zoom',()=>{
  for(const seed of seeds)for(const route of routes){
    const s=secondFireTrailStudy(seed,route);
    const flight=route==='solo'?null:scene(selection,route,seed);
    for(let n=0;n<s.length;n++){
      const path=flight?.states[n].parts.trail?.path;
      const end=path?.at(-1),prior=path?.at(-2),point=s.point(n);
      for(const head of heads){
        const f=s.read(n,'trail2',head)[1];
        if(flight&&!n&&!head)assert.ok(!f.color.some(Boolean)&&!f.light.some(Boolean));
        for(let i=0;i<f.color.length;i++){
          if(!f.color[i]&&!f.light[i])continue;
          const x=i%f.w-88,y=Math.floor(i/f.w)-72,tx=x+(head?24:40);
          const half=route==='bend'?60:40;
          if(tx< -63||tx>=63||y< -half||y>=half)assert.fail([route,seed,n,x,y].join('/'));
          if(point)assert.ok(Math.abs(point.x+x-213)<174&&Math.abs(point.y+y-(route==='bend'?107:135))<84);
          if(head)continue;
          if(f.color[i])assert.ok(palette.has(f.color[i]));
          if(!path)continue;
          if(n<=2&&f.color[i])assert.ok(Math.hypot(x,y)<=16);
          assert.ok(x*path[1].x+y*path[1].y>=0);
          assert.ok((x-end.x)*(end.x-prior.x)+(y-end.y)*(end.y-prior.y)<=0);
        }
      }
    }
  }
});
