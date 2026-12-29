// The editor shows the rising dust at its own speed: the same picture from fewer
// steps, a frame that is asked for twice drawn once, and no old picture after a change.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createFrame,mix,scale,smooth,WHITE} from '../upstream/src/core/index.js';
import {Painter as SourcePainter} from '../upstream/src/core/painter.js';
import {P,PF} from '../upstream/src/core/sim.js';
import {Painter} from '../vendor/pixelfx/painter.js';
import {compileGuidedDocument} from '../src/core/guided-authoring.js';
import {createFrame as screen} from '../src/core/runtime.js';
import {prepareRecipePreview,renderRecipeScene,sampleScenario} from '../src/core/skill-recipe.js';
import {createSkillRecipe} from '../src/effects/skill-recipes.js';
import {drawMaterial} from '../src/effects/material-parts/draw.js';
import {createParts} from '../src/effects/material-parts/index.js';
import {createDirtDust,createDustMasses} from '../src/effects/material-parts/shot-dirt.js';
import {createSmokeMasses} from '../src/effects/material-parts/smoke-masses.js';
import {reviewDocument} from '../tools/review-file.js';
import {shotCue} from '../tools/shot-dirt/drawings.js';

const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const tools={SMOKE:P.SMOKE,BIG:PF.BIG,mix,scale,smooth,WHITE};

test('the quicker painter leaves the same cells as the one it stands in for',()=>{
  const slow=createSmokeMasses(),quick=createDustMasses(),frames=[1,4,8,14,21,29,35,42,50,60,72];
  for(const [seed,palette] of [[3],[10],[22],[40],[17],[53],[716405],[3,['#402010','#402010','#ffffff']]]){
    let masses;
    const collect=createDirtDust((p,list,look)=>{masses=[list,look];},tools);
    const fx=createParts('explosions/dirt-explosion',{seed,...(palette?{palette}:{}),stylePass:(view,key)=>{
      if(key==='stream')view.particles=(list,side)=>side==='back'?collect(view,list):list;
    }},['sim-smoke']);
    for(let n=0;n<=72;n++){
      if(n)fx.update(1/30);
      if(!frames.includes(n))continue;
      fx.draw(createFrame(260,240,-130,-206));
      const [a,b]=[slow,quick].map(draw=>{
        const frame=createFrame(260,240,-130,-206);
        draw(new SourcePainter(frame),...masses);
        return frame.color;
      });
      assert.ok(same(a,b),seed+' F'+n);
      assert.ok(n<4||n>60||a.some(Boolean),seed+' F'+n);
    }
  }
});

test('a frame that comes back is drawn once, and no change of a setting finds an old one',async()=>{
  // A second copy of the module has nothing in store.
  let copies=0;
  const params=options=>({source:'explosions/dirt-explosion',key:'sim-smoke',first:0,count:108,
    settings:{...shotCue('dirt','dust',3,'candidate').options,...options}});
  const paint=(draw,t,p)=>{
    const frame=screen(260,240),painter=new Painter(frame).place(130,120);
    draw(painter,t,{params:p});
    return Uint32Array.from([...frame.color,...frame.light]);
  };
  const fresh=async(t,p)=>paint((await import('../src/effects/material-parts/draw.js?copy='+copies++)).drawMaterial,t,p);
  const plain=params({}),at=31.2/30,first=paint(drawMaterial,at,plain);
  assert.ok(same(first,await fresh(at,plain)));
  let start=performance.now();
  await fresh(at,plain);
  const once=performance.now()-start;
  start=performance.now();
  for(let i=0;i<5;i++)assert.ok(same(paint(drawMaterial,31.9/30,plain),first));
  assert.ok((performance.now()-start)/5<once,'the stored frame is quicker');
  const changes=[{seed:10},{palette:['#402010','#402010','#ffffff']},{color:'#80c0ff'},{opacity:.5},{edition:undefined},{speed:2},{timing:'active'},{}];
  for(const change of changes){
    const p=params(change);
    if('edition' in change)delete p.settings.edition;
    // Forward, back and forward again with another setting in between.
    for(const t of [at,.3,at]){
      const now=paint(drawMaterial,t,p);
      assert.ok(same(now,await fresh(t,p)),JSON.stringify(change)+' '+t);
      if(t===at&&Object.keys(change).length&&!('timing' in change))assert.ok(!same(now,first),JSON.stringify(change));
    }
    assert.ok(same(paint(drawMaterial,at,plain),first));
  }
  // What one caller paints over it later does not reach the stored frame.
  const frame=screen(260,240);
  drawMaterial(new Painter(frame).place(130,120),at,{params:plain});
  frame.color.fill(0xff00ff00);
  assert.ok(same(paint(drawMaterial,at,plain),first));
});

test('a preview keeps the code of a packaged effect and starts any other source over',()=>{
  const count="let draws=0; return {layers:[{id:'dot',draw(p){p.rect(-4,-4,8,8,fx.hex(++draws===1?'#ff0000':'#00ff00'));}}]};";
  for(const packaged of [false,true]){
    const recipe=createSkillRecipe(),[scenario]=recipe.scenarios;
    for(const {project} of recipe.assets){
      project.source=count;
      if(packaged)project.params={...project.params,upstream:{seed:1}};
    }
    // The dot of the body is red the first time its code draws and green after that.
    const reds=show=>{
      const {rgba,stats}=show(scenario.id,.2);
      assert.ok(stats.colorPixels);
      let n=0;
      for(let i=0;i<rgba.length;i+=4)if(rgba[i]===255&&!rgba[i+1]&&rgba[i+3])n++;
      return n;
    };
    const show=prepareRecipePreview(recipe),first=reds(show);
    assert.ok(first);
    assert.equal(reds(show),packaged?0:first);
    // An edit is a new recipe with new code.
    assert.equal(reds(prepareRecipePreview(recipe)),first);
  }
});

test('the complete effect looks the same in a preview at any time, in any order',()=>{
  for(const form of ['original','candidate']){
    const {recipe,scenario}=compileGuidedDocument(reviewDocument(shotCue('dirt','whole',3,form),'검토')),show=prepareRecipePreview(recipe);
    const options={width:300,height:440,background:'#101722',pickRegions:true};
    for(const t of [1.21,.4,1.21,2.5,1.17,.02]){
      const now=show(scenario.id,t,options),alone=renderRecipeScene(sampleScenario(recipe,scenario,t),recipe,options);
      assert.ok(same(now.rgba,alone.rgba),form+' '+t);
      assert.deepEqual(now.stats.regions,alone.stats.regions);
    }
  }
});
