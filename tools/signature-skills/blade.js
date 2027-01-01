import {clamp,dice,mix,smooth} from '../remake-1/relief-forge.js'
import {ramp} from '../remake-2/quiet-ink.js'
import {lerpPose} from '../../upstream/src/core/act.js'
import {Y,hand,splinters,spike} from './ink.js'
const steel=ramp('#28264d #344170 #4664a0 #47a9ec #75d8ff #bdfaff #e4ffff #ffffff')
const gold=ramp('#67293a #a33932 #df561e #ff8b29 #ffbd4c #ffe886 #fffbc5 #ffffff')
const keys=[
  // frame, travel in actor units, hand x/y, blade angle, lean, crouch, lead foot, lift
  [-14,0,10,-19,-.7,1,2,5,0],
  [-7,10,-4,-31,-2.43,4,6,10,0],
  [-4,42,3,-38,-1.96,5,3,9,-3],
  [-2,59,12,-39,-1.3,6,3,12,-1],
  [-1,68,19,-32,-.84,6,3,10,0],
  [0,78,20,-22,-.09,6,4,11,0],
  [2,79,16,-14,.54,5,6,10,0],
  [5,73,9,-13,.45,2,7,13,0],
  [7,73,12,-15,.55,5,5,12,0],
  [8,80,19,-20,-.21,6,4,10,0],
  [10,81,14,-35,-1.36,4,1,9,0],
  [14,78,2,-40,-2.18,0,2,11,0],
  [20,76,-1,-41,-2.29,-2,3,10,0],
  [22,77,8,-42,-1.7,2,1,10,-2],
  [23,79,15,-36,-1.12,4,2,12,-1],
  [24,82,20,-22,-.15,6,5,11,0],
  [26,84,16,-14,.55,7,8,10,0],
  [34,84,16,-14,.55,7,8,10,0],
  [45,80,13,-19,-.56,2,4,8,0],
  [56,78,9,-18,-.78,1,2,6,0]
].map(([t,x,fx,fy,sa,lean,crouch,ffx,y])=>[t,{x,y,fx,fy,sa,lean,crouch,ffx,fbx:-10,weapon:'sword',
  two:t>=14&&t<45,bx:-7,by:-18,turn:.26}])
function stance(t){
  const i=keys.findIndex(([at])=>at>t)
  if(i===0)return keys[0][1]
  if(i<0)return keys.at(-1)[1]
  const [a,p]=keys[i-1],[b,q]=keys[i]
  return lerpPose(p,q,(t-a)/(b-a))
}
function edge(t,r){
  const p=stance(t),[x,y]=hand(p)
  return [x+Math.cos(p.sa)*r,y+Math.sin(p.sa)*r]
}
export function slash(d){
  const {h,x,n,wind,front,back}=d
  const t=n<wind?-14+n/wind*9:h
  d.pose=stance(t)
  const q=dice(d.seed,611)
  if(t>=-8&&t<3)for(let i=0;i<13;i++){
    const at=q.in(-8,-2),b=t-at
    if(b<0)continue
    const a=hand(stance(at))[0]-44-b*q.in(1,5)
    d.trail(back,a,Y-2-b,a-q.in(6,33),Y-2-b*.6,clamp(1-b/9),u=>steel[3-Math.round(u*2)],2)
  }
  if(h>=14&&h<23){
    const [px,py]=edge(t,50)
    d.glint(front,px,py,4+(h-14)*1.7,gold[7],gold[4])
    d.halo([255,159,52],px,py,32,.56)
  }
  for(const hit of [0,8,24]){
    const b=t-hit,heavy=hit===24,pal=heavy?gold:steel
    if(b< -2||b>15)continue
    const life=heavy?7:4
    if(b<life){
      const k=1-smooth(1,life,b),span=Math.min(b+3,heavy?4.6:3.1)
      // For each radial band, both endpoints come from the actual hilt and sword angle.
      for(const [low,high,ink,opacity] of [[8,49,2,.56],[25,49,3,.95],[35,50,4,1],[44,51,6,1],[48,51,7,1],[54,56,5,.85]]){
        const point=(u,r)=>edge(t-u*span,mix(r,48,u*u))
        const pts=[]
        for(let j=0;j<=36;j++)pts.push(point(j/36,low))
        for(let j=36;j>=0;j--)pts.push(point(j/36,high))
        d.poly(back,pts,()=>pal[ink],opacity*k)
      }
      const [tx,ty]=edge(t,49)
      d.halo(heavy?[255,140,25]:[54,157,255],tx,ty,heavy?63:35,k*.6)
      d.trail(front,tx,ty,...edge(t,10),k,u=>pal[u<.6?7:5],3)
    }
    const angle=hit===8?-1.02:.91,cy=Y-49
    if(b>=0&&b<(heavy?5:3)){
      const k=1-b/(heavy?5:3)
      for(const dir of [0,Math.PI]){
        const a=angle+dir
        spike(d,front,x-6,cy,a,(dir?(heavy?123:62):56)*k,heavy?9:4,pal,k)
      }
      d.glint(front,x-6,cy,k*(heavy?29:15),pal[7],pal[4])
    }
    splinters(d,b,x-4,cy,hit===8?-.95:-.2,.98,pal,heavy?158:74,heavy?d.count:Math.ceil(d.count*.5),232+hit,.19)
    if(heavy&&b>=2&&b<12){
      for(let i=0;i<9;i++){
        const a=q.in(-1.17,.14),r=q.in(23,102),k=1-smooth(5,12,b)
        d.glint(front,x+Math.cos(a)*r,Y-40+Math.sin(a)*r+b,Math.max(0,Math.sin(i+b*.56))*9*k,pal[7],pal[4])
      }
    }
  }
}
