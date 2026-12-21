import test from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {createGuidedCue,createCatalogCueProject} from '../src/core/guided-authoring.js';
import {compileProject,fx,renderProject} from '../src/core/runtime.js';
import {pixelTokens,createPixelTools,pixelToolsSource} from '../src/effects/pixel-style.js';
import {materialSamples} from '../tools/material-samples.mjs';

const tools=(role,patch)=>createPixelTools(fx,pixelTokens(role,patch));

test('high detail pixel defaults and local overrides stay isolated',()=>{
  const glow=pixelTokens('glow'),beam=pixelTokens('beam');
  assert.equal(glow.fps,15);
  assert.equal(beam.outerPattern,'checker');
  assert.deepEqual(glow.power,[.72,.36,.17,.1]);
  assert.deepEqual(beam.power,[.5,.28,.145,.085]);
  const power=[.85,.45,.23,.1];
  const changed=pixelTokens('glow',{power,outerPattern:'solid',fps:30});
  power[0]=0;
  assert.equal(changed.power[0],.85);
  assert.throws(()=>{changed.power[0]=1;},TypeError);
  assert.equal(changed.outerPattern,'solid');
  assert.equal(changed.fps,30);
  assert.deepEqual(glow,pixelTokens('glow'));
  assert.deepEqual(beam,pixelTokens('beam'));
});

test('only valid drawing data can enter bundled helpers or guided material controls',()=>{
  for(const role of ['toString','other',null,['beam']])assert.throws(()=>pixelTokens(role));
  for(const patch of [null,[],{source:'x'},{material:'beam'},{fps:0},{fps:31},{fps:7.3},
    {outerPattern:'mist'},{midMix:NaN},{highlightMix:-.1},{shiftMix:1.1},{shiftColor:'#ffee'},
    {shiftColor:'#123456;'}, {power:[1,.2,.3,0]},{bandTint:[0,1,0,1]},
    {thresholds:[.4,.2,.2,.1]},{thresholds:[.2,.4,.6,.8]},{power:[1,0]},
    {power:[1,,.3,0]},{power:[1,.5,.3,Infinity]},{power:[1,.5,.3,'0']},
    {shadowColor:'#abcdef'},JSON.parse('{"__proto__":{"x":1}}')]){
    assert.throws(()=>pixelToolsSource('glow',patch));
  }
  assert.throws(()=>pixelTokens('beam',{thresholds:[.9,.6,.3,0]}));
  const cue=createGuidedCue('part-glow');
  cue.options.pixelTokens={fps:10};
  assert.throws(()=>createCatalogCueProject(cue,5));
});

test('bands respect strict cutoffs, opposite falloff directions and screen checker parity',()=>{
  const glow=tools('glow'),beam=tools('beam');
  assert.deepEqual([1,.42,.19,.06,.012].map(glow.band),[0,1,2,3,4]);
  assert.deepEqual([0,.16,.38,.70,1].map(beam.band),[0,1,2,3,4]);
  for(const style of [glow,beam]){
    assert.equal(style.visible(2,1,0),true);
    assert.equal(style.visible(3,1,0),false);
    assert.equal(style.visible(3,1,1),true);
    assert.equal(style.visible(4,1,1),false);
  }
  assert.ok(tools('beam',{outerPattern:'solid'}).visible(3,1,0));
  const base=fx.hex('#369aff'),hot=fx.hex('#ffffff');
  for(const role of ['glow','beam']){
    const {ink,bands}=tools(role).palette(base,0xffffff);
    assert.equal(ink.length,4);
    assert.equal(bands.length,4);
    assert.equal(ink.at(-1),hot);
    assert.ok(ink.every(x=>(x>>>24)===255));
    const warm=tools(role,{shiftColor:'#ffa200',shiftMix:.8}).palette(base,hot);
    assert.deepEqual(ink,warm.ink);
    assert.notDeepEqual(bands,warm.bands);
  }
});

test('the held clock preserves the beam lead and continuous project timelines',()=>{
  const glow=tools('glow'),beam=tools('beam');
  assert.deepEqual(glow.sample(0,1),[0,0]);
  assert.deepEqual(beam.sample(0,1),[0,1/60]);
  assert.deepEqual(beam.sample(0,1/120),[0,.5]);
  for(let i=0;i<30;i+=2){
    for(const style of [glow,beam]){
      assert.deepEqual(style.sample(i/30,1),style.sample((i+1)/30,1));
      assert.equal(style.sample(i/30,1)[0],i/30);
    }
  }
  assert.deepEqual(tools('beam',{fps:30}).sample(1/30,1),[1/30,1/30]);
  const smoke=createCatalogCueProject(createGuidedCue('part-smoke'),5);
  assert.notEqual(renderProject(smoke,0).stats.colorPixels,renderProject(smoke,1/30).stats.colorPixels);
});

test('exported glow and beam run with only the painter and runtime colour primitives',()=>{
  const colors=Object.fromEntries(['hex','mix','scale','rgb','red','green','blue'].map(k=>[k,fx[k]]));
  let cases=0;
  for(const {cue,key} of materialSamples()){
    if(!['part-glow','part-beam'].includes(cue.effect))continue;
    const original=createCatalogCueProject(cue,5),expected=compileProject(original);
    const project=JSON.parse(JSON.stringify(original));
    const {source,duration}=project;
    // Execute the bundled project in an empty realm without editor imports.
    const {layers}=runInNewContext('(function(fx){"use strict";'+source+'})(fx)',{fx:colors});
    const compiled={source,duration,layers};
    for(const q of [0,.4,.98,.15,1]){
      const at=q*duration;
      assert.deepEqual(renderProject(project,at,{compiled}).frame,
        renderProject(original,at,{compiled:expected}).frame,key+' @ '+q);
    }
    cases++;
  }
  assert.equal(cases,12);
});
