import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewRing,pixels} from '../tools/ground-rings/compare.js';
import {ringPresets,applyRingPreset} from '../src/effects/ground-ring-presets.js';
import {createGuidedCue,createCatalogCueProject,parseGuidedDocument,serializeGuidedDocument,compileGuidedDocument} from '../src/core/guided-authoring.js';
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
