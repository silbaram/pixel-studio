import {flameBody,flameTrail} from '../style-lab/shapes.js';
import {burst,clamp,ring,ray,smooth,tau} from './brush.js';
import {fps} from './sequence.js';

// Grow the length of the stage 4 flame without changing its clock.
// Only the longitudinal coordinates of the stream and embers are shortened.
function ignite(g,growth){
  if(growth===1)return g;
  return {...g,
    fill:(l,t,r,b,at)=>g.fill(l*growth,t,r,b,(x,y)=>at(x/growth,y)),
    dot:(x,y,...args)=>g.dot(x*growth,y,...args),
    line:(x,y,x1,y1,...args)=>g.line(x*growth,y,x1*growth,y1,...args)};
}

function flight(g,body){
  const f=Math.round(body.age*fps);
  const phase=tau*(f%36)/36;
  const growth=.12+.88*smooth(f/12);
  flameTrail(ignite(g,growth),phase,g.fine,g.rand);
  flameBody(g,phase,g.fine,g.rand);
  // Bridge the dark rim at the joint with a tapering hot seam.
  const {mid,lit,hot,spark}=g.roles;
  const length=38*growth;
  g.poly([[-length,0],[-13,-5],[1,0],[-13,5]],mid);
  g.poly([[-length+2,0],[-12,-3],[2,0],[-12,3]],lit);
  g.line(-length+3,0,0,0,hot);
  if(g.fine)g.line(-17,0,3,0,spark);
  g.glow(0,0,31,.7);
  if(f<6){
    const r=[15,29,34,25,17,10][f];
    burst(g,-5,0,r,.1);
    if(g.fine)ring(g,-6,0,r*.63,r*.94,1-f/7,0,.48);
    else for(let i=0;i<4;i++)g.star(-5+r*.57*(i%2?-1:1),r*.6*(i<2?-1:1),2);
  }
}

// Layered puffs. Each lobe is lit from above-left and occludes the one
// behind it. Smaller front lobes curl across the shadow as the mass rises.
export function puff(g,cx,cy,r,turn,warm,opacity,surface){
  if(r<1.5||opacity<=0)return;
  const span=Math.ceil(r*1.38);
  const lobes=[[0,0,.94],[-.67,-.08,.55],[.42,-.52,.62],[.75,.25,.48]];
  for(let j=-span;j<=span;j+=g.step)for(let i=-span;i<=span;i+=g.step){
    const u=i/r,v=j/r,d=Math.hypot(u,v);
    // A single rounded lobe and an offset cap read better on the 2px grid.
    if(!g.fine){
      if(d>1)continue;
      const dx=u+.32+.12*Math.sin(turn),dy=v+.38;
      const role=d>.88?0:dx*dx+dy*dy<.21?5:d+.42*v+.23*u<.79?4:2;
      g.dot(cx+i,cy+j,(warm?8:1)+role,opacity);
      continue;
    }
    const twist=turn+Math.max(0,1-d)**2*5;
    const x=u*Math.cos(twist)-v*Math.sin(twist),y=u*Math.sin(twist)+v*Math.cos(twist);
    let depth=-1,shade=0;
    for(const [dx,dy,s] of lobes){
      const z=s*s-(x-dx)**2-(y-dy)**2;
      if(z<=0||z<depth)continue;
      depth=z;
      shade=(.29*Math.sqrt(z)-.42*(x-dx)-.83*(y-dy))/s-.2*v;
    }
    if(depth<0)continue;
    if(surface){
      surface(cx+i,cy+j,depth,shade,u,v);
      continue;
    }
    const rim=depth<.085&&v>-.48;
    const role=rim?0:shade<-.33?1:shade<.07?2:shade<.5?3:shade<.82?4:5;
    g.dot(cx+i,cy+j,(warm?8:1)+role,opacity);
  }
}

function cloud(g,f,warm,{lateLift=false,volume,ascent=1,opacityScale=1}={}){
  const end=warm?29:41;
  const t=f/end;
  const spread=smooth((f+1)/5);
  const lift=smooth((f+1)/(warm?29:40));
  const puffs=warm?[[0,-10,14],[-11,2,9],[10,0,10],[1,7,8]]:
    [[-5,-18,21],[15,-11,17],[-25,-4,14],[28,2,12],[-12,3,17],[7,6,16],[-30,8,10],[24,10,9]];
  const lobes=[];
  puffs.forEach(([x,y,size],i)=>{
    const age=clamp((t-.43-g.rand(i)*.23)/.4);
    const shrink=1-.82*smooth(age);
    const roll=warm?0:smooth((f-4)/12)*(1-smooth((f-20)/12));
    const r=size*(.32+.68*spread+.12*roll)*shrink;
    const cx=x*(.18+.82*spread)*(1+.53*lift)+Math.sin(t*5+i)*4*lift;
    // Delay only the vertical lift of the low lobes. Preserve their lifetime.
    const rise=lateLift&&y>0?smooth((f+1-5)/35):lift;
    const cy=(warm?-4:-3-9*spread)+y*(.16+.84*spread+roll*.65)-(warm?34:49)*rise*(.77+.34*g.rand(i,1))*ascent;
    const turn=(x<0?-1:1)*(.3+t*1.65)+g.rand(i,3)*.8;
    const opacity=opacityScale*(1-smooth(g.fine?age:age**4));
    if(volume)lobes.push({cx,cy,r,turn,opacity});
    else puff(g,cx,cy,r,turn,warm,opacity);
  });
  if(volume)volume(g,lobes);
}

export function sparks(g,f,sparkLength=1){
  const {base,mid,lit,hot}=g.roles;
  for(let i=0;i<(g.fine?29:9);i++){
    const a=tau*(i+g.rand(i,3)*.66)/(g.fine?13:9);
    const q=f/(17+g.rand(i,2)*15);
    if(q>=1)continue;
    const d=(28+g.rand(i,4)*32)*(1-(1-q)**5);
    const x=Math.cos(a)*d,y=Math.sin(a)*d*.78+q*q*17;
    const alpha=1-smooth((q-.56)/.44);
    const len=(g.fine&&i<10?17:6)*(1-q)**2;
    ray(g,x,y,a,len*sparkLength,len*.21,base,alpha);
    ray(g,x,y,a,len*.77*sparkLength,len*.12,lit,alpha);
    g.dot(x,y,q<.45?hot:mid,alpha);
    if(i%4===0&&q<.65)g.star(x,y,2,alpha);
  }
}

export function impactRing(g,f){
  if(f<14&&(g.fine||f>=4)){
    const r=15+41*(1-(1-f/14)**2);
    ring(g,0,0,r,r*.9,1-smooth((f-4)/10),.4,.32+f*.046);
  }
}

export function impactSmoke(g,f,opacityScale=1){
  if(f>=5&&opacityScale>0)cloud(g,f-5,true,{opacityScale});
}

export function impactFlash(g,f,compact){
  if(f<8){
    const r=(compact?[24,17,12,9,6,4,3,2]:[39,44,37,20,12,9,5,3])[f];
    burst(g,0,0,r,-.09);
  }
}

function impact(g,f,{compact,sparkLength=1,smokeOpacity=1,cloudInk=g,particles=sparks}){
  impactRing(g,f);
  impactSmoke(cloudInk,f,smokeOpacity);
  particles(g,f,sparkLength);
  impactFlash(g,f,compact);
}

export function fireball(g,state,options){
  if(state.body)flight(g,state.body);
  if(state.impact)impact(g,state.age,options);
}

export function smoke(g,{body,age:f},{lateLift=false,volume,ascent=1}={}){
  if(!body)return;
  if(f<14)ring(g,0,5,17+33*smooth(f/6),6,1-smooth(f/14),.3,.35);
  cloud(g,f,false,{lateLift,volume,ascent});
  for(let i=0;i<(g.fine?14:6);i++){
    const q=f/41,a=g.rand(i,3)*tau;
    const x=Math.cos(a)*(15+43*smooth(q*2)),y=-8-62*q*g.rand(i,1)*ascent;
    const r=(1+g.rand(i)*3)*(1-q*.4);
    if(q>.26&&q<.96)puff(g,x,y,r,q*4,false,smooth((q-.26)/.12)*(1-smooth((q-.8)/.16)));
  }
}
