import test from 'node:test';
import assert from 'node:assert/strict';
import * as strike from '../upstream/src/fx/lightning/lightning-strike.js';
import * as smoke from '../upstream/src/fx/explosions/smoke-bomb.js';
import * as ice from '../upstream/src/fx/ice/ice-spikes.js';
import {clearFrame,composite,createFrame,createFx} from '../upstream/src/core/fx.js';
import {compareRGB} from '../tools/material-research/analysis-display.js';
import {comparePlanes} from '../docs/design-system/principles.js';
import {rules,materials,seed,fps,clipFrames} from '../docs/design-system/rules.js';
import {createRuleReader,placement,ground,size} from '../docs/design-system/rule-samples.js';
import {guides} from '../docs/design-system/rule-guide.js';
import {measureFlash,sampleTiming,whiteMask} from '../docs/design-system/rule-timing.js';

test('seven draft rules have two views per material, style hypotheses and trial settings',()=>{
  assert.deepEqual(rules.map(r=>r.id),['shape','shade','edge','white','hold','tail','timing']);
  assert.deepEqual(materials.map(m=>m.key),['strike','smoke','ice']);
  assert.deepEqual([seed,fps,clipFrames,size,ground],[5,30,45,264,228]);
  for(const rule of rules){
    const guide=guides[rule.id];
    assert.ok(guide.a&&guide.b&&guide.a!==guide.b);
    assert.equal(guide.focus.length,3);
    assert.equal(guide.rows.length,3);
    for(const row of guide.rows)assert.ok(row.length===4&&row.every(text=>text.trim()));
    for(const key of ['name','title','level','scope','exception','test'])assert.ok(rule[key].trim());
    assert.equal(new Set(rule.labels).size,2);
    assert.equal(rule.examples.length,3);
    for(const [i,{shots,start,note,link}] of rule.examples.entries()){
      assert.ok(note&&link);
      assert.equal(shots.length,2);
      assert.ok(start>=0&&start+clipFrames<=[90,150,90][i]);
      for(const {n,pass,label} of shots)assert.ok(n>=start&&n<start+clipFrames&&pass&&label);
    }
  }
  const read=createRuleReader();
  assert.throws(()=>read(rules[0],2),RangeError);
  for(const n of [-1,.5,clipFrames])assert.throws(()=>read(rules[0],1,n),RangeError);
});

// Packed colour includes alpha. Check alpha and additive light independently
// so a change to the wrong plane cannot pass on a similar-looking background.
const image=f=>composite(f,new Uint8ClampedArray(f.w*f.h*4),0x221710);
const differences={
  shape:[[41495,41446,59698,58693],[6417,80,0,6417],[3673,486,13336,13339]],
  shade:[[0,0,11522,11119],[5080,0,0,5080],[414,0,0,414]],
  edge:[[0,0,11522,11119],[1705,1056,0,1582],[872,0,0,872]],
  white:[[2613,1350,0,2613],[0,0,8090,8036],[2112,0,0,1588]],
  hold:[[0,0,11583,11161],[6311,4623,0,6262],[50,0,0,50]],
  tail:[[1442,1293,13794,13824],[9002,8938,0,9002],[3501,3233,18883,18798]],
  timing:[[44019,42572,59640,59419],[662,567,8090,8079],[3132,1612,18883,18384]]
};
test('diagnostic pairs reproduce the colour, alpha, light and visible changes after seeking',()=>{
  const read=createRuleReader();
  for(const rule of rules){
    const first=structuredClone(read(rule,0));
    read(rule,0,clipFrames-1);
    const second=read(rule,1);
    for(const [i,{frame:a}] of first.entries()){
      const b=second[i].frame;
      const {color,coverage,light}=comparePlanes(a,b);
      assert.deepEqual([color,coverage,light,compareRGB(image(a),image(b)).changed],
        differences[rule.id][i],rule.id+' '+materials[i].key);
    }
  }
});

test('all 945 clip frames show native originals on a shared ground line, including after diagnostic views',()=>{
  const read=createRuleReader();
  for(const rule of rules){
    read(rule,1);
    const sources=[strike,smoke,ice].map((mod,i)=>{
      const fx=createFx(mod,{seed});
      const frame=createFrame(...mod.meta.size,-mod.meta.origin[0],-mod.meta.origin[1]);
      for(let n=0;n<rule.examples[i].start;n++)fx.update(1/fps);
      return {fx,frame};
    });
    for(let offset=0;offset<clipFrames;offset++){
      for(const [i,{frame,n,pass}] of read(rule,1,offset).entries()){
        const expected=sources[i];
        expected.fx.draw(clearFrame(expected.frame));
        assert.equal(n,rule.examples[i].start+offset);
        assert.equal(pass,'full');
        assert.deepEqual(placement(frame),{left:[12,2,0][i],top:[0,72,132][i]});
        assert.deepEqual(frame,expected.frame,rule.id+' '+materials[i].key+' '+n);
        expected.fx.update(1/fps);
      }
    }
  }
});

test('white mask ignores glow, near-white and partial alpha and never changes the source',()=>{
  const f=createFrame(3,1);
  f.color.set([0xffffffff,0x7fffffff,0xfffffeff]);
  f.light.set([0xff000000,0x00010203,0x00ffffff]);
  const copy=structuredClone(f),mask=whiteMask(f);
  assert.deepEqual(measureFlash(f),{rgb:771,white:1});
  assert.deepEqual([...mask.color],[0xffffffff,0,0]);
  assert.deepEqual(measureFlash(mask),{rgb:0,white:1});
  assert.deepEqual(f,copy);
});

test('chart aligns on peak light while preserving the lead of white ice and the second strike',()=>{
  const tracks=sampleTiming(rules.find(r=>r.id==='timing'),createRuleReader());
  assert.deepEqual(tracks.map(t=>t.peak.n-t.points[0].n),[15,15,15]);
  assert.deepEqual(tracks.map(t=>t.points.slice(15,18).map(p=>p.rgb)),[
    [6975122,4146643,2410843],[746759,459258,277001],[3986954,1925056,974322]
  ]);
  assert.deepEqual(tracks.map(t=>t.peak.white),[1119,54,791]);
  assert.deepEqual(tracks[2].points.slice(12,16).map(p=>p.white),[312,2417,2414,791]);
  assert.equal(tracks[2].maxWhite,2417);
  assert.ok(tracks[0].points[18].rgb>tracks[0].points[17].rgb);
});

test('whole original sequences have one near-maximum light frame across four seeds',()=>{
  for(const s of [5,3,17,73]){
    for(const [mod,n,low,high] of [[strike,23,.58,.60],[smoke,29,.61,.62],[ice,43,.48,.50]]){
      const fx=createFx(mod,{seed:s}),f=createFrame(...mod.meta.size,-mod.meta.origin[0],-mod.meta.origin[1]);
      const values=[],whites=[];
      for(let i=0;i<Math.round(mod.meta.duration*fps);i++){
        fx.draw(clearFrame(f));
        const {rgb,white}=measureFlash(f);
        values.push(rgb);
        whites.push(white);
        fx.update(1/fps);
      }
      const max=Math.max(...values);
      assert.equal(values.indexOf(max),n);
      assert.equal(values.filter(v=>v>=max*.9).length,1);
      const whitePeak=whites.indexOf(Math.max(...whites));
      if(mod===ice)assert.ok([41,42].includes(whitePeak));
      else assert.equal(whitePeak,n);
      assert.ok(values[n+1]/max>=low&&values[n+1]/max<=high);
      for(const step of [2,3])assert.ok(Math.max(...values.filter((_,i)=>i%step===0))<.65*max);
    }
  }
});
