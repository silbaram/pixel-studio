// Five that were not confirmed at their first look, three times beside each other: the original, the
// first drawing and one more that mends what the review of the first found. They are the dust and the
// cloud of the tornado, the clods of the dirt explosion, the head of the bolts and the wave of the
// magic circle. Two more pages put versions together: both of the tornado, and the clods with the
// dust that is confirmed there. No list offers any of the new ones, and the first ones stay as they were.
import {compileProject,renderProject} from '../../src/core/runtime.js';
import {setEdition} from '../../src/effects/material-parts/editions.js';
import {earthCalls} from '../../src/effects/material-parts/earth-forms.js';
import {magicCalls} from '../../src/effects/material-parts/magic-forms.js';
import {windCalls} from '../../src/effects/material-parts/wind-forms.js';
import {compileGuidedDocument} from '../../src/core/guided-authoring.js';
import {prepareRecipePreview} from '../../src/core/skill-recipe.js';
import {earthDrawing,effects as earth,layersDocument as earthLayers} from '../earth-batch-1/drawings.js';
import {counts as counted} from '../ice-second/drawings.js';
import {seen} from '../ice-batch-1/drawings.js';
import {picture,smokeDrawings} from '../impact-smoke/drawings.js';
import {effects as magic,magicDrawing} from '../magic-batch-1/drawings.js';
import {effects as wind,windDrawing} from '../wind-batch-1/drawings.js';
export {area,backs,edges,mass,picture,packed,reach} from '../impact-smoke/drawings.js';
export {lump,white} from '../ice-second/drawings.js';
export {seen};

export const forms=['original','first','candidate'];
export const called={original:'원본',first:'1차',candidate:'보완판'};
// Where the first drawing was looked at: its page there, and what draws it.
const before={wind:[wind,windDrawing],earth:[earth,earthDrawing],magic:[magic,magicDrawing]};
const second=(batch,name,edition,more)=>{
  const {whole,together,beside,base,...was}=before[batch][0][name];
  const {named=[],...rest}=more,shown=[...new Set([...was.shown,...named])].sort((a,b)=>a-b);
  return {...was,batch,edition,title:was.title+' 2차',earlier:{edition:was.edition,title:was.title},...rest,shown};
};
// The scenes that the review named come first, their frames are `named`, and the seeds on which each was weakest are among the buttons.
export const effects={
  dust:second('wind','dust','swept-skirt-2',{first:18,named:[18],seeds:[40,13,3,37,5,17,53,1],hides:'흙먼지에 가려진 칸'}),
  cloud:second('wind','cloud','coiled-cloud-2',{first:30,named:[30,41],seeds:[25,34,11,8,5,17,53,1],hides:'윗구름에 가려진 칸'}),
  // Both of the tornado: the complete effect with neither, with both first ones and with both new ones.
  twister:second('wind','twister','coiled-cloud-2',{first:18,named:[18,30,41],seeds:[40,25,34,13,5,17,53,1],together:'swept-skirt-2',beside:[{layer:'solid',edition:'swept-skirt-2'}],whole:{candidate:'swept-skirt-2-coiled-cloud-2'},hides:'두 재료에 가려진 칸'}),
  clods:second('earth','clods','crumbling-clods-2',{first:32,named:[28,32],seeds:[22,31,16,14,3,17,53,1]}),
  // Beside the two dusts that are confirmed there, which are the same on all three.
  blast:second('earth','blast','crumbling-clods-2',{first:32,named:[28,32],seeds:[22,31,16,14,3,17,53,1],together:'rising-dirt-landing',beside:earth.blast.beside,base:earth.blast.base}),
  bolt:second('magic','bolt','pointed-bolt-2',{first:16,named:[16,20],seeds:[9,39,12,28,3,17,53,1]}),
  surge:second('magic','surge','floor-surge-2',{first:47,named:[47],seeds:[1,46,6,17,5,53,11,3],steps:true})
};
const own=smokeDrawings(effects,()=>0),calls={...windCalls,...earthCalls,...magicCalls};
export const {layerId,cue:secondCue}=own;
// The layers of the page beside the confirmed dust: the file of the page before, and in it the version
// of the clods. No other layer is touched.
export function layersDocument(name,seed,form){
  const {edition,earlier}=effects[name],document=earthLayers(name,seed,form==='original'?form:'candidate');
  if(form==='candidate')for(const {options} of document.cues)if(options.edition===earlier.edition)setEdition(options,edition);
  return document;
}
const stacked=document=>{
  const {recipe,scenario}=compileGuidedDocument(document),show=prepareRecipePreview(recipe),{x,y}=scenario.events[0].event;
  return {x,y,at:0,read:n=>show(scenario.id,n/30,{...recipe.preview,planesOnly:true,includeFrame:true}).frame};
};
const layered=name=>!effects[name].kinds.whole;
// What a form draws is what its work file draws. The first one comes from the page on which it was
// looked at, so it is the same picture here and there.
export function secondDrawing(name,kind,seed,form='original'){
  const draw=before[effects[name].batch][1];
  if(form==='first')return draw(name,kind,seed,'candidate');
  if(kind==='whole'&&layered(name))return form==='original'?draw(name,kind,seed,form):stacked(layersDocument(name,seed,form));
  return own.drawing(name,kind,seed,form);
}
// The name under which the checks of all these pages look for it.
export {secondDrawing as impactDrawing};

// The complete effect with the calls of the layer passed over: its color and its light are missing and
// everything else is drawn as before, in the same order. Of the tornado with both, both are missing.
// Beside the confirmed dust the whole is a file of layers, and there the layer is left out of it. No
// picture of the page is this one. It is what the numbers of the whole are counted against.
export function hidden(name,seed){
  if(layered(name))return earthDrawing(name,'whole',seed,'hidden');
  const {source,beside=[]}=effects[name],base=own.drawing(name,'whole',seed,'original');
  const parts=[layerId(name),...beside.map(b=>source+'#'+b.layer)];
  const project={...base.project,source:parts.flatMap(part=>calls[part][2]).reduce((text,[from,to])=>{
    if(text.split(from).length!==2)throw Error('원본의 그리기 코드가 달라졌습니다.');
    return text.replace(from,()=>to.replaceAll('OFFER(','(()=>true)('));
  },base.project.source)},compiled=compileProject(project);
  return {...base,project,read:n=>renderProject(project,n/30,{compiled,planesOnly:true}).frame};
}
const copy=({w,h,color,light})=>({w,h,color:color.slice(),light:light.slice()}),plain=f=>({...f,light:new Uint32Array(f.light.length)});
// `f` of the drawing `d` on a frame of the size of `to`, with the effect where `at` has it.
function placed(d,f,at,to){
  if(d.x===at.x&&d.y===at.y&&f.w===to.w&&f.h===to.h)return f;
  const out={w:to.w,h:to.h,color:new Uint32Array(to.w*to.h),light:new Uint32Array(to.w*to.h)};
  for(let y=0;y<f.h;y++)for(let x=0;x<f.w;x++){
    const u=x-d.x+at.x,v=y-d.y+at.y;
    if(u>=0&&v>=0&&u<to.w&&v<to.h)for(const key of ['color','light'])out[key][v*to.w+u]=f[key][y*f.w+x];
  }
  return out;
}
// The picture of the whole that the page shows and the one without the layer, cell by cell at the same place.
export function around(name,seed,form){
  const full=secondDrawing(name,'whole',seed,form),left=hidden(name,seed);
  return n=>{const whole=copy(full.read(n));return {whole,rest:copy(placed(left,left.read(n),full,whole))};};
}
// What the page and the measurements count: the layer on its own, and what of it can be told from
// the picture behind it in the whole effect, with the light and without.
export const counts=counted;
export const told=({whole,rest})=>({dark:seen(whole,'dark',rest),bright:seen(whole,'bright',rest),darkOff:seen(plain(whole),'dark',plain(rest)),brightOff:seen(plain(whole),'bright',plain(rest))});
// The cells that another layer has drawn and that are another color under this one, by half of what
// can be told: so much of what stands behind it is hidden.
export function covered({whole,rest},by=24){
  const a=picture(plain(whole),'dark'),b=picture(plain(rest),'dark');
  return rest.color.reduce((n,v,i)=>n+(v>>>24>60&&[0,1,2].some(k=>Math.abs(a[i*4+k]-b[i*4+k])>=by)),0);
}
// The upright edges of three cells and more. Where a crest ends in one it looks like a step.
export function cliffs({w,h,color},least=3){
  const on=(x,y)=>x>=0&&x<w&&y<h&&color[y*w+x]>>>24>0;
  let n=0;
  for(const side of [-1,1])for(let x=0;x<w;x++)for(let y=0,run=0;y<=h;y++){
    if(on(x,y)&&!on(x+side,y))run++;
    else{n+=run>=least;run=0;}
  }
  return n;
}
// How many cells change from one frame to the next by so much that the eye can follow it.
export function moved(f,before,back='dark',by=48){
  const a=picture(plain(f),back),b=picture(plain(before),back);
  let n=0;
  for(let i=0;i<a.length;i+=4)n+=[0,1,2].some(k=>Math.abs(a[i+k]-b[i+k])>=by);
  return n;
}
