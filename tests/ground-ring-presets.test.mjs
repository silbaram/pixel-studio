import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewRing,pixels} from '../tools/ground-rings/compare.js';
import {conversionFor,floorRings,ringPreset,ringPresets,applyRingPreset} from '../src/effects/ground-ring-presets.js';
import {band,drawRingBand,swept} from '../src/effects/ground-ring-band.js';
import {setOption} from '../src/effects/material-options.js';
import {createFrame,painterFor} from '../upstream/src/core/fx.js';
import {catalog,createGuidedCue,createCatalogCueProject,parseGuidedDocument,serializeGuidedDocument,compileGuidedDocument} from '../src/core/guided-authoring.js';
import {renderProject} from '../src/core/runtime.js';
import {addEffect,createStarterSkill} from '../studio/easy/easy-model.js';

const build=cue=>createCatalogCueProject(cue,42);
const ring=id=>applyRingPreset(createGuidedCue('part-ring'),id);
const draw=(cue,q=.34)=>renderProject(build(cue),q*cue.duration);

test('all 71 enhanced frames match on colour; only the shadow star masks a few glow pixels',()=>{
  assert.deepEqual(ringPresets.map(d=>d.frames),[17,23,19,12]);
  for(const d of ringPresets){
    const {frames}=reviewRing(d);
    for(const [i,f] of frames.entries()){
      const expected=d.id==='shadow-v1'?([13,2][i]??0):0;
      for(const [side,m] of Object.entries(f.metrics)){
        assert.equal(m.color,0,d.id+' '+side+' '+i);
        assert.equal(m.light,side==='back'?0:expected);
        assert.ok(m.delta<=4);
      }
      for(const pair of [f.single,f.stack])for(const bright of [false,true]){
        const [a,b]=pair.map(v=>pixels(v,bright));
        if(!expected)assert.deepEqual(a,b);
        else {
          let different=0;
          for(let j=0;j<a.length;j+=4){
            const delta=Math.max(...[0,1,2].map(k=>Math.abs(a[j+k]-b[j+k])));
            if(delta)different++;
            assert.ok(delta<=4);
          }
          assert.equal(different,expected);
        }
      }
    }
  }
});

test('all presets use a shared editable ring with no source simulation or user code',()=>{
  const base=build(createGuidedCue('part-ring')).source;
  for(const d of ringPresets){
    const cue=ring(d.id),sample=draw(cue);
    assert.equal(cue.duration,d.frames/30);
    assert.equal(build(cue).source,base);
    assert.ok(!base.includes('drawMaterial'));
    assert.equal(draw(cue,1).stats.bounds,null);
    for(const [key,value] of Object.entries({color:'#3bfd43',accentColor:'#bc55fe',expansion:'안쪽으로',
      width:12,radius:65,glow:1,opacity:.42,ease:4,aspect:40,count:2})){
      const changed=structuredClone(cue);
      changed.options[key]=value;
      assert.notDeepEqual(draw(changed).rgba,sample.rgba,d.name+key);
    }
    const longer=structuredClone(cue);
    longer.duration*=2;
    assert.deepEqual(draw(longer).rgba,sample.rgba);
    assert.notDeepEqual(draw(longer,.17).rgba,sample.rgba);
    const slow=structuredClone(cue);
    slow.options.ease=1;
    assert.ok(draw(slow,0).stats.colorPixels>0);
    assert.ok(draw(slow,.32).stats.colorPixels>0);
    const wide=structuredClone(cue);
    Object.assign(wide.options,{radius:138,width:14,glow:1.5,aspect:48,count:3,ease:5});
    for(let i=0;i<30;i++)assert.ok(!draw(wide,i/30).stats.clipped,d.id+' '+i);
  }
});

test('changing the swatch preserves the ground slam colour change and frost can taper to one pixel',()=>{
  const slam=ring('slam-v1');
  slam.options.color='#34adfc';
  const hues=t=>new Set(draw(slam,t).frame.color.filter(c=>c>>>24===255));
  assert.notDeepEqual(hues(.2),hues(.6));
  const frost=ring('frost-v1');
  frost.options.width=1;
  const thin=draw(frost).stats.colorPixels;
  frost.options.width=2;
  assert.ok(draw(frost).stats.colorPixels>thin);
});

test('preset swaps preserve routes, halves, delay and transforms across file and recipe round trips',()=>{
  const {document:doc}=addEffect(createStarterSkill(),'part-ring','impact');
  const cue=doc.cues.at(-1);
  Object.assign(cue,{delay:.2,offsetX:16,offsetY:-4,placement:{scale:1.4,rotation:23,pivotX:0,pivotY:0}});
  cue.options.style='뒤쪽 절반';
  const before=structuredClone(cue);
  for(const d of ringPresets){
    applyRingPreset(cue,d.id);
    assert.deepEqual(cue,{...before,duration:d.frames/30,options:cue.options});
    assert.equal(cue.options.style,'뒤쪽 절반');
    cue.options.radius=124;
    const restored=parseGuidedDocument(serializeGuidedDocument(doc));
    assert.deepEqual(restored,doc);
    const project=compileGuidedDocument(restored).recipe.assets.at(-1).project;
    assert.deepEqual(project.params.material,cue.options);
    assert.deepEqual(renderProject(project,cue.duration*.34).rgba,draw(cue).rgba);
  }
  assert.throws(()=>applyRingPreset(doc.cues[0],'blast-v1'));
  assert.throws(()=>applyRingPreset(cue,'missing'));
  for(const bad of ['__proto__','blast-v2',{},null,0]){
    cue.options.profile=bad;
    assert.throws(()=>serializeGuidedDocument(doc));
  }
  const wave=createGuidedCue('part-wave');
  wave.options.profile='blast-v1';
  assert.throws(()=>build(wave));
});

test('the ring of a blow is the band of the confirmed drawings, laid by the sum they have in common',()=>{
  const [floor]=floorRings,ramp=['#4a3f69','#6f6296','#ff8a2a','#fff3a6'].map(c=>{const v=parseInt(c.slice(1),16);return (255<<24|(v&255)<<16|(v>>8&255)<<8|v>>16)>>>0;});
  assert.deepEqual([floorRings.length,floor.id,floor.name,floor.from.length,new Set(floor.from).size],[1,'floor-v1','바닥 충격',21,21]);
  const options=ring('floor-v1').options;
  for(let n=0;n<floor.frames;n++)for(const side of [0,1,2]){
    // as 지면 폭발 writes it out: 80 px, .16 flat, 4 px that grow thin and a strength that falls from 1.15
    const k=n/floor.frames,ours=createFrame(200,60,-100,-30),theirs=createFrame(200,60,-100,-30);
    drawRingBand(painterFor(ours),options,k,side,0);
    if(k)for(const back of [true,false])if(side===0||(side===2)===back)band(painterFor(theirs),0,.5,80*(1-(1-k)**3),.16,Math.max(1,4*(1-k)),1.15-k,ramp,a=>(Math.sin(a)<0)===back,false);
    if(k)assert.deepEqual(ours.color,theirs.color,n+' '+side);
  }
  // the sum: at its begin, half way and at its reach
  assert.deepEqual([swept(6,56,1),swept(6,56,.5),swept(6,56,0)],[6,49.75,56]);
});

test('the ring of a blow goes evenly with its layer, keeps the stone of the floor and leaves the other four as they are',()=>{
  const cue=ring('floor-v1');
  assert.deepEqual([cue.duration,cue.options.aspect,cue.options.ease,cue.options.glow,cue.options.count],[.5,16,3,0,1]);
  // twice as long, twice as many steps: no picture is held
  const longer=structuredClone(cue);longer.duration=1;
  const seen=new Set(Array.from({length:30},(_,n)=>Buffer.from(renderProject(build(longer),n/30+1e-6).rgba.buffer).toString('base64')));
  assert.ok(seen.size>=29,String(seen.size));
  const converted=ring('blast-v1');converted.duration*=2;
  assert.equal(new Set(Array.from({length:34},(_,n)=>Buffer.from(renderProject(build(converted),n/30+1e-6).rgba.buffer).toString('base64'))).size,17);
  // another colour lights the edge, and the two tones of the stone stay
  const colours=c=>new Set([...draw(c).frame.color].filter(v=>v>>>24===255)),before=colours(cue);
  const blue=structuredClone(cue);blue.options.color='#3a8bd8';
  const after=colours(blue),kept=[...before].filter(c=>after.has(c)).map(c=>'#'+[c,c>>>8,c>>>16].map(v=>(v&255).toString(16).padStart(2,'0')).join(''));
  assert.deepEqual(kept.sort(),['#4a3f69','#6f6296']);
  assert.ok(after.size===before.size&&[...after].some(c=>!before.has(c)));
  // It was taken from a drawing: there is no separate part to turn into it or to go back to.
  assert.ok(ringPresets.every(d=>d.reference)&&!floorRings.some(d=>d.reference));
  assert.equal(conversionFor('explosions/small-explosion#wave'),undefined);
  assert.equal(ringPreset('floor-v1'),floorRings[0]);
  assert.equal(ringPresets.length,4);
});

test('a ring with a set of values is picked with its time, and keeps its half and its place',()=>{
  const spec=catalog.materials.find(m=>m.id==='part-ring'),cue=createGuidedCue('part-ring');
  Object.assign(cue,{delay:.2,offsetX:16,placement:{scale:1.4,rotation:23,pivotX:0,pivotY:0}});
  cue.options.style='앞쪽 절반';
  const placed=structuredClone(cue);
  setOption(spec,cue,'profile','floor-v1');
  assert.deepEqual(cue,{...placed,duration:.5,options:cue.options});
  assert.deepEqual([cue.options.style,cue.options.profile,cue.options.radius,cue.options.width],['앞쪽 절반','floor-v1',80,4]);
  // wide, thick, steep and three at once: all of it stays in the picture
  Object.assign(cue.options,{style:'전체 고리',radius:138,width:14,glow:1.5,aspect:48,count:3,ease:5});cue.placement={scale:1,rotation:0,pivotX:0,pivotY:0};cue.offsetX=0;
  for(let i=0;i<30;i++)assert.ok(!draw(cue,i/30).stats.clipped,String(i));
});
