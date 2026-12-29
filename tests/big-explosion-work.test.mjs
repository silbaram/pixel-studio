// The big explosion plays sixteen layers at once, and its new fireball and its new smoke
// are drawn in a quicker way for that (see big-explosion-speed.test.mjs, which holds the
// picture against the slow way). A picture says nothing about how it was made: with the slow
// way in its place it is the same to the last bit. So here the work itself is counted, in the
// file the studio saves, with every version there is of the layers and without.
//
// Nothing in the product counts. The common functions a drawing ends up in are replaced
// here, before anything that uses them is loaded: node runs each test file on its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Painter} from '../upstream/src/core/painter.js';

const count={cells:0,back:0,turns:0};
const {atan2}=Math,{blendPx,fromX}=Painter.prototype;
// One cell that is mixed into the frame, one cell that is asked for its place, and one place
// of the fireball that is worked out: only its new drawing needs the angle of a cell.
Painter.prototype.blendPx=function(...cell){count.cells++;return blendPx.apply(this,cell);};
Painter.prototype.fromX=function(...place){count.back++;return fromX.apply(this,place);};
Math.atan2=(y,x)=>{count.turns++;return atan2(y,x);};
const {compileProject,renderProject}=await import('../src/core/runtime.js');
const {prepareRecipePreview}=await import('../src/core/skill-recipe.js');
const {compileGuidedDocument}=await import('../src/core/guided-authoring.js');
const {setEdition,editionStyle}=await import('../src/effects/material-parts/editions.js');
const {createPart,materialFrame}=await import('../src/effects/material-parts/index.js');
const {layersDocument}=await import('../tools/fire-batch-3/drawings.js');

const source='explosions/big-explosion',id=key=>'extracted-big-explosion-'+key,versions={fire:'fanned-fire',plume:'rolling-fire',smoke:'stacked-smoke'};
// Around F38 and F72 the work of the fire and the smoke is the largest.
const scenes=[[17,[24,38,52]],[11,[40,72,96]]];
// Every way the three can be put together, by the names of those that are new.
const states=Array.from({length:8},(_,i)=>['fire','plume','smoke'].filter((_,k)=>i>>k&1)),named=state=>state.join('+')||'original';
const file=(seed,state)=>{
  const doc=layersDocument('big',seed,'original');
  for(const cue of doc.cues){
    const key=Object.keys(versions).find(key=>cue.effect===id(key));
    if(key)setEdition(cue.options,state.includes(key)?versions[key]:undefined);
  }
  return doc;
};
const counted=draw=>{
  Object.assign(count,{cells:0,back:0,turns:0});
  const frame=draw();
  return {...count,frame};
};
// The studio keeps the last 32 layers it has drawn, and the same layer of another file is
// taken from there without any work. These push all of them out.
const other=(seed=>()=>{
  for(let i=0;i<32;i++){
    const doc=layersDocument('fireball',seed++,'original'),{recipe}=compileGuidedDocument({...doc,cues:doc.cues.slice(0,1)}),{project}=recipe.assets[0];
    renderProject(project,0,{compiled:compileProject(project),planesOnly:true});
  }
})(5000);
// The work of three layers of a file at the time of one frame, each on its own.
function layers(doc,n){
  const {recipe}=compileGuidedDocument(doc);
  return Object.fromEntries(['smoke','plume','fire'].map(key=>{
    const {project}=recipe.assets[doc.cues.findIndex(cue=>cue.effect===id(key))],compiled=compileProject(project),draw=at=>renderProject(project,at/30,{compiled,planesOnly:true}).frame;
    other();
    // The frame before runs the simulation up to there.
    draw(n-1);
    return [key,counted(()=>draw(n))];
  }));
}
const filled=({color})=>color.reduce((n,c)=>n+(c>>>24>0),0),work=({cells,back,turns})=>[cells,back,turns];

test('the smoke and the fireball take the quick way in the file, beside the new fire and without it',()=>{
  let burning=0;
  for(const [seed,frames] of scenes)for(const n of frames){
    const all=new Map(states.map(state=>[named(state),layers(file(seed,state),n)]));
    for(const state of states){
      const {smoke,plume,fire}=all.get(named(state)),said=[seed,'F'+n,named(state)].join(' '),area=filled(smoke.frame);
      // The new smoke writes its masses straight into the frame, and only a few loose puffs
      // are still the original's. The slow way mixes every cell there is.
      if(state.includes('smoke'))assert.ok(area>2000&&smoke.cells<area*.5,said+' smoke '+[smoke.cells,area]);
      else assert.ok(smoke.cells>area*2,said+' smoke '+[smoke.cells,area]);
      // The new fireball knows where a cell is. The slow way has to ask for each that burns.
      // What the lobes have in common is worked out once for a cell, however many lie there.
      assert.equal(plume.back,0,said+' plume '+work(plume));
      if(state.includes('plume')){
        assert.ok(plume.turns<=filled(plume.frame),said+' plume '+[plume.turns,filled(plume.frame)]);
        burning+=plume.turns;
      }else assert.equal(plume.turns,0,said);
      // Each does the same work whatever the other two are drawn as.
      for(const [key,layer] of [['smoke',smoke],['plume',plume],['fire',fire]]){
        const alone=all.get(state.includes(key)?key:'original')[key];
        assert.deepEqual(work(layer),work(alone),said+' '+key);
      }
    }
  }
  assert.ok(burning>10000,String(burning));
});

test('the file as the editor plays it does no more than that',()=>{
  // All sixteen layers at once, one frame after the other. What the other thirteen do is the
  // same in all of these files.
  for(const [seed,frames] of scenes){
    const n=frames[1],rest=[];
    for(const state of states){
      const doc=file(seed,state),{recipe,scenario}=compileGuidedDocument(doc),show=prepareRecipePreview(recipe),draw=at=>show(scenario.id,at/30,{...recipe.preview,planesOnly:true,includeFrame:true}).frame;
      other();
      draw(n-1);
      const whole=work(counted(()=>draw(n))),apart=Object.values(layers(doc,n)).map(work);
      rest.push(whole.map((v,i)=>v-apart.reduce((sum,layer)=>sum+layer[i],0)));
    }
    for(const list of rest)assert.deepEqual(list,rest[0],String(seed));
  }
});

test('with only the original the work is that of the original, and nothing of a version runs',()=>{
  for(const [seed,frames] of scenes)for(const n of frames){
    const all=layers(file(seed,[]),n);
    for(const key of ['plume','smoke','fire']){
      // The layer without any style, which is what the original asks for itself.
      const fx=createPart(source,key,{seed}),frame=materialFrame(source);
      for(let i=0;i<n;i++)fx.update(1/30);
      const plain=counted(()=>{fx.draw(frame);return frame;});
      assert.deepEqual([all[key].cells,all[key].back],[plain.cells,plain.back],[key,seed,'F'+n].join(' '));
    }
  }
});

test('the count notices the slow way, which gives the same picture',()=>{
  // A painter with a blendPx of its own cannot be written into, so both go the slow way there.
  for(const [seed,frames] of scenes)for(const n of frames){
    const seen={},said=seed+' F'+n+' ';
    for(const key of ['plume','smoke'])for(const slow of [false,true]){
      const own=editionStyle(source,[{id:source+'#'+key,edition:versions[key]}],{seed}),fx=createPart(source,key,{seed,stylePass:(view,name,t)=>{
        if(slow)view.blendPx=function(...cell){return Painter.prototype.blendPx.apply(this,cell);};
        return own(view,name,t);
      }}),frame=materialFrame(source);
      for(let i=0;i<n;i++)fx.update(1/30);
      seen[key+(slow?' slow':'')]=counted(()=>{fx.draw(frame);return frame;});
    }
    const area=filled(seen.smoke.frame);
    assert.ok(seen.smoke.cells<area*.5&&seen['smoke slow'].cells>area*.9,said+[area,seen.smoke.cells,seen['smoke slow'].cells]);
    assert.ok(seen.plume.back===0&&seen['plume slow'].back>1000,said+[seen.plume.back,seen['plume slow'].back]);
    for(const key of ['plume','smoke'])assert.deepEqual(seen[key].frame,seen[key+' slow'].frame);
  }
});
