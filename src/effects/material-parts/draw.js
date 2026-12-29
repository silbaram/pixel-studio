import {clearFrame} from '../../../upstream/src/core/fx.js';
import {paintFrame} from '../../core/composition.js';
import {createPart,createSplit,materialFrame,materialSources,splits} from './index.js';
import {getMaterial} from './catalog.js';
import {partRenderBounds} from './render-bounds.js';
import {besideVersion,enhance,qualityStyle,validateQuality} from './quality.js';
import {editionStyle,validateEdition} from './editions.js';

// A preview runs faster than the 30 frames a second of a material and asks for
// the same frame two or three times, and then for the next one. So keep the last
// frame of every layer and the simulation it came from, which only has to go on.
// Layers of one source with the same seed, palette and strike that also stand on
// the same frame come from one run, each with a buffer of its own. Nothing else is
// shared: everything the frame of a layer depends on is compared, so a changed
// setting never finds an old one, and a step back starts over.
// Newest last, and as many layers as a recipe has bindings: with fewer, a work of
// many layers would never find its own.
const runs=[],kept=32,alone=new Set();
const lengths=new Map(materialSources.map(({id,meta})=>[id,Math.ceil(meta.fps*meta.duration-1e-9)]));

// Which picture of a layer this is. It only changes 30 times a second, at other
// speeds in proportion.
export const materialSample=(t,{speed})=>Math.floor(t*30*speed+1e-8);

// Share the library's native simulation and coordinate system, including
// dither thresholds. A seek must give the same result after a reverse scrub.
export function drawMaterial(p,t,ctx){
  const {settings:s,source,key,first,count}=ctx.params;
  if(!Number.isInteger(first)||first<0||!Number.isInteger(count)||count<1||first+count>(lengths.get(source)??0))
    throw Error('Invalid material frame range');
  const sample=materialSample(t,s);
  if(ctx.blank)ctx.bounds=null;
  if(!s.repeat&&sample>=count)return;
  const frame=first+sample%count;
  // A trimmed layer strikes again on every repeat. The whole clock repeats
  // one loop, exactly as the complete effect does.
  const strike=s.timing==='active'?Math.floor(sample/count):0;
  const layer=picture(source,key,frame,strike,s);
  // Where the picture is spares the caller a look at every cell. Moved or faded it
  // has to look for itself.
  const copied=paintFrame(p,layer.buffer,ctx.blank);
  if(ctx.blank)ctx.bounds=copied?layer.bounds:undefined;
}

function picture(source,key,frame,strike,s){
  const part=getMaterial(source+'#'+key),bounds=partRenderBounds(part,s.margin);
  const together=splits(source)&&!alone.has(source),own=JSON.stringify(s);
  const clock=JSON.stringify([source,s.seed,s.palette,strike,...(together?[bounds.size,bounds.origin]:[key,own])]);
  let run,before;
  for(const r of runs)if(r.clock===clock){
    const known=r.layers.get(key);
    // Only where a run stands can a layer come in. Another one of the same part cannot.
    if(known?known.own!==own:r.at!==frame)continue;
    if(r.at>frame)before=r;
    else if(!run||r.at>run.at)run=r;
  }
  if(run)runs.splice(runs.indexOf(run),1);
  else{
    run={clock,at:0,layers:new Map(),player:null};
    // After a step back its neighbours follow, so draw them along.
    if(before)for(const [key,{part,s,own}] of before.layers)run.layers.set(key,layerOf(part,s,own,strike));
  }
  if(!run.layers.has(key))run.layers.set(key,layerOf(part,s,own,strike));
  const layer=run.layers.get(key);
  run.player??=together?createSplit(source,{seed:s.seed,palette:s.palette}):
    createPart(source,key,{seed:s.seed,palette:s.palette,stylePass:layer.stylePass});
  if(run.at<frame){
    // Leave out what nobody asked for at the last frame.
    for(const [key,other] of run.layers)if(!other.asked&&other!==layer)run.layers.delete(key);
    for(;run.at<frame;run.at++)run.player.update(1/30);
    for(const other of run.layers.values())other.asked=other.drawn=false;
  }
  if(!layer.drawn&&!fill(run,together)){
    alone.add(source);
    return picture(source,key,frame,strike,s);
  }
  layer.asked=true;
  // A drawing that fails has left the list before.
  runs.push(run);
  let count=0;
  for(let i=runs.length-1;i>=0;i--){
    count+=runs[i].layers.size;
    if(count>kept&&i<runs.length-1){runs.splice(0,i+1);break;}
  }
  return layer;
}

function layerOf(part,s,own,strike){
  const {id,source}=part;
  const edition=Object.hasOwn(s,'edition')&&validateEdition(id,s.edition);
  const {quality}=besideVersion({id,edition,quality:Object.hasOwn(s,'quality')&&validateQuality(id,s.quality)});
  const stylePass=edition?editionStyle(source,[{id,edition}],s,strike):quality&&qualityStyle(source,[{id,quality}]);
  // The settings belong to one scene. Keep them as they were asked for. A grade goes over
  // the finished layer, so one with a version keeps it, as in a bundle.
  return {part,s:JSON.parse(own),own,stylePass:stylePass||undefined,quality:(edition||!stylePass)&&quality,asked:false,drawn:false,
    buffer:materialFrame(source,partRenderBounds(part,s.margin))};
}
function fill(run,together){
  const open=new Map([...run.layers].filter(([,layer])=>!layer.drawn)),[first]=open.values();
  for(const {buffer} of open.values())clearFrame(buffer);
  if(!together)run.player.draw(first.buffer);
  else if(!run.player.draw(first.buffer,open))return false;
  for(const layer of open.values()){
    if(layer.quality)enhance(layer.buffer,layer.part,run.at,layer.quality);
    tint(layer.buffer,layer.s);
    layer.bounds=settle(layer.buffer);
    layer.drawn=true;
  }
  return true;
}

// As paintFrame leaves a frame: no colour without opacity, and every light opaque.
// Returns where the picture is, as inspectFrame finds it, or null for none.
function settle({w,h,color,light}){
  let left=w,top=h,right=-1,bottom=-1;
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
    const c=color[i],l=light[i];
    if(!(c|l))continue;
    if(l)light[i]=0xff000000|l;
    if(!(c>>>24)){
      color[i]=0;
      if(!(l&0xffffff))continue;
    }
    if(x<left)left=x;
    if(x>right)right=x;
    if(y<top)top=y;
    bottom=y;
  }
  return right<0?null:{x:left,y:top,width:right-left+1,height:bottom-top+1};
}
function tint(buffer,s){
  // Some passes use hard-coded colors or only additive light. Tint both
  // planes after the draw, leaving the default colors bit-exact.
  const rgb=parseInt(s.color.slice(1),16),tint=rgb!==0xffffff;
  if(!tint&&s.opacity===1)return;
  const red=rgb>>16,green=(rgb>>8)&255,blue=rgb&255;
  const shade=(v,k)=>{
    const a=v&255,b=(v>>8)&255,c=(v>>16)&255;
    const light=Math.max(a,b,c)/255;
    return Math.round((tint?red*light:a)*k)|(Math.round((tint?green*light:b)*k)<<8)|
      (Math.round((tint?blue*light:c)*k)<<16);
  };
  const {color,light}=buffer;
  for(let i=0;i<color.length;i++){
    if(color[i])color[i]=s.opacity?(Math.round((color[i]>>>24)*s.opacity)<<24)|shade(color[i],1):0;
    if(light[i])light[i]=s.opacity?(light[i]&0xff000000)|shade(light[i],s.opacity):0;
  }
}
