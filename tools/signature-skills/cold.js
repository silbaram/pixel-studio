import {clamp,dice,smooth} from '../remake-1/relief-forge.js'
import {ICE,VOLT,split,zig,piece,toss,slow} from '../remake-64/style-a.js'
import {halves as lance} from '../remake-64/ice-lance-throw-a.js'
import {Y,hand,stamp,cold,electric,splinters,spike} from './ink.js'

export function bolt(d){
  const {x,h,n,wind,front,back,count}=d
  d.poseAt(h<0?Math.min(22,n*22/wind):Math.min(89,23+1.45*h))
  const [hx,hy]=hand(d.pose),tip=Y-64
  const arc=(f,path,w,core,opts)=>{
    d.bolt(f,path,w,core,opts)
    if(core>.5)for(const [i,[px,py]] of path.entries()){
      const u=i/(path.length-1)
      if(i%2===0&&u<=(opts.to??1)&&u>=(opts.from??0))d.halo(electric,px,py,9+3*w,.28*opts.k)
    }
  }
  if(h<1){
    const k=smooth(0,wind,n)
    d.glint(front,hx,hy,3+10*k,VOLT[7],VOLT[4])
    d.halo(electric,hx,hy,36,.5*k)
    const q=dice(d.seed,Math.floor(n/2))
    for(let i=0;i<3;i++){
      const a=q.in(-3.1,-.1)
      d.bolt(front,zig(q,hx,hy,hx+Math.cos(a)*26*k,hy+Math.sin(a)*28*k,.18),1.5,1,{tip:0,k})
    }
  }
  if(h>=-9&&h<=7){
    const q=dice(d.seed,321),tx=x-109,ty=Y-353
    const path=zig(q,tx,ty,x,tip,.135,7)
    const power=h<0?smooth(-10,-3,h):1-smooth(0,8,h)
    const to=h<0?.05+.82*smooth(-5,0,h):1
    const lum=h>=0&&h<3
    d.glint(back,tx,ty,16*power,VOLT[7],VOLT[4])
    d.halo(electric,tx,ty,63,.56*power)
    for(let i=0;i<8;i++){
      const idx=4+i*6,[ax,ay]=path[idx]
      const side=i%2?1:-1
      const fork=zig(q,ax,ay,ax+side*q.in(29,93),ay+q.in(16,70),.16)
      if((h>=0||ay<Y-185)&&idx<to*(path.length-1))arc(back,fork,lum?3:1.5,lum?1:.4,{tip:.04,k:power})
    }
    arc(front,path,lum?(h===0?14:9):h<0?2:4,lum?1:h<0?.67:.32,{to,k:power,from:h>2?(h-2)/8:0})
    if(h>=0){
      d.halo(electric,x,tip,78,.92*power)
      d.glint(front,x,tip,33*power,VOLT[7],VOLT[4])
      splinters(d,h,x,tip,-.5,2.6,VOLT,95,count,708)
    }
  }
  // Follow the spring down the post, then fork at the actual foot. The
  // contact lasts four frames, independently of the later body current.
  const at=(u,v)=>[x+u+2*(Math.round(v*.4*Math.tan(d.dummy.theta))+d.shake),Y-v]
  if(h>=0&&h<4){
    const ground=dice(d.seed,181),[cx,cy]=at(0,1)
    const k=[1,.95,.61,.28][h]
    if(h<2)d.bolt(front,zig(ground,...at(-2,49),cx,cy,.075,4),2.1,1,{k,tip:.64})
    d.glint(front,cx,cy,8*k,VOLT[7],VOLT[5])
    d.halo(electric,cx,cy,14,.56*k,2.55)
    for(const side of [-1,1]){
      const fork=dice(d.seed,951+side),span=side*(side<0?47:56)
      const path=zig(fork,cx,cy,cx+span,cy-2,.07,4)
      const [ax,ay]=path[6]
      d.bolt(front,path,2.3,k>.5?1:.5,{k,tip:.1,to:h===0?.72:1})
      d.bolt(front,zig(fork,ax,ay,ax+side*11,cy-12,.12,3),1.6,1,{k,tip:0})
    }
  }
  if(h>=2&&h<39){
    const q=dice(d.seed,211+Math.floor(h/2)),k=1-smooth(10,39,h)
    for(let i=0;i<Math.ceil(3*k);i++){
      const z=93-27*i-q.in(0,12),sign=(i+Math.floor(h/2))%2?1:-1
      const a=at(sign*15,z),b=at(-sign*q.in(21,32),z-12),c=at(-sign*12,z-28)
      const path=zig(q,...a,...b,.22,4).concat(zig(q,...b,...c,.24,4).slice(1))
      arc(front,path,1+2*k,k>.44?1:.35,{k,tip:.34})
      if(i===0)d.glint(front,...a,6*k,VOLT[7],VOLT[4])
    }
  }
}

export function ice(d){
  const {x,h,n,wind,front,back,count}=d,y=Y-48
  const t=Math.round(n<wind?23*n/wind:h<0?24+n-wind:35+h)
  d.poseAt(t)
  if(h<0){stamp(d,lance,t);return}
  if(h<6){
    const px=x-59+h*26
    d.crystal(front,px,y,0,88-h*4,8-h*.7,{flash:clamp(1-h*.4),gleam:.8,k:1-smooth(2,6,h)})
    d.trail(back,px+34,y,x-170,y,.8*(1-h/6),s=>ICE[6-Math.floor(5*s)],6)
    if(h<3){
      for(const angle of [-2.1,-1.25,-.11,.8,2.9])spike(d,front,x-13,y,angle,angle===-.11?87:38,7-h*2,ICE)
      d.glint(front,x-12,y,26-6*h,ICE[7],ICE[5])
    }
    d.halo(cold,x-12,y,80,.93*(1-h/6))
  }
  const q=dice(d.seed,504)
  for(let i=0;i<count;i++){
    const a=q.in(-2.99,.37),v=q.in(10,32),len=q.in(10,38),b=h+.3-q.in(0,1.7)
    if(b<0||b>17)continue
    const u=slow(b,.15),px=x+v*Math.cos(a)*u,py=y+v*Math.sin(a)*u+.64*b*b
    const k=1-smooth(7,17,b)
    if(py>Y-2)continue
    d.crystal(front,px,py,a+.035*b,len*k,2.3*k,{k,key:i,low:Y,flash:clamp(1-b/3)})
  }
  // Frozen ridges spread along the floor and recede after the last pieces land.
  const frost=dice(d.seed,505)
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      const crack=split(frost,(side>0?0:Math.PI)+frost.in(-.8,.8),frost.in(80,167),.3)
      d.seam(back,crack,x,Y,.16,9,h-2,27,ICE,ICE[2],ICE[4],1-smooth(36,64,h))
    }
    for(let i=0;i<13;i++){
      const off=frost.in(21,128),b=h-off/8,k=smooth(0,6,b)*(1-smooth(25,52,b)),l=frost.in(7,33)
      d.crystal(back,x+side*off,Y-1,-1.57+side*frost.in(.08,1.15),l*k,4*k,{key:i,k,gleam:b/12,low:Y})
      if(k>0)d.halo(cold,x+side*(off+Math.min(20,b)),Y-4,14,.22*k,3)
    }
  }
  // Two thin banks of cold air drift out below the taller shards, behind the target.
  const mist=[]
  for(let i=0;i<20;i++){
    const b=h-frost.in(5,28),v=frost.in(1.7,4.5),r=frost.in(9,18)
    if(b<=0||b>38)continue
    mist.push({x:x+(i%2?1:-1)*(8+v*slow(b,.03)),y:Y-5-b*.28,r:r*smooth(0,6,b),
      flat:.42,spin:i%2?1:-1,turn:b*.08,key:i,gone:smooth(12,38,b),a:.33})
  }
  d.curls(mist,{tones:ICE.slice(1,7),low:Y})
  const roll=dice(d.seed,985)
  for(let i=0;i<9;i++){
    const p=piece(roll,roll.in(1.3,2),.77),speed=(i%3===0?-1:1)*roll.in(2.3,5.7)
    const vy=roll.in(5,12.6),b=h-roll.in(1,5),r=roll.in(5,10),spin=roll.in(-.32,.32)
    if(b<0)continue
    const k=1-smooth(39,58,b),G=.88
    const [dx,dy,z]=toss(speed,vy,48,G,.2,b),px=x+dx
    const landing=(vy+Math.sqrt(vy*vy+96*G))/G
    if(!k)continue
    d.chunk(i%2?front:back,p,px,Y,r*k,spin*Math.min(b,landing),ICE.slice(1,6),{rim:ICE[6],k,land:Y-dy})
    if(z&&b<landing+5){
      d.glint(front,x+speed*landing,Y-3,7-(b-landing),ICE[7],ICE[4])
      for(const dir of [-1,1])d.trail(front,px,Y-2,px+dir*(b-landing)*3,Y-5,.7,()=>ICE[5])
    }
  }
}
