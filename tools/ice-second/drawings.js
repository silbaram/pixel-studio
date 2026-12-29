// The splinters of the ice spikes and the snow of the blizzard three times beside each other: the
// original, the drawing of the first bundle of ice, and one more that mends what the review of it
// found. The last one is confirmed. No list offers the first one, and it stays as it was.
import {createPart,materialSources} from '../../src/effects/material-parts/index.js';
import {getMaterial} from '../../src/effects/material-parts/catalog.js';
import {editionStyle} from '../../src/effects/material-parts/editions.js';
import {partRenderBounds} from '../../src/effects/material-parts/render-bounds.js';
import {clearFrame,createFrame} from '../../upstream/src/core/fx.js';
import {around as earlierAround,effects as earlier,iceBundle as earlierBundle,iceDrawing as earlierDrawing,layerId as earlierLayer,seen} from '../ice-batch-1/drawings.js';
import {mass,smokeDrawings} from '../impact-smoke/drawings.js';
import {createBundlePlayer} from '../../src/effects/material-parts/bundle.js';
export {area,backs,edges,mass,picture,packed,reach} from '../impact-smoke/drawings.js';
export {seen} from '../ice-batch-1/drawings.js';

export const forms=['original','first','candidate'];
export const called={original:'원본',first:'1차',candidate:'보완판'};
const second=(name,edition,title,noun,first,seeds,shown)=>{
  const was=earlier[name];
  return {...was,edition,title,noun,alone:noun+'만 · 단독 재료',confirmed:true,first,seeds,shown,earlier:{edition:was.edition,title:was.title}};
};
// The scenes the review names come first, and the seeds it says are weak.
export const effects={
  spikes:second('spikes','heaped-splinters','모로 서서 쌓이는 가시 부스러기','부스러기',61,[3,11,947,8069,5,17,53,1],[10,14,32,41,42,43,45,48,52,61,70]),
  blizzard:second('blizzard','swept-mist','바람에 감겨 흐르는 눈안개','도는 눈',24,[17,53,8069,3,5,1,11,44],[0,6,9,15,24,31,41,44,50,58,59])
};
const own=smokeDrawings(effects,()=>0);
export const {layerId,cue:iceCue,layersDocument}=own;
export const iceDrawing=(name,kind,seed,form='original')=>form==='first'?earlierDrawing(name,kind,seed,'candidate'):own.drawing(name,kind,seed,form);
export const iceBundle=(name,seed,form='original')=>form==='first'?earlierBundle(name,seed,'candidate'):own.bundle(name,seed,form);
// The name under which the checks of all these pages look for it.
export {iceDrawing as impactDrawing};

// The whole effect as its layers draw it, and the same without the one that is new.
export function around(name,seed,form){
  if(form!=='candidate')return earlierAround(name,seed,form==='first'?'candidate':form);
  const all=iceBundle(name,seed,form),full=createBundlePlayer(all),left=createBundlePlayer({...all,layers:all.layers.filter(l=>l.id!==layerId(name))});
  return n=>({whole:full.render(n),rest:left.render(n)});
}

// What a layer draws beyond the picture of its effect, which no screen and no sheet can show: the
// same layer on a canvas that is larger by `more` cells on every side, frame by frame from the
// start. The picture itself, its size and the place of the effect in it stay as they are.
export function outside(name,seed,form='original',more=80){
  const {source,length,layer}=effects[name],id=layerId(name),edition=form==='original'?undefined:form==='first'?effects[name].earlier.edition:effects[name].edition;
  const {size:[w,h],origin:[x,y]}=partRenderBounds(getMaterial(id)),{meta}=materialSources.find(s=>s.id===source);
  const fx=createPart(source,layer,{seed,stylePass:(edition&&editionStyle(source,[{id,edition}],{seed},0))||undefined}),f=createFrame(w+2*more,h+2*more,-x-more,-y-more),lost=[];
  for(let n=0;n<length;n++){
    clearFrame(f);
    fx.draw(f);
    fx.update(1/meta.fps);
    const cells=[];
    f.color.forEach((v,i)=>{
      const u=i%f.w-more,t=(i-i%f.w)/f.w-more;
      if(v>>>24&&(u<0||t<0||u>=w||t>=h))cells.push([u-x,t-y]);
    });
    lost.push(cells);
  }
  return lost;
}
// The cells that are close to white and nearly opaque. Many beside each other look like stone.
export const white=f=>f.color.reduce((n,v)=>n+(v>>>24>200&&Math.min(v&255,v>>>8&255,v>>>16&255)>200),0);
// The largest group of such cells that touch each other, corners included.
export function lump(f){
  const {w,h,color}=f,open=Uint8Array.from(color,v=>v>>>24>200&&Math.min(v&255,v>>>8&255,v>>>16&255)>200),stack=[];
  let most=0;
  for(let i=0;i<open.length;i++){
    if(!open[i])continue;
    let n=0;
    open[i]=0;stack.push(i);
    while(stack.length){
      const j=stack.pop(),x=j%w,y=(j-x)/w;
      n++;
      for(let v=Math.max(0,y-1);v<=Math.min(h-1,y+1);v++)for(let u=Math.max(0,x-1);u<=Math.min(w-1,x+1);u++)if(open[v*w+u]){open[v*w+u]=0;stack.push(v*w+u);}
    }
    most=Math.max(most,n);
  }
  return most;
}
// What the page and the measurements count of a layer on its own.
export const counts=f=>({cells:f.color.reduce((n,v)=>n+(v>>>24>0),0),mass:mass(f),white:white(f),lump:lump(f),dark:seen({...f,light:new Uint32Array(f.light.length)},'dark'),bright:seen({...f,light:new Uint32Array(f.light.length)},'bright')});
