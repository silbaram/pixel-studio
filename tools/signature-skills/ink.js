import {clamp,dice,mix,smooth} from '../remake-1/relief-forge.js'
import {FIRE,slow,toss} from '../remake-64/style-a.js'
import {skeleton} from '../../upstream/src/core/rig.js'
export const W=832,H=576,X=188,Y=476
export const warm=[255,103,18], cold=[33,161,255], electric=[70,110,255]

// Import only the requested drawing, with both passes still separate.
export function stamp(d,source,n,shift=0){
  const [ox,oy]=d.base.meta.origin
  const pair=source(n,d.seed)
  for(const side of ['back','front']){
    const f=pair[side],dst=d[side],left=X-2*ox+shift,skip=Math.max(0,-left)
    for(let j=0;j<f.h;j++){
      const i=(Y-2*oy+j)*W+left+skip
      dst.color.set(f.color.subarray(j*f.w+skip,(j+1)*f.w),i)
      if(side==='front')dst.light.set(f.light.subarray(j*f.w+skip,(j+1)*f.w),i)
    }
  }
}
export function hand(p){
  const [x,y]=skeleton(p).joints.handN
  return [X+2*(x+Math.round(p.x??0)),Y+2*(y+Math.round(p.y??0))]
}
export function spike(d,f,x,y,a,length,width,palette,k=1){
  const c=Math.cos(a),s=Math.sin(a)
  const at=(u,v)=>[x+c*u-s*v,y+s*u+c*v]
  const edge=at(length*.18,0)
  const base=at(-width,0),tip=at(length,0)
  for(const sign of [-1,1]){
    const p=at(length*.14,sign*width)
    d.poly(f,[base,p,tip,edge],()=>palette[sign>0?4:6],k)
  }
  d.trail(f,x,y,...tip,k,t=>palette[t<.66?7:5],width*.58)
}
// Outgoing strokes fade along their travel. No expanding circular overlay.
export function splinters(d,h,x,y,angle,spread,palette,reach,count,salt,gravity=0){
  if(h<0||h>15)return
  const q=dice(d.seed,salt)
  for(let i=0;i<count;i++){
    const a=angle+q.in(-spread,spread),v=reach*q.in(.4,1),life=q.in(6,15)
    const width=q.in(1,4.5),delay=i%4===0?1:0,b=h-delay
    if(b<0||b>life)continue
    const t=slow(b,.19)*.21,px=x+Math.cos(a)*t*v,py=y+Math.sin(a)*t*v+gravity*b*b
    if(py>=Y-3)continue
    const len=Math.min(v*.34*Math.exp(-b*.16),Math.sin(a)>0?(Y-3-py)/Math.sin(a):v)
    if(len>1)spike(d,d.front,px,py,a,len,width*(1-b/life),palette,1-smooth(.5,1,b/life))
  }
}
export function brands(d,h,x,base,count){
  if(h<0||h>54)return
  const q=dice(d.seed,110)
  for(let i=0;i<count;i++){
    const speed=q.in(2,7),up=q.in(-2,10),life=q.in(32,54),r=q.in(2,5)
    const b=h-i%5
    if(b<0||b>=life)continue
    const at=t=>toss(speed,up,base,.84,.16,t)
    const [u,v,z]=at(b),[u0,v0]=at(Math.max(0,b-1.6))
    const x0=x+u,k=clamp((life-b)/12)
    if(!z)d.trail(d.front,x0,Y-v,x+u0,Y-v0,k,s=>FIRE[Math.round(mix(7,2,s))],r*.78)
    else d.flame(d.back,x0,Y-1,(2+2*r+2*Math.sin(i+b))*k,r*.7,i+b*.41,.88,k)
  }
}
