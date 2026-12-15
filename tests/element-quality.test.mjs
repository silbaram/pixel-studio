import {withoutAdjustments} from '../tools/material-quality/baseline.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {materialCatalog,getMaterial} from '../src/effects/material-parts/catalog.js';
import {elementProfiles} from '../src/effects/material-parts/element-quality.js';
import {createBundlePlayer,newBundle} from '../src/effects/material-parts/bundle.js';
import {qualityVersion,legacyQuality,validateQuality} from '../src/effects/material-parts/quality.js';
import {parseGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {elementExample,elementExamples} from '../studio/combat/element-example.js';
import {capture,tile} from '../tools/material-quality/element-scenes.mjs';
import {backgrounds,createMeter} from '../tools/material-quality/measure.mjs';
import {stageOf} from '../tools/material-quality/report.mjs';

const quality={version:qualityVersion,strength:100};
const same=(a,b)=>['color','light'].every(k=>Buffer.from(a[k].buffer).equals(Buffer.from(b[k].buffer)));
const painted=f=>f.color.some(Boolean)||f.light.some(v=>v&0xffffff);
const idsOf=source=>materialCatalog.filter(p=>p.source===source).map(p=>p.id);
function player(ids,selected,seed,palette,solo){
  return createBundlePlayer({...newBundle(),timing:'original',options:{seed,palette},
    layers:ids.map(id=>({id,hidden:!!solo&&id!==solo,delay:0,...(selected.includes(id)?{quality}:{})}))});
}
function bounds(frame){
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  frame.color.forEach((c,i)=>{
    if(!(c>>>24))return;
    const x=i%frame.w+frame.ox,y=Math.floor(i/frame.w)+frame.oy;
    left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom);
  });
  return {left,right,top,bottom};
}
function solo(type,key,seed){
  const id=elementExamples[type].source+'#'+key;
  const p=player([id],[id],seed);
  return at=>bounds(p.render(at));
}

test('the original 22 graded parts and eight reviewed line repairs are the only enhanced element IDs',()=>{
  const rows=materialCatalog.filter(p=>stageOf(p)===4);
  assert.equal(rows.length,315);
  const ids=Object.values(elementExamples).flatMap(e=>idsOf(e.source));
  assert.equal(ids.length,44);
  assert.equal(elementProfiles.size,22);
  const repaired=new Set(['ice/blizzard-vortex#streaks','ice/frost-nova#ring','ice/snowflake-burst#ring',
    'lightning/chain-lightning#trace','lightning/charge-up#ring','lightning/thunderclap#ring',
    'lightning/thunderclap#pixels','water/wave-crash#pixels']);
  assert.equal(rows.filter(p=>repaired.has(p.id)).length,8);
  for(const p of rows){
    assert.throws(()=>validateQuality(p.id,{...quality,version:legacyQuality}));
    if(elementProfiles.has(p.id)){
      assert.ok(ids.includes(p.id));
      assert.deepEqual(validateQuality(p.id,quality),quality);
    }else if(repaired.has(p.id)){
      assert.ok(!ids.includes(p.id));
      assert.deepEqual(validateQuality(p.id,quality),quality);
    }else assert.throws(()=>validateQuality(p.id,quality));
  }
});

for(const [type,{source,loop}] of Object.entries(elementExamples)){
  const ids=idsOf(source),chosen=ids.filter(id=>elementProfiles.has(id));
  test(type+' · shared simulation preserves the other passes, including interleaved back and front draws',()=>{
    const palette=['#252850','#875dae','#d9ffff'];
    const seed=73;
    const original=player(ids,[],seed,palette);
    for(const id of chosen){
      const t=getMaterial(id).poster;
      const a=original.render(t),b=player(ids,[id],seed,palette).render(t);
      // Keep the group's canvas when comparing a single pass by pixel index.
      const part=player(ids,[],seed,palette,id).render(t);
      for(const plane of ['color','light']){
        assert.ok(a[plane].every((v,i)=>v===b[plane][i]||part[plane][i]),id+' changed another '+plane+' pass');
      }
      assert.ok(same(b,player(ids.toReversed(),[id],seed,palette).render(t)),id+' changed native order');
      const enhanced=player([id],[id],seed,palette);
      enhanced.render(enhanced.frames-1);
      assert.ok(same(enhanced.render(t),player([id],[id],seed,palette).render(t)),id+' could not seek back');
    }
  });
  test(type+' · editable native clock, anchored shape at two sizes on both backgrounds and complete cleanup',()=>{
    const n=getMaterial(ids[0]).frames;
    for(const seed of [0,73]){
      const doc=elementExample(type,seed),base=withoutAdjustments(doc);
      assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(doc)),doc);
      const cues=structuredClone(doc.cues);
      assert.equal(cues.filter(c=>c.options.quality).length,chosen.length);
      for(const cue of cues){
        assert.equal(cue.options.timing,'original');
        assert.equal(cue.options.seed,seed);
        assert.equal(cue.options.repeat,!!loop);
        delete cue.options.quality;
      }
      assert.deepEqual(cues,base.cues);
      const run=capture(doc),first=structuredClone(run(0));
      const at={lightning:23,ice:24,water:40,wind:37}[type];
      const a=capture(base)(at),b=run(at);
      const {left,right,top,bottom}=bounds(b);
      assert.ok(left<=338&&right>=338&&bottom>=138&&top>0&&right<479,type+' misses the target or clips');
      if(type==='ice')assert.ok(right>420&&left>310&&top<121);
      if(type==='lightning')assert.ok(top<20&&right-left<100);
      if(type==='water')assert.ok(top<24&&right-left>45);
      if(type==='wind')assert.ok(top<45&&right-left>40);
      for(const bg of Object.values(backgrounds))for(const step of [1,2]){
        const x=tile(a,type,bg,step),y=tile(b,type,bg,step);
        assert.ok(x.rgba.some((v,i)=>Math.abs(v-y.rgba[i])>12),type+' indistinguishable from original');
        const visible=y.rgba.reduce((count,v,i)=>count+Number((i%4)!==3&&Math.abs(v-(bg>>>(i%4*8)&255))>30),0);
        assert.ok(visible>100,type+' vanished at '+step);
      }
      if(loop){
        assert.ok(painted(run(n-1)));
        assert.ok(same(first,run(n)),type+' did not return to frame zero');
        assert.ok(painted(run(2*n-1)));
      }else assert.ok(!painted(run(n-1)));
      assert.ok(!painted(run(n*(loop?2:1)+1)));
    }
  });
}

test('lightning descends, ice grows right before breaking, drops land before ripples and wind stays grounded',()=>{
  for(const seed of [0,73,5313]){
    const leader=solo('lightning','leader',seed),bolt=solo('lightning','bolt',seed);
    assert.ok(leader(16).bottom<leader(22).bottom);
    assert.ok(bolt(23).bottom>=-3&&bolt(23).top<-195);
    const blade=solo('ice','blade',seed),broken=solo('ice','shape',seed);
    assert.ok(blade(6).right<blade(19).right);
    assert.ok(blade(42).top<-25&&blade(43).top===Infinity);
    assert.ok(broken(42).top===Infinity&&broken(43).top<-25);
    const drop=solo('water','solid',seed),ring=solo('water','ring',seed);
    assert.ok(drop(26).bottom<drop(31).bottom&&drop(31).bottom<drop(35).bottom);
    assert.ok(ring(35).top===Infinity&&ring(36).left<=0&&ring(36).right>=0);
    assert.ok(ring(37).right<ring(42).right);
    const funnel=solo('wind','body',seed);
    for(const at of [0,15,30,45,59]){
      const b=funnel(at);
      assert.ok(b.bottom===0&&b.top<-95&&b.left<0&&b.right>0);
    }
  }
});

for(const type of ['water','wind']){
  test(type+' · wrap is below the 95th percentile of adjacent changes in the full effect',()=>{
    const ids=idsOf(elementExamples[type].source);
    function measure(p){
      const meter=createMeter(true);
      const dark=new Uint8ClampedArray(p.frame.color.length*4),bright=dark.slice();
      for(let i=0;i<p.frames;i++)meter.push(p.render(i),dark,bright);
      return meter.finish();
    }
    for(const seed of [undefined,0,73]){
      const original=measure(player(ids,[],seed));
      const enhanced=measure(player(ids,ids.filter(id=>elementProfiles.has(id)),seed));
      assert.ok(enhanced.loopDelta<enhanced.p95);
      assert.ok(enhanced.loopDelta<original.loopDelta*(type==='water' ? .25 : 1));
    }
  });
}
