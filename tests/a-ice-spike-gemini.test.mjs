import test from 'node:test';
import assert from 'node:assert/strict';
import {clearFrame,createFrame,createFx} from '../upstream/src/core/fx.js';
import * as spikes from '../upstream/src/fx/ice/ice-spikes.js';
import {frames,fps,width,height,x,y} from '../tools/material-research/ice-analysis.js';
import {spikeFourth} from '../tools/material-research/ice-spike-fourth.js';
import {spikeGemini} from '../tools/material-research/ice-spike-gemini.js';

const seeds=[5,3,17,73,53,79];
const white=pixels=>pixels.reduce((sum,v)=>sum+Number(v===0xffffffff),0);
const changes=(a,b)=>a.reduce((sum,v,i)=>sum+Number(v!==b[i]),0);

function patches(color){
  const seen=new Uint8Array(color.length);
  let count=0;
  for(let i=0;i<color.length;i++){
    if(!(color[i]>>>24)||seen[i])continue;
    count++;
    const stack=[i];
    seen[i]=1;
    while(stack.length){
      const j=stack.pop();
      for(const k of [j-1,j+1,j-width,j+width]){
        if(k<0||k>=color.length||seen[k]||color[k]!==color[i])continue;
        if(Math.abs(k%width-j%width)>1)continue;
        seen[k]=1;
        stack.push(k);
      }
    }
  }
  return count;
}

test('gemini spikes keep the native simulation, coverage, white cues and light for all 90 frames',()=>{
  for(const seed of seeds){
    const draw=spikeGemini(seed),fx=createFx(spikes,{seed});
    const expected=createFrame(width,height,-x,-y);
    for(let n=0;n<frames;n++){
      fx.draw(clearFrame(expected));
      const {original,variant}=draw(n);
      const label='seed '+seed+', frame '+n;
      assert.deepEqual(original,expected,label);
      assert.deepEqual(variant.light,expected.light,label);
      assert.ok(variant.color.every((v,i)=>v>>>24===expected.color[i]>>>24),label);
      if(n===41||n===42)assert.deepEqual(variant.color,expected.color,label);
      fx.update(1/fps);
    }
  }
});

test('gemini spikes keep cleaner standing planes than fourth while enhancing reflection and shatter glints',()=>{
  for(const seed of seeds){
    const fourth=spikeFourth(seed),gemini=spikeGemini(seed);
    const still=gemini(16,'body').variant.color.slice();
    for(let n=17;n<=22;n++)assert.deepEqual(gemini(n,'body').variant.color,still);
    // Standing two-plane cleanliness stays at or cleaner than fourth
    assert.ok(patches(still)<=patches(fourth(22,'body').variant.color),'seed '+seed);
    // White tips remain crisp at rest and reflection outshines them cleanly
    const rest=white(still),native=white(gemini(22,'body').original.color);
    assert.ok(rest>0&&rest<native/3,'rest white '+rest+' vs '+native);
    let peak=0;
    for(let n=24;n<=36;n++)peak=Math.max(peak,white(gemini(n,'body').variant.color));
    assert.ok(peak>=2.5*rest,'reflection '+peak+' vs rest '+rest+' on seed '+seed);
    const on=gemini(30).variant.color.slice();
    assert.ok(changes(on,gemini(30,'glint').variant.color)>150,'seed '+seed);
    // Shatter tumbling fragments catch more bright crystal glints across frames 43..58 than fourth
    let gShatter=0,fShatter=0;
    for(let n=43;n<=58;n++){
      gShatter+=white(gemini(n,'body').variant.color);
      fShatter+=white(fourth(n,'body').variant.color);
    }
    assert.ok(gShatter>fShatter,'shatter white '+gShatter+' <= fourth '+fShatter+' on seed '+seed);
  }
});

test('gemini spikes: shared palette, seeking and diagnostics leave no frame history',()=>{
  const draw=spikeGemini(5,true),other=spikeGemini(5);
  for(const n of [7,22,30,43,51]){
    const {original,variant}=draw(n,'body');
    const full=other(n,'body');
    assert.deepEqual(original,full.original);
    assert.ok(changes(original.color,variant.color)>0);
    assert.ok(changes(variant.color,full.variant.color)>0);
  }
  const read=spikeGemini(73);
  const snapshot=structuredClone(read(51));
  read(89,'glint');
  read(30,'body');
  assert.deepEqual(read(51),snapshot);
  assert.deepEqual(read(30,'glint'),spikeGemini(73)(30,'glint'));
  assert.throws(()=>read(90),RangeError);
  assert.throws(()=>read(3,'other'),RangeError);
});
