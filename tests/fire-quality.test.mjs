import {withoutAdjustments} from '../tools/material-quality/baseline.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {materialSources} from '../src/effects/material-parts/index.js';
import {createBundlePlayer,newBundle} from '../src/effects/material-parts/bundle.js';
import {qualityVersion,legacyQuality,validateQuality} from '../src/effects/material-parts/quality.js';
import {createEasyDocument} from '../studio/easy/easy-model.js';
import {placeMaterialBundle} from '../studio/easy/library-model.js';
import {parseGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {prepareLiveScene} from '../src/core/skill-recipe.js';
import {fireExample} from '../studio/combat/fire-example.js';
import {prepareStage,createStagePlayer} from '../studio/combat/stage-playback.js';

const shot='fire/fireball',blast='explosions/big-explosion';
const row=id=>({id,delay:0,hidden:false});
const grade=(version=qualityVersion)=>({version,strength:100});
const same=(a,b)=>['light','color'].every(k=>Buffer.from(a[k].buffer).equals(Buffer.from(b[k].buffer)));

test('the six pilot settings migrate to the current renderer on every frame',()=>{
  for(const [source,keys] of [[shot,['body','tail','glow']],[blast,['flashes','shell','wave']]]){
    for(const key of keys){
      const player=createBundlePlayer({...newBundle(),layers:[{...row(source+'#'+key),quality:grade(legacyQuality)}]});
      const current=createBundlePlayer({...newBundle(),layers:[{...row(source+'#'+key),quality:grade()}]});
      for(let i=0;i<player.frames;i++)assert.ok(same(player.render(i),current.render(i)));
    }
  }
  assert.throws(()=>validateQuality(shot+'#core',grade(legacyQuality)),/개선판/);
});

test('separating an enhanced plume keeps particles behind it and ground light in front',()=>{
  const s=materialSources.find(s=>s.id===blast);
  const normal={...newBundle(),timing:'original',layers:s.parts.map(p=>row(blast+'#'+p.key))};
  const original=createBundlePlayer(normal);
  const left=structuredClone(normal);
  for(const l of left.layers)if(l.id.endsWith('#plume')||l.id.endsWith('#fire'))l.quality=grade();
  const graded=createBundlePlayer(left);
  const masks=left.layers.filter(l=>l.quality).map(l=>createBundlePlayer({...normal,layers:[row(l.id)]}));
  for(const t of [0,3,10,22,46,82,112,150,190,201]){
    const a=original.render(t),b=graded.render(t),mask=masks.map(p=>p.render(t));
    for(const pass of ['color','light']){
      assert.ok(a[pass].every((v,i)=>v===b[pass][i]||mask.some(f=>f[pass][i])),pass+' changed outside selection at '+t);
    }
  }
});

test('new projectile layers follow flight, while saved clips, replacements and hit clocks keep their durations',()=>{
  const doc={...createEasyDocument(),cues:[]};
  const b={...newBundle(),layers:[row(shot+'#tail'),row(shot+'#body')]};
  const added=placeMaterialBundle(doc,b,{type:'add',stage:'travel'}).document;
  assert.ok(added.cues.every(c=>c.untilEnd&&c.cycle===1.2));
  const old=structuredClone(added);
  delete old.cues[0].cycle;delete old.cues[0].untilEnd;
  const reopened=parseGuidedDocument(serializeGuidedDocument(old));
  assert.deepEqual(reopened,old);
  const replace=placeMaterialBundle(reopened,{...b,layers:[row(shot+'#core')]},{type:'replace',cueId:old.cues[0].id});
  assert.equal(replace.document.cues[0].untilEnd,undefined);
  assert.ok(placeMaterialBundle(doc,b,{type:'add',stage:'impact'}).document.cues.every(c=>!c.untilEnd&&!c.cycle));
});

test('the practice skill and its baseline have identical clocks, placement and seeds with a visible difference in both passes',()=>{
  const graded=fireExample(),original=withoutAdjustments(graded);
  const cues=structuredClone(graded.cues);
  for(const cue of cues)delete cue.options.quality;
  assert.deepEqual(cues,original.cues);
  assert.equal(original.seed,graded.seed);
  assert.equal(cues.length,16);
  assert.ok(cues.filter(c=>c.trigger==='end').every(c=>c.reason==='hit'&&!c.options.repeat));
  const pair=[original,graded].map(doc=>{
    const stage=prepareStage(doc),draw=prepareLiveScene(stage.recipe);
    const target={x:438,y:139};
    const player=createStagePlayer(stage,{origin:{x:65,y:139},target,radius:13,speed:200});
    player.cast(target,0);
    return t=>draw(player.advance(t),{width:480,height:216}).frame;
  });
  for(const t of [700,1700,1800,1990,2460,3410]){
    const [a,b]=pair.map(fn=>fn(t));
    assert.ok(!same(a,b),'expected a visible change at '+t);
  }
});

for(const distance of [60,360])for(const outcome of ['auto','miss','cancel']){
  test('practice '+distance+' px at 200 px/s · '+outcome,()=>{
    const stage=prepareStage(parseGuidedDocument(serializeGuidedDocument(fireExample())));
    const origin={x:65,y:139},target={x:65+distance+13,y:139};
    const hits=[];let first;
    const p=createStagePlayer(stage,{origin,target,radius:13,speed:200,outcome,
      onHit:t=>hits.push(t),onCast:r=>{first=r;}});
    const draw=prepareLiveScene(stage.recipe);
    const frame=s=>draw(s,{width:480,height:216}).stats;
    assert.ok(p.cast(target,0));
    const at=first.events.at(-1).at*1000;
    if(outcome==='auto')assert.equal(at,distance*5);
    if(outcome==='cancel')assert.equal(at,(distance+13)*2.5);
    const start=p.advance(0);
    assert.equal(start.bodies.length,6);
    if(at>1200){
      const loop=p.advance(1200);
      assert.equal(loop.bodies.length,6);
      assert.ok(frame(loop).colorPixels>0);
    }
    const before=p.advance(at-.5);
    assert.equal(before.bodies.length,6);
    assert.equal(before.impacts.length,0);
    assert.ok(frame(before).colorPixels>0);
    const end=p.advance(at);
    assert.equal(end.bodies.length,0);
    if(outcome==='auto'){
      assert.equal(p.last.reason,'hit');
      assert.deepEqual(hits,[at]);
      assert.ok(end.impacts.length);
      assert.ok(end.impacts.every(c=>c.x===origin.x+distance&&c.y===origin.y));
      const immediate=frame(end);
      assert.ok(immediate.colorPixels&&immediate.lightPixels);
      const burst=p.advance(at+270);
      assert.ok(burst.impacts.some(c=>c.bindingId==='flashes'));
      assert.ok(frame(burst).colorPixels>0);
      const remaining=p.advance(at+1750);
      assert.ok(remaining.impacts.some(c=>c.bindingId==='plume'));
      assert.ok(frame(remaining).colorPixels>0);
    }else{
      assert.equal(p.last.reason,outcome==='miss'?'expired':'cancelled');
      assert.equal(end.impacts.length,0);
      assert.equal(p.advance(at+500).impacts.length,0);
      assert.deepEqual(hits,[]);
    }
    const last=p.advance(at+8000);
    assert.equal(last.impacts.length+last.bodies.length+last.trails.length,0);
    assert.equal(p.playing,false);
    assert.equal(hits.length,outcome==='auto'?1:0);
  });
}
