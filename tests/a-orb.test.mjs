import test from 'node:test';
import assert from 'node:assert/strict';
import {orbStudy,drawOrbPair} from '../tools/material-research/orb-study.js';
import {cycle,scene,standalone} from '../tools/material-research/combinations/forms.js';
import {render} from '../tools/material-research/combinations/render.js';
import {fireInk} from '../tools/material-research/study-paint.js';

const seeds=[53,5,3,17,73,79];
const controls=new Set(fireInk.map(c=>c>>>0));

test('orb study keeps the original 5-4 sample and only removes exterior tips for the control',()=>{
  for(const seed of seeds){
    const clip=orbStudy(seed);
    assert.equal(clip.length,36);
    for(let n=0;n<clip.length;n++){
      const {point,pivot,base,body,surface,trail}=clip.read(n);
      const part=standalone('orb','fire',seed,n);
      assert.deepEqual(base,render(part));
      assert.deepEqual(point,part.point);
      assert.deepEqual(pivot,part.pivot);
      assert.equal(trail,null);
      assert.deepEqual([surface.w,surface.h],[176,144]);
      let white=0,tips=0,size=0,sumX=0,sumY=0;
      for(let i=0;i<surface.color.length;i++){
        const x=i%surface.w-pivot.x,y=Math.floor(i/surface.w)-pivot.y;
        const c=surface.color[i];
        if(x*x+y*y<=13**2&&!body.color[i])assert.fail('hole in body');
        if(body.color[i]){
          size++;
          sumX+=x;
          sumY+=y;
          if(c!==body.color[i])assert.fail('interior recoloured');
        }else if(c){
          tips++;
          if(y>=0||Math.abs(x)>21)assert.fail('tip points into the tail');
        }
        if(c){
          if(!controls.has(c)||surface.light[i])assert.fail('palette or light on opaque pixel');
          if(c===0xffffffff)white++;
          if(Math.abs(x)>22||Math.abs(y)>31)assert.fail('outside test envelope');
        }else if(surface.light[i]!==body.light[i])assert.fail('light field changed');
      }
      assert.ok(tips>0&&white>0);
      assert.ok(Math.hypot(sumX,sumY)/size<1);
    }
  }
});

test('the loop closes at 36 with an ordinary step in shape and colour',()=>{
  for(const seed of seeds){
    const clip=orbStudy(seed);
    const deltas=[],shapes=[];
    for(let n=0;n<cycle;n++){
      const now=clip.read(n).surface.color,before=clip.read((n+cycle-1)%cycle).surface.color;
      let delta=0,shape=0;
      for(let i=0;i<now.length;i++){
        if(now[i]!==before[i])delta++;
        if(Boolean(now[i])!==Boolean(before[i]))shape++;
      }
      deltas.push(delta);
      shapes.push(shape);
    }
    for(const [seam,...steps] of [deltas,shapes]){
      assert.ok(seam>=Math.min(...steps)&&seam<=Math.max(...steps));
    }
    const part=standalone('orb','fire',seed,0);
    assert.deepEqual(drawOrbPair({...part,age:cycle}),drawOrbPair(part));
  }
});

for(const route of ['normal','bend'])test('same flight, history and contact cutoff · '+route,()=>{
  let overlap=0,exposed=0,peak=0;
  for(const seed of seeds){
    const clip=orbStudy(seed,route);
    const original=scene({orb:'fire',trail:'fire',burst:'fire'},route,seed);
    assert.equal(clip.length,original.stop);
    assert.equal(clip.read(0).trail,null);
    assert.throws(()=>clip.read(original.stop),RangeError);
    for(let n=clip.length-1;n>=0;n--){
      const {point,base,body,surface,trail}=clip.read(n);
      const parts=original.states[n].parts;
      assert.deepEqual(point,parts.orb.point);
      assert.deepEqual(base,render(parts.orb));
      assert.deepEqual(surface,drawOrbPair(standalone('orb','fire',seed,n)).surface);
      if(!n)continue;
      assert.deepEqual(parts.trail.point,point);
      assert.deepEqual(parts.trail.pivot,parts.orb.pivot);
      assert.deepEqual(trail,render(parts.trail));
      let blocked=0;
      for(let i=0;i<trail.color.length;i++)if(trail.color[i]&&!body.color[i]){
        exposed++;
        if(surface.color[i])blocked++;
      }
      overlap+=blocked;
      peak=Math.max(peak,blocked);
    }
  }
  // Pixel totals for this sample, not a general threshold of perceptibility.
  assert.deepEqual([overlap,exposed,peak],route==='normal'?[754,94807,13]:[2089,116627,41]);
});

test('seed and seek are reproducible and reject invalid requests',()=>{
  for(const seed of [0,0xffffffff]){
    const clip=orbStudy(seed,'bend');
    clip.read(39);
    assert.deepEqual(clip.read(3),orbStudy(seed,'bend').read(3));
    assert.notDeepEqual(clip.read(3).surface,orbStudy(53).read(3).surface);
    for(const n of [-1,.5,42])assert.throws(()=>clip.read(n),RangeError);
  }
  for(const seed of [-1,1.1,'53',2**32])assert.throws(()=>orbStudy(seed),RangeError);
  assert.throws(()=>orbStudy(53,'unknown'),RangeError);
});
