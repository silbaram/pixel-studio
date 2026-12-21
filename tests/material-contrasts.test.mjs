import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import test from 'node:test';
import {descriptor,standalone,scene,shapes,scenarios} from '../tools/material-research/combinations/forms.js';
import {render} from '../tools/material-research/combinations/render.js';
import {changedFrame,studyShape} from '../tools/material-research/combinations/contrasts.js';
import {singleFlash} from '../tools/material-research/combinations/electric.js';
import {brush} from '../tools/style-scenes/brush.js';
import {smoke} from '../tools/style-scenes/fire.js';

const seeds=[5,53,79];
// SHA-256 over every color and light buffer, recorded before the comparison hooks.
const originals={
  fire:'16a4fe96534d352416c61650d0dc6749ec99684d9c8eaf79caa1e12fc355322e',
  ice:'03729eb021685b8d0fa646cb5d602482b4fecd6f0c74ef442511d75acc2c82ff',
  electric:'309d9c05c43cdce8b5dbc744312d73e0d28c52f7d965bc7c2bcce17a59b0c892',
  smoke:'cd89730f2ed557b495ac1e8529e654133eb5537028a0e7a8d2da0c6c12ae5f33'
};
const luma=c=>Math.round(.2126*(c&255)+.7152*(c>>8&255)+.0722*(c>>16&255));

function measure({color,light,w,h}){
  let pixels=0,sum=0,top=h,bottom=-1,left=w,right=-1,ySum=0,glow=0;
  for(let i=0;i<color.length;i++){
    glow+=luma(light[i]);
    const alpha=color[i]>>>24;
    if(!alpha)continue;
    const x=i%w,y=Math.floor(i/w);
    top=Math.min(top,y);bottom=Math.max(bottom,y);
    left=Math.min(left,x);right=Math.max(right,x);
    ySum+=y;pixels++;
    sum+=alpha*luma(color[i]);
  }
  assert.ok(pixels>0&&top>0&&bottom<h-1&&left>0&&right<w-1);
  return {pixels,brightness:Math.round(sum/255),glow,top,bottom,mean:ySum/pixels,width:right-left+1};
}

test('all twelve research baselines retain their original pixels across three seeds',()=>{
  for(const [m,digest] of Object.entries(originals)){
    const hash=createHash('sha256');
    for(const seed of seeds)for(const s of Object.keys(shapes)){
      for(let f=0;f<descriptor(s,m).frames;f++){
        const frame=render(standalone(s,m,seed,f));
        hash.update(frame.color);hash.update(frame.light);
      }
    }
    assert.equal(hash.digest('hex'),digest,m);
  }
});

// Compare the same band with both possible 4 px displacements, including 35 -> 0.
function travel(frames){
  let left=0,right=0;
  for(const [f,{color:a,w}] of frames.entries()){
    const b=frames[(f+1)%frames.length].color;
    for(let y=67;y<=77;y++)for(let x=42;x<=80;x++){
      const i=y*w+x;
      if(!a[i]||!b[i-4]||!b[i+4])continue;
      left+=Math.abs(luma(a[i])-luma(b[i-4]));
      right+=Math.abs(luma(a[i])-luma(b[i+4]));
    }
  }
  return {left,right};
}

test('fire B reverses the full local cycle while A and C retain the original color and light',t=>{
  const {frames}=descriptor('trail','fire');
  const aHash=createHash('sha256'),cHash=createHash('sha256');
  for(const seed of seeds){
    const base=[],full=[];
    let changedPixels=0;
    for(let f=0;f<frames;f++){
      const p=standalone('trail','fire',seed,f);
      const a=render(p),b=changedFrame(p,'fire'),c=changedFrame(p,'fire','inner');
      base.push(a);full.push(b);
      aHash.update(a.color).update(a.light);
      cHash.update(c.color).update(c.light);
      const delta=b.color.reduce((n,v,i)=>n+Number(Boolean(v>>>24)!==Boolean(a.color[i]>>>24)),0);
      assert.equal(delta===0,f===0||f===frames/2);
      changedPixels+=delta;
    }
    for(let f=0;f<frames;f++)assert.deepEqual(full[f],base[(frames-f)%frames]);
    assert.deepEqual(changedFrame(standalone('trail','fire',seed,frames),'fire'),base[0]);
    const {left,right}=travel(full);
    assert.ok(right<left);
    t.diagnostic(JSON.stringify({seed,left,right,changedPixels}));
  }
  assert.equal(aHash.digest('hex'),'bdaf8414651ed2010860547ac1e2c0cac28adaf790af41ea1e6a1138156ede3c');
  assert.equal(cHash.digest('hex'),'ff663f804c8dde1ec38b971bb46ddc160450b38a01c0903a896d0b2f85069fbd');
  assert.throws(()=>changedFrame(standalone('burst','ice',53,6),'ice','inner'),RangeError);
});

for(const material of Object.keys(originals))test('one cue at a time · '+material,t=>{
  const variant=material==='fire'?'inner':'primary';
  const shape=studyShape(material),{frames}=descriptor(shape,material);
  const totals=[0,0,0,0,0,0];
  for(const seed of seeds){
    const samples=Array.from({length:frames},(_,f)=>{
      const p=standalone(shape,material,seed,f);
      const base=render(p),changed=changedFrame(p,material,variant);
      assert.equal(changed.w,base.w);assert.equal(changed.h,base.h);
      const a=measure(base),b=measure(changed);
      if(material==='fire'||material==='electric'){
        assert.deepEqual(base.color.map(c=>c>>>24),changed.color.map(c=>c>>>24));
      }
      [a.pixels,b.pixels,a.brightness,b.brightness,a.glow,b.glow].forEach((n,i)=>totals[i]+=n);
      return {base,changed,a,b};
    });
    const again=f=>changedFrame(standalone(shape,material,seed,f),material,variant);
    assert.deepEqual(again(6),samples[6].changed);
    if(material!=='smoke')assert.deepEqual(samples[0].base,samples[0].changed);
    if(material==='fire'){
      assert.deepEqual(samples[18].base,samples[18].changed);
      assert.deepEqual(again(36),samples[0].changed);
      const a=travel(samples.map(s=>s.base)),b=travel(samples.map(s=>s.changed));
      assert.ok(a.left<a.right&&b.right<b.left);
      t.diagnostic(JSON.stringify({seed,a,b}));
    }
    if(material==='ice'){
      for(const f of [6,9,20])assert.ok(samples[f].b.width<samples[f].a.width);
      // At 14 the identical ground ring can set both outermost pixels.
      assert.ok(samples[14].b.width<=samples[14].a.width);
      assert.ok(samples[14].b.mean>samples[14].a.mean);
      for(const {changed} of samples.slice(18))assert.ok(changed.color.some(c=>c>>>24));
    }
    if(material==='electric'){
      assert.equal(singleFlash(0),1);
      for(let f=1;f<19;f++){
        assert.ok(singleFlash(f)<singleFlash(f-1));
        assert.ok(samples[f].b.brightness<samples[f-1].b.brightness);
      }
      for(const f of [2,7,9,12,14]){
        assert.ok(samples[f].a.brightness>samples[f-1].a.brightness);
      }
      for(const {base,changed} of samples.slice(19))assert.deepEqual(base,changed);
    }
    if(material==='smoke'){
      for(const f of [14,20,28,36]){
        const {a,b}=samples[f];
        assert.ok(b.top>a.top&&b.bottom>a.bottom&&b.mean>a.mean);
      }
      if(seed===53)assert.deepEqual([samples[20].a,samples[20].b].map(m=>[m.top,m.bottom,+m.mean.toFixed(1)]),
        [[22,107,66.9],[48,130,91.2]]);
    }
  }
  t.diagnostic('pixels, brightness, light (base / changed) '+totals.join(' '));
});

test('removing ascent leaves all eight smoke lobes on the same horizontal, size, roll and opacity curves',()=>{
  for(const seed of seeds)for(let age=0;age<41;age++){
    function lobes(ascent){
      let list;
      smoke(brush('smoke','detail',seed,112),{body:true,age},{ascent,volume:(_,p)=>{list=p}});
      return list;
    }
    const a=lobes(1),b=lobes(0);
    assert.equal(a.length,8);
    a.forEach(({cy,...rest},i)=>{
      const {cy:y,...other}=b[i];
      assert.ok(y>cy);
      assert.deepEqual(rest,other);
    });
  }
});

test('the selected cue follows the original path and never alters a different form or material',()=>{
  assert.throws(()=>studyShape('unknown'),RangeError);
  for(const m of Object.keys(originals))for(const s of Object.keys(shapes)){
    const part=standalone(s,m,53,6);
    if(s!==studyShape(m))assert.deepEqual(changedFrame(part,m),render(part));
    assert.deepEqual(changedFrame(part,m==='fire'?'ice':'fire'),render(part));
  }
  for(const name of Object.keys(scenarios)){
    const {states,stop}=scene({orb:'fire',trail:'fire',burst:'ice'},name);
    const {parts}=states[stop-1];
    const before=structuredClone(parts);
    const result=changedFrame(parts.trail,'fire','inner');
    assert.deepEqual(result.color.map(c=>c>>>24),render(parts.trail).color.map(c=>c>>>24));
    const {trail}=parts;
    const age=(trail.frames-trail.age%trail.frames)%trail.frames;
    assert.deepEqual(changedFrame(trail,'fire'),render({...trail,age}));
    assert.deepEqual(changedFrame(parts.orb,'fire'),render(parts.orb));
    assert.deepEqual(parts,before);
  }
});
