// The first of the earth for the comparison page, the measurements and the tests: the stones and
// the cracks of the ground slam, the cracks of the heavy landing, the clods of the dirt explosion,
// the stones of the earth spike and the slabs of the quake. All six are looked at under the same
// conditions, the original beside the new drawing and beside the picture without that layer. The
// cracks of both are confirmed, the others are not. Five more pages put each effect beside the dust
// that is confirmed in it. No complete effect has a version of both, so there the whole is all
// layers of the effect, one over the other, as its work file is.
import {compileGuidedDocument} from '../../src/core/guided-authoring.js';
import {prepareRecipePreview} from '../../src/core/skill-recipe.js';
import {createBundlePlayer} from '../../src/effects/material-parts/bundle.js';
import {placeMaterialBundle} from '../../studio/easy/library-model.js';
import {createLayerDocument} from '../../studio/easy/layer-model.js';
import {counts as counted} from '../ice-second/drawings.js';
import {seen} from '../ice-batch-1/drawings.js';
import {picture,smokeDrawings} from '../impact-smoke/drawings.js';
export {area,backs,edges,mass,picture,packed,reach} from '../impact-smoke/drawings.js';
export {lump,white} from '../ice-second/drawings.js';
export {seen};

export const forms=['original','candidate','hidden'];
export const called={original:'원본',candidate:'검토판',hidden:'이 재료를 숨긴 그림'};
// The first seed is the default of the effect. `spans` are the frames on which the original has
// something, over all seeds, and `parts` what the measurements tell apart. `tab` is the button.
const slam={source:'impacts/ground-slam',name:'지면 강타',length:96,seeds:[5,17,53,1,11,3]};
const landing={source:'impacts/heavy-landing',name:'무거운 착지',length:48,seeds:[14,17,5,53,1,11]};
const dirt={source:'explosions/dirt-explosion',name:'흙 폭발',length:108,seeds:[3,17,5,53,1,11]};
const spike={source:'nature/earth-spike',name:'대지 가시',length:102,seeds:[5,17,53,1,11,3]};
const quake={source:'nature/quake',name:'지진',length:93,seeds:[12,17,5,53,1,11]};
const effect=(from,layer,edition,noun,title,[first,last],parts,more)=>({...from,layer,edition,noun,title,spans:[[first,last]],parts,...more,tab:more.name??more.tab??from.name,hit:0,last,alone:noun+'만 · 단독 재료',
  kinds:{smoke:'extracted-'+from.source.split('/')[1]+'-'+layer,...more.together?{}:{whole:'pixelfx-'+from.source.replace('/','-')}}});
const stones=[slam,'rock','slam-stones','바위 조각','각지게 깨져 튀는 바위 조각',[0,80],{'튀는 동안':[0,20],'내려앉아 쌓일 때':[21,50],'묻힐 때':[51,80]}];
const cracks=[slam,'line','slam-cracks','균열','한가운데서 갈라지는 지면',[1,89],{'달아오른 동안':[1,20],'식은 뒤':[21,68],'닫힐 때':[69,89]}];
const landed=[landing,'line','landing-cracks','균열','발밑에서 갈라지는 지면',[1,43],{'착지 직후':[1,12],'먼지가 걷힐 때':[13,32],'닫힐 때':[33,43]}];
const clods=[dirt,'rock','crumbling-clods','흙덩이','부스러지며 떨어지는 흙덩이',[0,89],{'튀는 동안':[0,20],'떨어져 무너질 때':[21,45],'가라앉을 때':[46,89]}];
const rubble=[spike,'draw-rock','spike-rubble','바위 파편','면이 보이는 바위 파편',[11,96],{'솟을 때':[11,30],'서 있는 동안':[31,50],'무너질 때':[51,96]}];
const slabs=[quake,'draw-rock','heaved-slabs','땅 조각','제각각 솟아 기운 땅 조각',[2,82],{'흔들리는 동안':[2,35],'솟아 있는 동안':[36,65],'가라앉을 때':[66,82]}];
const spent={slam:[0,3,6,12,18,27,36,45,60,75],landing:[1,3,6,12,18,24,30,36,42],dirt:[3,6,12,18,27,36,45,60,75,84],spike:[12,15,18,27,42,57,60,66,72,84,93],quake:[3,9,18,27,36,48,60,69,75,81]};
export const effects={
  stones:effect(...stones,{tab:'지면 강타 · 바위 조각',first:18,shown:spent.slam}),
  cracks:effect(...cracks,{confirmed:true,tab:'지면 강타 · 균열',first:27,shown:[1,3,6,12,18,27,36,45,60,75,84]}),
  landing:effect(...landed,{confirmed:true,first:24,shown:spent.landing}),
  clods:effect(...clods,{first:12,shown:spent.dirt}),
  rubble:effect(...rubble,{first:60,shown:spent.spike}),
  slabs:effect(...slabs,{first:27,shown:spent.quake}),
  // Beside the dust that is confirmed there, and in the ground slam beside the confirmed cracks as well.
  // `base` says what is on both sides.
  slam:effect(...stones,{name:'지면 강타 · 확정된 먼지와',first:18,shown:spent.slam,together:'rolling-front',beside:[{layer:'sim-smoke',edition:'rolling-front'},{layer:'line',edition:'slam-cracks'}],base:'확정된 먼지와 균열'}),
  landed:effect(...landed,{name:'무거운 착지 · 확정된 먼지와',confirmed:true,first:24,shown:spent.landing,together:'stamped-dust',beside:[{layer:'sim-dust',edition:'stamped-dust'}],base:'확정된 먼지'}),
  blast:effect(...clods,{name:'흙 폭발 · 확정된 먼지와',first:12,shown:spent.dirt,together:'rising-dirt-landing',beside:[{layer:'sim-smoke',edition:'rising-dirt'},{layer:'sim-dust',edition:'landing-dust'}],base:'확정된 먼지'}),
  pierced:effect(...rubble,{name:'대지 가시 · 확정된 먼지와',first:60,shown:spent.spike,together:'breach-dust',beside:[{layer:'sim-smoke',edition:'breach-dust'}],base:'확정된 먼지'}),
  rift:effect(...slabs,{name:'지진 · 확정된 먼지와',first:27,shown:spent.quake,together:'rift-dust',beside:[{layer:'sim-smoke',edition:'rift-dust'}],base:'확정된 먼지'})
};
const own=smokeDrawings(effects,()=>0);
export const {layerId,cue:earthCue}=own;
// In the editor the original of these layers starts with a correction that fills gaps of one cell, and
// the complete effects have none. So where the whole is the complete effect the layers have none here
// either, and where it is a file of layers they have what the editor gives them: what a page shows,
// counts and puts into its file is the same.
export const earthBundle=(name,seed,form='original')=>{
  const all=own.bundle(name,seed,form==='candidate'?form:'original');
  const layers=effects[name].kinds.whole?all.layers.map(({quality,...layer})=>layer):all.layers;
  return {...all,layers:layers.filter(l=>form!=='hidden'||l.id!==layerId(name))};
};
// All layers as a work file, with the corrections with which the editor starts them.
export function layersDocument(name,seed,form){
  const {document}=placeMaterialBundle(createLayerDocument(),earthBundle(name,seed,form),{type:'new'});
  return {...document,seed};
}
export function earthDrawing(name,kind,seed,form='original'){
  if(kind==='whole'&&!effects[name].kinds.whole){
    const {recipe,scenario}=compileGuidedDocument(layersDocument(name,seed,form)),show=prepareRecipePreview(recipe),{x,y}=scenario.events[0].event;
    return {x,y,at:0,read:n=>show(scenario.id,n/30,{...recipe.preview,planesOnly:true,includeFrame:true}).frame};
  }
  if(form!=='hidden')return own.drawing(name,kind,seed,form);
  const base=own.drawing(name,kind,seed,'original');
  if(kind==='smoke')return {...base,read:n=>{const {w,h}=base.read(n);return {w,h,color:new Uint32Array(w*h),light:new Uint32Array(w*h)};}};
  // The picture of the complete effect, and wherever its layers without this one are another cell
  // than all of them together, that cell. No file holds this, so the page offers none of it.
  const full=createBundlePlayer(earthBundle(name,seed)),left=createBundlePlayer(earthBundle(name,seed,'hidden'));
  return {...base,read:n=>{
    const f=base.read(n),out={w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()},a=full.render(n),b=left.render(n);
    for(let v=0,i=0;v<b.h;v++)for(let u=0;u<b.w;u++,i++){
      const x=u+b.ox+base.x,y=v+b.oy+base.y;
      if(x<0||y<0||x>=f.w||y>=f.h)continue;
      for(const key of ['color','light'])if(a[key][i]!==b[key][i])out[key][y*f.w+x]=b[key][i];
    }
    return out;
  }};
}
// The name under which the checks of all these pages look for it.
export {earthDrawing as impactDrawing};

// `f` of the drawing `d` on a frame of the size of `to`, with the effect where `at` has it.
function placed(d,f,at,to){
  const out={w:to.w,h:to.h,color:new Uint32Array(to.w*to.h),light:new Uint32Array(to.w*to.h)};
  for(let y=0;y<f.h;y++)for(let x=0;x<f.w;x++){
    const u=x-d.x+at.x,v=y-d.y+at.y;
    if(u>=0&&v>=0&&u<to.w&&v<to.h)for(const key of ['color','light'])out[key][v*to.w+u]=f[key][y*f.w+x];
  }
  return out;
}
// The whole effect as its layers draw it, and the same without the one that is new. Drawn in one run
// the layers keep the order in which the effect draws, and there the pieces of one can lie between
// those of another. A file of layers has one over the other. So where the whole is such a file, both
// are the pictures of the file that the page shows, or the numbers would be those of another picture.
export function around(name,seed,form){
  if(!effects[name].kinds.whole){
    const full=earthDrawing(name,'whole',seed,form),left=earthDrawing(name,'whole',seed,'hidden');
    return n=>{const whole=full.read(n);return {whole,rest:placed(left,left.read(n),full,whole)};};
  }
  const all=earthBundle(name,seed,form),full=createBundlePlayer(all),left=createBundlePlayer({...all,layers:all.layers.filter(l=>l.id!==layerId(name))});
  return n=>({whole:full.render(n),rest:left.render(n)});
}
const plain=f=>({...f,light:new Uint32Array(f.light.length)});
// What the page and the measurements count: the layer on its own, and what of it can be told from
// the picture behind it in the whole effect, with the light and without.
export const counts=counted;
export const told=({whole,rest})=>({dark:seen(whole,'dark',rest),bright:seen(whole,'bright',rest),darkOff:seen(plain(whole),'dark',plain(rest)),brightOff:seen(plain(whole),'bright',plain(rest))});
// How many cells change from one frame to the next by so much that the eye can follow it.
export function moved(f,before,back='dark',by=48){
  const a=picture(plain(f),back),b=picture(plain(before),back);
  let n=0;
  for(let i=0;i<a.length;i+=4)n+=[0,1,2].some(k=>Math.abs(a[i+k]-b[i+k])>=by);
  return n;
}
