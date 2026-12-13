import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {clearFrame,createFx} from '../upstream/src/core/fx.js';
import {materialSources,materialFrame,createPart,createParts} from '../src/effects/material-parts/index.js';
import {extract} from '../tools/material-audit/extract.mjs';
import {expand} from '../tools/material-audit/expand.mjs';
import {verifyAll} from '../tools/material-audit/verify-parts.mjs';
import {splitResults} from '../docs/material-audit/split-data.js';
import {isolate,proofIds} from '../tools/material-audit/proof.mjs';

const strike='lightning/lightning-strike',blast='explosions/big-explosion';
const same=(a,b)=>['color','light'].every(k=>Buffer.from(a[k].buffer).equals(Buffer.from(b[k].buffer)));
const visible=f=>f.color.some(Boolean)||f.light.some(Boolean);
function advance(fx,n){for(let i=0;i<n;i++)fx.update(1/fx.meta.fps);}

test('checked-in modules reproduce the reviewed ranges and preserve every candidate link',()=>{
  extract({check:true});
  expand({check:true});
  const audit=readFileSync(new URL('../docs/material-audit/data.js',import.meta.url),'utf8');
  const {commit,classification,summary,effects}=JSON.parse(audit.slice(audit.indexOf(' = ')+3).trim().slice(0,-1));
  assert.equal(materialSources.length,244);
  assert.deepEqual(materialSources.slice(0,5).map(s=>s.parts.length),[17,22,8,8,4]);
  for(const s of materialSources){
    const fx=effects.find(r=>r.id===s.id);
    assert.equal(s.commit,commit);
    assert.equal(s.sha256,fx.sha256);
    assert.equal(s.parts.length,summary.splitSources[s.id]);
    assert.equal(new Set(s.parts.map(p=>p.key)).size,s.parts.length);
    assert.equal(new Set(s.parts.map(p=>p.label)).size,s.parts.length);
    assert.ok(s.parts.length>=2,s.id);
    if(s.mode)continue;
    for(const label of fx.candidates){
      const item=classification.records.find(r=>r.source===s.id&&r.label===label);
      const info=s.parts.find(p=>p.label===label);
      const stats=splitResults[s.id].layers.find(l=>l.key===info.key);
      assert.deepEqual(item.split,{...stats,lines:info.lines});
    }
  }
});

test('all parts have visible frames, mute completely and recompose; standalone code matches in all variants',async()=>{
  const actual=await verifyAll();
  assert.deepEqual(actual,splitResults);
  const results=Object.values(actual),layers=results.flatMap(r=>r.layers);
  assert.equal(layers.length,1890);
  assert.equal(layers.filter(p=>p.exact).length,24);
  assert.equal(layers.reduce((n,l)=>n+l.exact,0),8460);
  assert.equal(results.reduce((n,r)=>n+r.exact,0),65736);
  for(const {frames,exact,layers} of results){
    assert.equal(exact,3*frames);
    for(const layer of layers){
      assert.ok(layer.visible>0);
      assert.equal(layer.windows.reduce((n,[a,b])=>n+b-a+1,0),layer.visible);
      assert.ok(layer.windows.some(([a,b])=>a<=layer.peak&&layer.peak<=b&&b<frames));
    }
  }
});

test('the first twenty runtime parts match the previous audit pass by pass',async()=>{
  for(const id of proofIds){
    const {mod}=await isolate(id);
    const parts=materialSources.find(s=>s.id===id).parts;
    const ref=createFx(mod),fx=createParts(id),a=materialFrame(id),b=materialFrame(id);
    for(let i=0;i<splitResults[id].frames;i++){
      for(const [index,p] of parts.entries()){
        mod.select(index);fx.select([p.key]);
        ref.draw(clearFrame(a));fx.draw(clearFrame(b));
        assert.ok(same(a,b),id+' '+p.key+' frame '+i);
      }
      advance(ref,1);advance(fx,1);
    }
  }
});

test('selection is instance-local and order independent, including the two sides of the actor',()=>{
  const keys=['sigil','bolt','sparks','cracks','smoke'];
  const one=createParts(strike,{seed:62},keys);
  const two=createParts(strike,{seed:62},[...keys].reverse());
  keys.pop();
  assert.equal(one.selected.length,5);
  const a=materialFrame(strike),b=materialFrame(strike);
  advance(one,29);advance(two,29);
  one.draw(a);
  two.draw(b,'back');two.draw(b,'front');
  assert.ok(visible(a)&&same(a,b));
  two.select(['sigil']);two.draw(clearFrame(b));
  assert.ok(!same(a,b));
  two.select(one.selected);two.draw(clearFrame(b));
  assert.ok(same(a,b));
  assert.throws(()=>two.select(['not-a-layer']),/Unknown part/);
  assert.deepEqual(two.selected,one.selected);
  assert.throws(()=>createPart('unknown','bolt'),/Unknown material source/);
  assert.throws(()=>createParts(strike,{},'bolt'),/Expected an array/);
});

test('a hidden simulation retains secondary emissions and the draw can be reused with another source',()=>{
  const fx=createParts(blast,{},[]),fire=createPart(blast,'blazes');
  const frame=splitResults[blast].layers.find(p=>p.key==='blazes').peak;
  advance(fx,frame);advance(fire,frame);
  const a=materialFrame(blast),b=materialFrame(blast);
  fx.draw(a);assert.ok(!visible(a));
  fx.select(['blazes']);fx.draw(a);fire.draw(b);
  assert.ok(visible(a)&&same(a,b));
  const bolt=createPart(strike,'bolt');
  advance(bolt,23);bolt.draw(b);
  assert.ok(!same(a,b));
  fire.draw(clearFrame(b));assert.ok(same(a,b));
});
