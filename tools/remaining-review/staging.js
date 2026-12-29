// Crops a frame and puts the stock figure and target into both sides of a comparison. Shared by the review renderers.
import { createFrame } from '../../upstream/src/core/fx.js';
import { stockActor } from '../../upstream/src/core/actor.js';
import { over } from '../remake-2/quiet-ink.js';
import {poseAt,posed,Target} from '../../upstream/src/core/act.js';
import {figure} from './figure.js';
import {poseOn} from './stance.js';

export function crop(f){
  let x0=f.w,y0=f.h,x1=-1,y1=-1;
  for(let y=0,k=0;y<f.h;y++)for(let x=0;x<f.w;x++,k++) {
    if(!(f.color[k]>>>24||f.light[k]&0xffffff))continue;
    if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
  }
  if(x1<0)return {x:0,y:0,w:1,h:1,color:new Uint32Array(1),light:new Uint32Array(1)};
  const w=x1-x0+1,h=y1-y0+1;
  const color=new Uint32Array(w*h),light=new Uint32Array(w*h);
  for(let y=0;y<h;y++){
    const k=(y+y0)*f.w+x0;
    color.set(f.color.subarray(k,k+w),y*w);light.set(f.light.subarray(k,k+w),y*w);
  }
  return {w,h,x:x0,y:y0,color,light};
}
// Place the same posed sprite and target on both sides of the comparison.
// The clocks follow the source artwork at 30 fps, without camera shake or hit stops.
// `look` picks who stands there: the grey figure unless 'new' is asked for. The adventurer is drawn when the body is placed, since
// the drawings have a finer grid than the originals; the target stays the same picture either way. Effects that carry the outline of
// the grey figure in themselves always get the grey figure.
export const outlined=item=>item.key==='hit-flash'||item.folder===51;
export function actors(a,n,look){
  const mod=a.module, [w,h]=mod.meta.size,[x,y]=mod.meta.origin;
  const body=createFrame(w,h), pixels=body.color;
  if(outlined(a.item)){
    const b=stockActor(2);
    for(let j=0;j<b.h;j++)for(let i=0;i<b.w;i++){
      const c=b.pixels[j*b.w+i];
      if(c)pixels[(y+b.y+j)*w+x+b.x+i]=c;
    }
    return body;
  }
  const t=n/30, {poses,target,hits=[]}=mod.act;
  if(target){
    const dummy=new Target(target.x,a.seed+4);
    for(let k=0;k<=n;k++){
      for(const hit of hits)if(hit.target!==false&&Math.ceil(30*hit.t-1e-8)===k)dummy.hit(hit);
      if(k)dummy.step(1/30);
    }
    dummy.draw(pixels,w,h,x,y,false);
    dummy.drawStraw(pixels,w,h,x,y,false);
  }
  const q=poseAt(poses,t),ox=x+Math.round(q.x??0),oy=y+Math.round(q.y??0);
  if(look==='new'){
    const pose=poseOn(poses,t,a.item.frames/30);
    body.person=scale=>({...figure(pose,scale),ox,oy});
    return body;
  }
  const actor=posed(q);
  for(let i=0;i<actor.n;i++){
    const px=ox+actor.xs[i],py=oy+actor.ys[i];
    if(px>=0&&px<w&&py>=0&&py<h)pixels[py*w+px]=actor.color[i];
  }
  return body;
}
export function placeActor(dest,source,scale){
  for(let j=0;j<source.h;j++)for(let i=0;i<source.w;i++){
    const c=source.color[j*source.w+i];
    if(!c)continue;
    const at=j*scale*dest.w+i*scale;
    dest.color[at]=c;
    if(scale===2)dest.color[at+1]=dest.color[at+dest.w]=dest.color[at+dest.w+1]=c;
  }
  if(!source.person)return;
  const {n,xs,ys,color,ox,oy}=source.person(scale);
  for(let i=0;i<n;i++){
    const x=ox*scale+xs[i],y=oy*scale+ys[i];
    if(x>=0&&x<dest.w&&y>=0&&y<dest.h)dest.color[y*dest.w+x]=color[i];
  }
}
export function preview(a,n,body){
  if(!body)return a.render(n,a.seed);
  const {back,front}=a.halves?a.halves(n,a.seed):{front:a.render(n,a.seed)};
  const layer=back??createFrame(front.w,front.h);
  placeActor(layer,body,2);
  for(let i=0;i<front.color.length;i++){
    const c=front.color[i];
    if(c)over(layer.color,i,(c|0xff000000)>>>0,(c>>>24)/255);
  }
  layer.light=front.light;
  return layer;
}
