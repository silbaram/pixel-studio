// The smoke of three impacts for the comparison page, the measurements and the
// tests: the layer on its own and the whole effect. The layer and the two
// complete effects go through the editor's own cue, so this is what a saved
// document draws. The thunderclap has no complete effect in the studio. Its
// whole is the work file with all fifteen layers, played as the editor plays it.
import {compileGuidedDocument,createCatalogCueProject,createGuidedCue} from '../../src/core/guided-authoring.js';
import {compileProject,frameToRGBA,renderProject} from '../../src/core/runtime.js';
import {prepareRecipePreview} from '../../src/core/skill-recipe.js';
import {createBundlePlayer,newBundle,newMaterialLayer} from '../../src/effects/material-parts/bundle.js';
import {getMaterial,materialCatalog} from '../../src/effects/material-parts/catalog.js';
import {setEdition} from '../../src/effects/material-parts/editions.js';
import {impactLooks} from '../../src/effects/material-parts/impact-smoke.js';
import {partRenderBounds} from '../../src/effects/material-parts/render-bounds.js';
import {placeMaterialBundle} from '../../studio/easy/library-model.js';
import {createLayerDocument} from '../../studio/easy/layer-model.js';
export {packed,round} from '../shot-dirt/drawings.js';

// The two backgrounds of the editor, and a frame on one of them as it shows it.
export const backs={dark:'#101722',bright:'#d8dce3'};
export const picture=(f,back,light=true)=>frameToRGBA(f,light?'composite':'color',backs[back]);

// Seeds and frames of the diagnosis first. `hit` is the frame of the impact.
// A `confirmed` version is in the editor's list, the other one still under review.
export const effects={
  thunder:{
    source:'lightning/thunderclap',edition:'winding-haze',title:'감기는 잔연',name:'천둥 파동',length:57,hit:4,first:20,
    kinds:{smoke:'extracted-thunderclap-sim-smoke'},seeds:[6,17,53,2,11,34],shown:[4,8,13,20,25,32,43]
  },
  hammer:{
    source:'melee/hammer-smash',edition:'slam-dust',title:'눌려 번지는 먼지',confirmed:true,name:'내려치기',length:60,hit:5,first:30,
    kinds:{smoke:'extracted-hammer-smash-sim-smoke',whole:'pixelfx-melee-hammer-smash'},seeds:[9,17,53,3,1,24],shown:[5,8,16,22,30,37,46]
  },
  boulder:{
    source:'nature/boulder',edition:'carried-dust',title:'쏠려 솟는 먼지',confirmed:true,name:'바위 낙하',length:69,hit:15,first:38,
    kinds:{smoke:'extracted-boulder-sim-smoke',whole:'pixelfx-nature-boulder'},seeds:[11,17,53,5,2,7],shown:[15,18,24,30,38,48,58]
  }
};
export const forms=['original','candidate'];

// The drawings of a table of effects like the one above, so another table gets the
// same ones. `placeOf` gives where a source hits the floor. A whole effect can be
// compared in two versions of its own, `whole`, instead of the original and `edition`,
// and the layer with the version `before` instead of the original. The layers `beside` it
// have a version of their own on both sides.
export function smokeDrawings(effects,placeOf){
  const layerId=name=>effects[name].source+'#'+(effects[name].layer??'sim-smoke');
  function cue(name,kind,seed,form='original'){
    const {kinds,length,edition,whole,before}=effects[name],cue=createGuidedCue(kinds[kind]);
    cue.duration=length/30;
    cue.options.seed=seed;
    if(kind==='smoke')cue.options.timing='original';
    setEdition(cue.options,kind==='whole'&&whole?whole[form]:form==='candidate'?edition:before?.edition);
    return cue;
  }
  // Every layer of an effect on its own clock, with the new smoke or without.
  function bundle(name,seed,form='original'){
    const {source,edition,before,beside=[]}=effects[name],others=new Map(beside.map(b=>[source+'#'+b.layer,b.edition]));
    return {...newBundle(),name:effects[name].name,timing:'original',options:{seed},layers:materialCatalog.filter(p=>p.source===source).map(({id})=>{
      const layer=newMaterialLayer(id);
      if(id===layerId(name))setEdition(layer,form==='candidate'?edition:before?.edition);
      else if(others.has(id))setEdition(layer,others.get(id));
      return layer;
    })};
  }
  // The same layers as a work file. The editor puts them on top of each other one
  // by one. The original draws the back and the front of some in turns, so where
  // its smoke meets the sparks another cell is on top. A file holds sixteen layers.
  // Of an effect with more, those named in `left` are left out.
  function layersDocument(name,seed,form){
    const all=bundle(name,seed,form),left=(effects[name].left??[]).map(key=>effects[name].source+'#'+key);
    const {document}=placeMaterialBundle(createLayerDocument(),{...all,layers:all.layers.filter(l=>!left.includes(l.id))},{type:'new'});
    return {...document,seed};
  }
  // `x` and `y` are where the original stands on the floor, `at` where it hits.
  function drawing(name,kind,seed,form='original'){
    const {source,kinds}=effects[name],at=placeOf(source);
    if(kind==='whole'&&effects[name].left){
      // All of its layers, in the order of the original, as the material library plays them.
      // No file holds that many. The kind `file` is what the work file of them draws.
      const player=createBundlePlayer(bundle(name,seed,form)),{ox,oy}=player.frame;
      return {x:-ox,y:-oy,at,read:n=>{
        const {w,h,color,light}=player.render(n);
        return {w,h,color:color.slice(),light:light.slice()};
      }};
    }
    if(kind==='file'||kind==='whole'&&!kinds.whole){
      const {recipe,scenario}=compileGuidedDocument(layersDocument(name,seed,form)),show=prepareRecipePreview(recipe),{x,y}=scenario.events[0].event;
      return {x,y,at,read:n=>show(scenario.id,n/30,{...recipe.preview,planesOnly:true,includeFrame:true}).frame};
    }
    const project=createCatalogCueProject(cue(name,kind,seed,form),1),compiled=compileProject(project);
    // Where the editor puts the event: not in the middle of the canvas if that was
    // moved to make room for the effect.
    const {x:aside=0,y:down=0}=project.provenance?.renderOffset??{};
    const [x,y]=kind==='whole'?[project.width/2+aside,project.height/2+down]:partRenderBounds(getMaterial(layerId(name))).origin;
    // A long one is stored with fewer than 30 frames a second. The count here is always in 30ths.
    return {project,x,y,at,read:n=>renderProject(project,n/30,{compiled,planesOnly:true}).frame};
  }
  return {layerId,cue,bundle,layersDocument,drawing};
}
export const {layerId,cue:impactCue,bundle:impactBundle,layersDocument,drawing:impactDrawing}=
  smokeDrawings(effects,source=>impactLooks[source].at);

// Smoke is what can be told from the ground behind it.
const dusty=(f,u,v,limit=40)=>u>=0&&u<f.w&&v>=0&&v<f.h&&f.color[v*f.w+u]>>>24>=limit;
// Of the columns with smoke, the share whose lowest cell is within six rows of
// the floor, and how many rows are empty over the 24 columns that were hit.
export function contact({x,y,at},f){
  let smoky=0,touching=0,gap=y;
  for(let u=0;u<f.w;u++){
    let v=Math.min(f.h,y)-1;
    while(v>=0&&!dusty(f,u,v))v--;
    if(v<0)continue;
    smoky++;
    touching+=y-1-v<6;
    if(Math.abs(u+.5-x-at)<12)gap=Math.min(gap,y-1-v);
  }
  return {share:smoky?100*touching/smoky:0,gap:smoky?gap:null};
}
// How many rows the lowest smoke is above where the effect stands, for smoke that
// has nothing to do with the floor. Below it the number is negative.
export function lowest({y},f){
  for(let v=f.h-1;v>=0;v--)for(let u=0;u<f.w;u++)if(dusty(f,u,v))return y-1-v;
  return null;
}
// How much of the smoke lies on its own mirror image across the place it hit.
export function mirrored({x,at},f){
  const middle=Math.round(2*(x+at))-1;
  let both=0,either=0;
  for(let v=0;v<f.h;v++)for(let u=0;u<f.w;u++){
    const a=dusty(f,u,v,20),b=dusty(f,middle-u,v,20);
    both+=a&&b;either+=a||b;
  }
  return either?100*both/either:0;
}
export const area=(f,limit=20)=>f.color.reduce((n,v)=>n+(v>>>24>=limit),0);
// How much smoke there is, a thin cell counting for less than a dense one.
export const mass=f=>f.color.reduce((n,v)=>n+(v>>>24)/255,0);
// Which edges of its own frame a drawing reaches.
export function edges(f,limit=1){
  const seen=(u,v)=>f.color[v*f.w+u]>>>24>=limit,out=[0,0,0,0];
  for(let v=0;v<f.h;v++){out[0]+=seen(0,v);out[2]+=seen(f.w-1,v);}
  for(let u=0;u<f.w;u++){out[1]+=seen(u,0);out[3]+=seen(u,f.h-1);}
  return out;
}
// How many cells to the left, up, to the right and down from where the effect stands
// anything can be seen on one of the two backgrounds, light included. The window of a
// comparison has to be at least as large.
export function reach({x,y},f){
  const shown=(color,light)=>Object.keys(backs).map(back=>picture({w:1,h:1,color,light},back)).join(),none=shown([0],[0]),far=[0,0,0,0];
  for(let v=0,i=0;v<f.h;v++)for(let u=0;u<f.w;u++,i++){
    if(!f.color[i]&&!f.light[i])continue;
    const from=[x-u,y-v,u+1-x,v+1-y];
    if(from.some((n,k)=>n>far[k])&&shown(f.color.subarray(i,i+1),f.light.subarray(i,i+1))!==none)from.forEach((n,k)=>{far[k]=Math.max(far[k],n);});
  }
  return far;
}
