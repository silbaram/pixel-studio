import {clamp,dice,smooth} from '../remake-1/relief-forge.js'
import {ramp} from '../remake-2/quiet-ink.js'
import {FIRE,SOOT,soft,split,piece,toss} from '../remake-64/style-a.js'
import {halves as tempered} from '../remake-66/fireball-throw-tone.js'
import {halves as collapse} from '../remake-65/meteor-call-a2.js'
import {Y,warm,stamp,splinters,brands,spike} from './ink.js'

export function fire(d){
  const {x,h,front,wind,n,count}=d
  // Preserve the actual first nineteen drawings of the tempered impact.
  const t=n<wind?28*n/wind:h<0?29+(n-wind)*1.29:43+h+Math.max(0,h-18)*1.13
  d.poseAt(Math.round(t))
  stamp(d,tempered,Math.round(t))
  if(h<0)return
  const y=Y-46
  if(h<2){
    spike(d,front,x-15,y,-.09,85-30*h,7-2*h,FIRE)
    spike(d,front,x-15,y,Math.PI+.05,98-35*h,5-2*h,FIRE)
    d.halo(warm,x-14,y,49,.35)
  }
  splinters(d,h,x-12,y,-.36,.67,FIRE,170,count,735,.11)
  brands(d,h,x,46,Math.ceil(count*.55))
}

const basalt=ramp('#1f1728 #352134 #523444 #8e4540 #cc6033 #f6a343')
function molten(d,plane,x,y,r,turn,heat){
  // Rotate the same fractured surface as a unit. A hot seam only appears between faces.
  const q=dice(d.seed,121)
  const faces=Array.from({length:18},(_,i)=>{
    const a=i*2.4,b=.99*Math.sqrt(i/18)
    return [Math.cos(a)*b,Math.sin(a)*b,q.in(-1,1)]
  })
  const c=Math.cos(turn),s=Math.sin(turn)
  for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
    const u=(i*c-j*s)/r,v=(i*s+j*c)/r
    const edge=Math.hypot(u,v)+soft(4*u,4*v)*.085
    if(edge>.99||y+j>Y+3)continue
    let a=10,b=10,facet=0
    for(const [m,l,t] of faces){
      const dist=(m-u)**2+(l-v)**2
      if(dist<a){b=a;a=dist;facet=t-.8*(m*c+l*s)-.48*(l*c-m*s)}
      else if(dist<b)b=dist
    }
    const crack=b-a,glow=soft(u*5+2,v*5-7)
    let col=basalt[clamp(Math.round(1.5+facet*1.35+edge),0,5)]
    if(crack<.041 && glow>-.42)col=FIRE[clamp(Math.round(5.6-98*crack+2*glow-2*(1-heat)),1,7)]
    if(edge>.88)col=FIRE[edge>.955?6:edge>.92?4:2]
    d.put(plane,x+i,y+j,col)
  }
}

// The approved back pass contains its own long trail. Isolate the ground by
// feathering out the old airborne soot on the approach side only. Keep the
// crater, low dust, rising plume, hot rays and the entire front/light passes.
function groundImpact(d,x){
  const sourceFrame=62+Math.round(d.h+Math.max(0,d.h-16)*.35)
  stamp(d,collapse,sourceFrame,x-d.x)
  const {color,w}=d.back
  for(let y=0;y<Y-48;y++){
    const fade=smooth(48,98,Y-y)
    for(let i=0;i<x-34;i++){
      const index=y*w+i,c=color[index]
      if(!c||(c&255)>(c>>>8&255)+22)continue
      const k=1-fade*smooth(34,74,x-i)
      const alpha=Math.round((c>>>24)*k)
      color[index]=alpha?(c&0xffffff)|(alpha<<24):0
    }
  }
}
const fall=t=>t*(.28+.72*t**4)
const travelX=304,travelY=298
function wake(d,x){
  const q=dice(d.seed,1012),clouds=[]
  // Sample the same curve at emission time, then let each curl rise, roll
  // and break up on its own clock, uninterrupted by the ground impact.
  for(let j=0;j<27;j++){
    const t=.2+j*.8/27,age=d.h+20*(1-t)
    if(age<=0)break
    const u=fall(t),side=q.in(-11,11),life=q.in(10,16),size=q.in(10,21)
    const v=age/life,spin=j%2?1:-1
    if(v>=1)continue
    clouds.push({
      x:x-travelX*(1-u)+side+age*.46,y:Y-41-travelY*(1-u)-side-age*.84,
      r:size*(.56+.6*smooth(0,8,age)),turn:side+spin*age*.11,key:j+side,spin,
      a:.62*smooth(0,2,age)*(1-v*.54),gone:smooth(.22,1,v)
    })
  }
  d.curls(clouds,{tones:SOOT,low:Y-8})
}

export function meteor(d){
  const {h,n,wind,front,back,count}=d
  const x=d.x-28
  d.poseAt(h<0?(n<wind?n/wind*43:46+(n-wind)*.75):62+h*1.29)
  if(h>=0)groundImpact(d,x)
  if(h<16)wake(d,x)
  if(h<3){
    const t=clamp(1+h/20),u=fall(t)
    const px=x-travelX*(1-u)+Math.max(0,h)*5,py=Y-41-travelY*(1-u)+Math.max(0,h)*16
    const r=Math.round((40+5*t)*smooth(-5,4,n-wind)*(1-.21*Math.max(0,h)))
    if(r<2)return
    d.halo(warm,px,py,r*2.7,.64)
    if(h<=0)d.comet(back,px,py,r*1.08,h===0?118:18+u*136,-.714,-.7,h*8,false)
    if(h<0){
      const q=dice(d.seed,823)
      for(let i=0;i<22;i++){
        const off=q.in(-1,1)*r*1.3,b=(q()+(h+25)*.063)%1
        const dist=b*(26+139*u)
        const a=px-.714*dist+off,l=py-.7*dist-off
        d.trail(back,a,l,a-16*t,l-16*t,1-b,k=>FIRE[5-Math.round(4*k)],3)
      }
    }
    molten(d,h<0?back:front,px,py,r,(h+36)*.083,1-.3*Math.max(h,0))
  }
  if(h<0)return
  const q=dice(d.seed,937)
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const crack=split(q,(side>0?0:Math.PI)+q.in(-.72,.72),q.in(100,191),.25)
      d.seam(back,crack,x,Y+3,.24,28,h+1.6,34,FIRE,basalt[0],basalt[3],1-smooth(50,86,h))
    }
    if(h<4)spike(d,front,x,Y-6,side>0?-.14:Math.PI+.14,128-h*19,8-h,FIRE,1-h*.23)
    for(let i=0;i<6;i++){
      const px=x+side*q.in(34,138),life=q.in(45,79),b=q.in(8,16)
      const k=smooth(2,10,h)*(1-smooth(life-23,life,h))
      if(k>0)d.flame(front,px,Y+1,k*b*(1.3+.45*Math.sin(h*.72+i)),b*.4,h*.42+i,.92,k)
    }
  }
  for(let i=0;i<count;i++){
    const large=i%3===0,sign=i%2?1:-1,b=h-q.in(0,large?4:1)
    const vx=sign*q.in(3,large?5.2:9),vy=q.in(7,large?15:10)
    const shape=piece(q,1.3,.86),r=q.in(4,large?12:5),spin=q.in(.1,.39)
    if(b<=0)continue
    const landing=(vy+Math.sqrt(vy*vy+6*1.08))/1.08
    const [dx,dy]=toss(vx,vy,3,1.08,.21,b),k=1-smooth(large?46:26,large?67:40,b)
    if(k>0)d.chunk(large?back:front,shape,x+dx,Y+2,r*k,spin*Math.min(b,landing),basalt,
      {land:Y+2-dy,rim:h<13?FIRE[5]:basalt[3],k})
  }
  if(h<14)d.halo(warm,x,Y-8,62,.62*(1-h/14),2.5)
}
