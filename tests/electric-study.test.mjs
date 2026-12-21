import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createParts,materialFrame} from '../src/effects/material-parts/index.js';
import {clearFrame} from '../upstream/src/core/fx.js';
import {preset} from '../tools/electric-study/preset.js';
import {charge,candidate,pathsFor,fps,contact,x0,y0,width,height,duration,strikes} from '../tools/electric-study/bolt.js';
import {player,sourceId} from '../tools/electric-study/playback.js';
import {inspectFrame} from '../src/core/runtime.js';
import {compileGuidedDocument,parseGuidedDocument} from '../src/core/guided-authoring.js';
import {prepareRecipePreview,serializeSkillRecipe,parseSkillRecipe} from '../src/core/skill-recipe.js';
import {inventory} from '../tools/material-research/classify.js';

const seeds=[5,73,17];

test('discharges reuse the anchored path, with shorter lived forks and decreasing peaks',()=>{
  assert.deepEqual(strikes,[23,32,38]);
  assert.deepEqual(strikes.map(n=>charge(n).k),[1,.8,.55]);
  assert.deepEqual([22,24,25,26,29,30,31,45].map(n=>charge(n).k),[0,.72,.3,.95,.22,0,0,0]);
  assert.equal(new Set(seeds.map(seed=>JSON.stringify(pathsFor(seed)))).size,3);
  for(const seed of seeds){
    const [trunk,...branches]=pathsFor(seed);
    assert.equal(trunk.w,1);
    assert.equal(trunk.points[0][1],-110);
    assert.deepEqual(trunk.points.at(-1),[0,0]);
    assert.ok(branches.length&&branches.every(b=>b.w<1));
    const top=opts=>candidate(seed,contact,opts).color.slice(0,width*height/2);
    assert.notDeepEqual(top(),top({forks:false}));
    assert.deepEqual(top(),top({surface:false}));
    assert.deepEqual(candidate(seed,25),candidate(seed,25,{forks:false}));
    assert.deepEqual(candidate(seed,24,{steady:true,surface:false}),candidate(seed,25,{steady:true,surface:false}));
    assert.notDeepEqual(candidate(seed,24,{surface:false}),candidate(seed,25,{surface:false}));
    for(const n of strikes)assert.ok(candidate(seed,n,{surface:false}).color[y0*width+x0]>>>24);
  }
});

test('upper half has shape pixels for all eight frames after contact in the original bolt and both studies',()=>{
  function visible(frame){return frame.color.subarray(0,frame.w*frame.h/2).some(c=>c>>>24)}
  for(const seed of seeds){
    const bolt=createParts(sourceId,{seed},['bolt']),frame=materialFrame(sourceId);
    const previous=player('previous',seed),original=player(sourceId,seed);
    const first=original(contact).color.slice();
    const old=[];
    for(let n=0;n<contact+8;n++){
      if(n>0)bolt.update(1/fps);
      if(n<contact)continue;
      bolt.draw(clearFrame(frame));
      assert.ok(visible(frame));
      old.push(visible(previous(n)));
      for(const retro of [false,true])assert.ok(visible(candidate(seed,n,{retro})));
    }
    assert.deepEqual(old,[true,true,false,false,false,false,true,true]);
    original(50);
    assert.deepEqual(original(contact).color,first);
  }
});

test('each 90-frame variant stays clear of the boundary and ends without residue',()=>{
  for(const seed of seeds)for(const retro of [false,true]){
    for(let n=0;n<duration;n++){
      const {edgePixels,colorPixels,lightPixels}=inspectFrame(candidate(seed,n,{retro}));
      assert.equal(edgePixels,0,`seed=${seed}, retro=${retro}, frame=${n}`);
      if(retro)assert.equal(lightPixels,0);
      if(!retro&&n===contact)assert.ok(lightPixels>0);
      if(n>=71||n===0)assert.equal(colorPixels+lightPixels,0);
    }
  }
});

test('guided and recipe round trips preserve the exact position, RGBA and additive RGB with one hit',()=>{
  for(const seed of seeds)for(const retro of [false,true]){
    const doc=parseGuidedDocument(preset(seed,retro));
    const {recipe,scenario}=compileGuidedDocument(doc);
    const preview=prepareRecipePreview(parseSkillRecipe(serializeSkillRecipe(recipe)));
    assert.deepEqual(scenario.events.map(({at,event})=>[at,event.type]),[
      [0,'shot'],[contact/fps,'contact'],[contact/fps,'end']
    ]);
    assert.equal(scenario.duration,72/fps);
    for(let n=0;n<=72;n++){
      const {frame,stats}=preview(scenario.id,n/fps,{...recipe.preview,planesOnly:true,includeFrame:true});
      const expected=candidate(seed,n,{retro}),counts=inspectFrame(expected);
      const label=`seed=${seed}, retro=${retro}, frame=${n}`;
      assert.equal(stats.colorPixels,counts.colorPixels,label);
      assert.equal(stats.lightPixels,counts.lightPixels,label);
      const start=(frame.h/2-y0)*frame.w+frame.w/2-x0;
      for(let y=0;y<height;y++){
        const dst=start+y*frame.w;
        for(let x=0;x<width;x++){
          const i=y*width+x,j=dst+x;
          if(expected.color[i]!==frame.color[j]||((expected.light[i]^frame.light[j])&0xffffff))
            assert.fail(label+` pixel at (${x},${y})`);
        }
      }
    }
  }
});

test('source observations cover each context and mixed electric row at its catalog poster',()=>{
  const notes=readFileSync(new URL('../docs/archive/material-research/ELECTRIC-REVIEW.md',import.meta.url),'utf8');
  const expected=inventory().filter(r=>r.family==='electric'&&['context','mixed'].includes(r.method))
    .map(({part})=>part.id+'@'+part.poster);
  const actual=[...notes.matchAll(/\[([^\]]+) (\d+)f\]\(.*?\?part=([^)]+)\)/g)].map(([,key,n,part])=>{
    const id=decodeURIComponent(part);
    assert.equal(id.split('#')[1],key);
    return id+'@'+n;
  });
  assert.equal(expected.length,42);
  assert.deepEqual(actual.sort(),expected.sort());
});
