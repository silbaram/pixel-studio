import test from 'node:test';
import assert from 'node:assert/strict';
import {clearFrame,createFrame,createFx} from '../upstream/src/core/fx.js';
import * as spikes from '../upstream/src/fx/ice/ice-spikes.js';
import {frames,fps,width,height,x,y} from '../tools/material-research/ice-analysis.js';
import {spikeSculpt} from '../tools/material-research/ice-spike-sculpt.js';

const seeds=[5,3,17,73,53,79];
const white=pixels=>pixels.reduce((sum,v)=>sum+Number(v===0xffffffff),0);
const cov=pixels=>pixels.reduce((sum,v)=>sum+Number((v>>>24)>0),0);
const changes=(a,b)=>a.reduce((sum,v,i)=>sum+Number(v!==b[i]),0);
const maskDiff=(a,b)=>a.reduce((sum,v,i)=>sum+Number(((v>>>24)>0)!==((b[i]>>>24)>0)),0);

test('sculpted gemini spikes keep native left pane, stay unclipped across 90 frames and end cleanly at 89',()=>{
  for(const seed of seeds){
    const draw=spikeSculpt(seed),fx=createFx(spikes,{seed});
    const expected=createFrame(width,height,-x,-y);
    for(let n=0;n<frames;n++){
      fx.draw(clearFrame(expected));
      const {original,variant}=draw(n);
      const label='seed '+seed+', frame '+n;
      assert.deepEqual(original,expected,label);
      if(n===89){
        assert.ok(variant.color.every(v=>v===0),label+' end color');
        assert.ok(variant.light.every(v=>v===0),label+' end light');
      }
      const {variant:body}=draw(n,'body');
      assert.ok(body.light.every(v=>v===0),label+' body light');
      // No spire or shard clips the 264x112 canvas boundary
      for(let px=0;px<width;px++){
        assert.equal(body.color[px]>>>24,0,label+' top clip');
        assert.equal(body.color[(height-1)*width+px]>>>24,0,label+' bottom clip');
      }
      for(let py=0;py<height;py++){
        assert.equal(body.color[py*width]>>>24,0,label+' left clip');
        assert.equal(body.color[py*width+width-1]>>>24,0,label+' right clip');
      }
      fx.update(1/fps);
    }
  }
});

test('sculpted gemini spikes hold static facets on 16..22, reshape silhouette, sweep white glint and shatter cleanly',()=>{
  for(const seed of seeds){
    const draw=spikeSculpt(seed);
    const still=draw(16,'body').variant.color.slice();
    for(let n=17;n<=22;n++)assert.deepEqual(draw(n,'body').variant.color,still,'hold seed '+seed+' f'+n);
    // Pure white is reserved for the reflection wave & flash cue, not cluttering static facets
    assert.equal(white(still),0,'seed '+seed);

    // Genuine silhouette redesign (not just recoloring original needle triangles)
    const {original:orig22,variant:var22}=draw(22,'body');
    assert.ok(maskDiff(orig22.color,var22.color)>1000,'silhouette diff seed '+seed);

    // Reflection sweep passes across fixed facets on frames 24..36
    let peakWhite=0;
    for(let n=24;n<=36;n++)peakWhite=Math.max(peakWhite,white(draw(n,'body').variant.color));
    assert.ok(peakWhite>100,'glint peak '+peakWhite+' on seed '+seed);
    const on30=draw(30).variant.color.slice();
    const off30=draw(30,'glint').variant.color;
    assert.ok(changes(on30,off30)>250,'glint delta on seed '+seed);

    // Frame 41-42 white cue flashes brightly while keeping a contrasting non-white rim for bright backgrounds
    const {original:orig41,variant:var41}=draw(41,'body');
    const w41=white(var41.color),c41=cov(var41.color);
    assert.ok(w41>2000&&w41<c41,'white flash + rim on seed '+seed);
    assert.ok(maskDiff(orig41.color,var41.color)>1000,'flash silhouette diff seed '+seed);

    // Shatter breaks into tumbling crystal shards on 43..51 with distinct silhouette
    const {original:orig51,variant:var51}=draw(51,'body');
    assert.ok(cov(var51.color)>400,'shatter shards seed '+seed);
    assert.ok(maskDiff(orig51.color,var51.color)>400,'shatter diff seed '+seed);
  }
});

test('sculpted gemini spikes: shared palette, seeking and diagnostics leave no frame history',()=>{
  const shared=spikeSculpt(5,true),full=spikeSculpt(5,false);
  for(const n of [7,22,30,43,51]){
    const a=shared(n,'body');
    const aOrig=a.original.color.slice(),aVar=a.variant.color.slice();
    const b=full(n,'body');
    assert.deepEqual(aOrig,b.original.color);
    assert.ok(maskDiff(aOrig,aVar)>250,'shared palette keeps sculpted silhouette f'+n);
    assert.equal(maskDiff(aVar,b.variant.color),0,'shared palette keeps exact sculpted mask f'+n);
    assert.ok(changes(aVar,b.variant.color)>0,'palette swap changes colors f'+n);
  }
  const read=spikeSculpt(73);
  const snapshot=structuredClone(read(51));
  read(89,'glint');
  read(30,'body');
  assert.deepEqual(read(51),snapshot);
  assert.deepEqual(read(30,'glint'),spikeSculpt(73)(30,'glint'));
  assert.throws(()=>read(90),RangeError);
  assert.throws(()=>read(3,'other'),RangeError);
});
