import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as smoke from '../upstream/src/fx/explosions/smoke-bomb.js';
import {createFx,clearFrame,composite} from '../upstream/src/core/fx.js';
import {createParts,materialFrame} from '../src/effects/material-parts/index.js';
import {frames,fps,width,height,inspectSmoke,inspectProbe,probes,compareRGB} from '../tools/material-research/smoke-analysis.js';
import {generateSmokeProbes} from '../tools/material-research/build-smoke-probes.mjs';

const id='explosions/smoke-bomb';
for(const [seed,lastLit,peak,thickest] of [[5,40,105,84],[3,40,103,90],[17,40,107,90],[73,39,109,91]]){
  test('native smoke colour, alpha and light, entire lifetime · seed '+seed,()=>{
    const fx=createFx(smoke,{seed}),expected=materialFrame(id);
    const read=inspectSmoke(seed),probe=inspectProbe(seed);
    let maxInk=0,maxArea=0,largest,thick;
    for(let n=0;n<frames;n++){
      const {all,stats:s,cloud,flat}=read(n);
      fx.draw(clearFrame(expected));
      assert.deepEqual(all,expected,'original at '+n);
      assert.deepEqual(probe(n,'control'),expected,'all probe switches off at '+n);
      assert.equal(s.lit>0,n<=lastLit);
      assert.equal(s.ink>0,n>=29&&n<120);
      assert.equal(s.ink,s.near+s.far-s.overlap);
      assert.equal(all.color.some(v=>v>>>24),n<145);
      assert.ok(cloud.color.every((v,i)=>!((v^flat.color[i])&0xff000000)));
      if(s.ink>maxInk){maxInk=s.ink;largest=n}
      if(s.area>maxArea){maxArea=s.area;thick=n}
      fx.update(1/fps);
    }
    assert.deepEqual([largest,thick],[peak,thickest]);
  });
}

test('isolated cloud passes match catalog pixels without the spent canister dot',()=>{
  // After ignition the catalog pixels pass also includes K[0] at the cap.
  // A numeric zero is a skipped paint operation, unlike opaque black.
  const pixels=createParts(id,{seed:5,canister:[0,0,0,0,0]},['pixels']);
  const mist=createParts(id,{seed:5},['sim-vapour','sim-dust']);
  const expected=materialFrame(id),read=inspectSmoke();
  for(let n=0;n<frames;n++){
    const sample=read(n);
    mist.draw(clearFrame(expected));
    assert.deepEqual(sample.mist,expected,'mist at '+n);
    for(const [key,layer] of [['cloud',undefined],['front','front'],['back','back']]){
      clearFrame(expected);
      if(n>=29)pixels.draw(expected,layer);
      assert.deepEqual(sample[key],expected,key+' at '+n);
    }
    pixels.update(1/fps);
    mist.update(1/fps);
  }
});

test('the no-light study interval retains depth and top-to-bottom shading',()=>{
  assert.deepEqual([width,height,frames,fps],[260,176,150,30]);
  const read=inspectSmoke();
  for(let n=41;n<=67;n++){
    const {stats:s}=read(n);
    const [top,mid,bottom]=s.tones;
    assert.ok(top>mid&&mid>bottom);
    assert.ok(s.overlap>0);
    assert.equal(s.lit,0);
    if(n===41)assert.deepEqual([s.ink,s.bounds.w,s.bounds.h],[2579,79,53]);
  }
  const {cloud,flat,stats:s}=read(67);
  assert.deepEqual([s.ink,s.far,s.near,s.overlap,s.bounds.w,s.bounds.h],[6412,5034,5564,4186,136,83]);
  assert.deepEqual(s.tones.map(v=>v.toFixed(1)),['100.4','75.0','47.0']);
  const rgb=new Set(flat.color.filter(c=>c>>>24).map(c=>c&0xffffff));
  assert.equal(rgb.size,1);
  const [mean]=rgb;
  for(const shift of [0,8,16]){
    const total=cloud.color.reduce((sum,c)=>sum+(c>>>24)*((c>>>shift)&255),0);
    assert.equal((mean>>>shift)&255,Math.round(total/(s.area*255)));
  }
});

test('the cloud spreads while its effective area falls, leaving separate wisps',()=>{
  const read=inspectSmoke();
  let last=read(84).stats;
  assert.deepEqual([last.ink,Math.round(last.area)],[7955,7024]);
  for(let n=85;n<=105;n++){
    const s=read(n).stats;
    assert.ok(s.ink>last.ink&&s.area<last.area);
    last=s;
  }
  assert.deepEqual([last.ink,Math.round(last.area)],[9783,3916]);
  const {stats,flat}=read(120);
  assert.equal(stats.ink,0);
  assert.equal(stats.vapour,4795);
  assert.ok(flat.color.every(c=>!c));
  assert.deepEqual(stats.tones,[null,null,null]);
});

test('backward seeking and redrawing an instant reproduce every pass',()=>{
  const read=inspectSmoke(),original=structuredClone(read(67));
  read(149);
  read(29);
  assert.deepEqual(read(67),original);
  assert.deepEqual(read(67),original);
  for(const n of [-1,0.1,NaN,150])assert.throws(()=>read(n),RangeError);
});

const render=frame=>composite(frame,new Uint8ClampedArray(width*height*4),0x221710);
test('research switches are generated from the current vendored sources',()=>{
  const file=new URL('../tools/material-research/smoke-probe-source.js',import.meta.url);
  assert.equal(readFileSync(file,'utf8').replaceAll('\r\n','\n'),generateSmokeProbes());
});

test('exposed back pixels and changes under translucent front pixels are distinct',()=>{
  const {stats,cloud,front,back}=inspectSmoke()(67);
  assert.equal(stats.exposed,848);
  const a=render(cloud),b=render(front);
  let changed=0,small=0;
  for(let i=0;i<width*height;i++){
    if(!(back.color[i]>>>24)||!(front.color[i]>>>24))continue;
    const j=i*4;
    const d=Math.max(...[0,1,2].map(c=>Math.abs(a[j+c]-b[j+c])));
    if(d)changed++;
    if(d&&d<=2)small++;
  }
  assert.deepEqual([changed,small],[1420,1077]);
});

test('one draw switch at a time, fixed seed, same light and unaffected alpha',()=>{
  const read=inspectSmoke(),probe=inspectProbe();
  const counts={
    surface:[5655,7755,7056],shade:[5507,7834,9622],order:[3084,5857,5040],
    radius:[278,602,717],rim:[1582,3797,2553],
    far:[1855,4188,5408],lower:[5080,7071,6611],late:[0,3966,8649]
  };
  assert.deepEqual(Object.keys(probes).sort(),Object.keys(counts).sort());
  for(const n of [0,23,28,29,41,67,90,105,119,120,149,105,67]){
    const {all}=read(n),baseline=render(all);
    const pos=[67,90,105].indexOf(n);
    for(const key of Object.keys(probes)){
      const frame=probe(n,key);
      assert.deepEqual(frame.light,all.light);
      if(n<29||n>=120)assert.deepEqual(frame,all);
      if(key!=='order'&&key!=='rim')assert.ok(all.color.every((v,i)=>(v>>>24)===(frame.color[i]>>>24)));
      if(pos<0)continue;
      const mask=new Uint8ClampedArray(baseline.length);
      const {changed,large}=compareRGB(baseline,render(frame),mask);
      assert.equal(changed,counts[key][pos],key+' at '+n);
      assert.equal(large,mask.filter((v,i)=>i%4===0&&v===189).length);
      if(n===105&&key==='rim')assert.equal(large,4);
    }
    assert.deepEqual(probe(n,'control'),all);
  }
  assert.throws(()=>probe(1,'constructor'),RangeError);
  assert.throws(()=>probe(150,'rim'),RangeError);
});

test('mean per-pair RGB change ratios depend on magnitude during thinning',()=>{
  for(const [first,last,raw,strong] of [[41,67,'32.5','20.1'],[84,105,'87.5','10.0']]){
    const read=inspectSmoke(),prev=read(first).cloud;
    const mask=prev.color.slice();
    let image=render(prev),changed=0,large=0;
    for(let n=first+1;n<=last;n++){
      const {cloud}=read(n),now=render(cloud);
      const union=mask.reduce((sum,v,i)=>sum+Number(!!((v|cloud.color[i])>>>24)),0);
      const d=compareRGB(image,now);
      changed+=d.changed/union;
      large+=d.large/union;
      image=now;
      mask.set(cloud.color);
    }
    assert.deepEqual([changed,large].map(x=>(100*x/(last-first)).toFixed(1)),[raw,strong]);
  }
});
