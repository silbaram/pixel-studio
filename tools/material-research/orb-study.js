// Surface study only. Reuse the flight clock, trail history and glow from round 5-4.
import {cycle,scene,standalone} from './combinations/forms.js';
import {render,renderDrawing} from './combinations/render.js';
import {ease,fireInk,hash,noise} from './study-paint.js';
import {validSeed} from '../../src/core/seed.js';
import {drawFlowOrb} from './orb-flow.js';

const {sin,cos,round,sqrt,hypot,min,max,abs,PI}=Math;
const tau=2*PI;
const tones=t=>fireInk[max(0,min(8,round(t)))];
const rank=new Map(fireInk.map((color,i)=>[color>>>0,i]));

// Blend two passes of the same rising field. The first and last samples meet
// with the same velocity, without pausing or reversing at the loop boundary.
function heatField(seed,t){
  const sx=hash(seed,40)*255,sy=hash(seed,41)*255;
  const mix=ease(0,1,t);
  return (x,y,speed)=>{
    const v=y+sy+t*speed;
    return noise(x+sx,v)*(1-mix)+noise(x+sx,v-speed)*mix;
  };
}

function paint(frame,x,y,color){
  const i=y*frame.w+x;
  frame.color[i]=color;
  frame.light[i]=0;
}

export function drawOrbPair(part){
  const {seed,pivot,radius:r}=part;
  const body=renderDrawing(part,g=>g.glow(0,0,r*1.9,.72));
  const t=part.age%cycle/cycle,a=t*tau,heat=heatField(seed,t);
  const dx=1.3*cos(a),dy=.9*sin(2*a);
  for(let y=-r-2;y<=r+2;y++)for(let x=-r-2;x<=r+2;x++){
    const fine=heat(x*.42,y*.33,13),fold=heat(x*.17,y*.15,7);
    const edge=r-hypot(x,y)+1.6*fold+.9*fine;
    if(edge<0)continue;
    // Keep a round mass. The smaller folds travel through the hot centre and
    // break into darker pockets at the rim, leaving the centre at full heat.
    const d=hypot(x-dx+2.5*fold,y-dy+fine);
    const roll=heat(x*.22+.42*fold,y*.1+fine*.17,5);
    const core=9.5-d*.57+fine*.72;
    const value=8.6-d*.45+fold*2+roll*2.4+fine*.95;
    const tone=min(max(core,value),9.9-d*.36+fine*.85,edge*1.45+.35+max(0,-y/r));
    paint(body,x+pivot.x,y+pivot.y,tones(tone));
  }

  const surface={...body,color:body.color.slice(),light:body.light.slice()};
  // Six independent tongues rooted on the upper arc. Only the part outside
  // the body differs between the control and the surface.
  const flecks=[];
  for(let j=0;j<6;j++){
    const rand=k=>hash(seed,50+j*9+k);
    const root=(j-2.5)*4.65+rand(0)*1.6-.8;
    const base=-sqrt(r*r-root*root)+4;
    const phase=a*(2+j%3)+tau*rand(1);
    const cycleHeight=.5+.5*sin(phase);
    const height=6+(5+rand(2)*6)*cycleHeight;
    const width=2.45+rand(3)*1.55;
    const lean=sin(a+tau*rand(4))*1.8+root*.058;
    const curl=u=>root+lean*u+u*2.6*sin(a*2+rand(5)*tau+u*5);
    for(let y=round(base);y>base-height;y--){
      const u=(base-y)/height;
      const cx=curl(u);
      for(let x=round(cx)-5;x<=round(cx)+5;x++){
        const i=(y+pivot.y)*body.w+x+pivot.x;
        const grain=heat(x*.33,y*.35,12);
        const depth=width*(1-u*.88)-abs(x-cx)+grain*.95;
        if(depth<0)continue;
        const color=tones(1.1+depth*1.7+grain*.75-u*.8);
        if(rank.get(surface.color[i])>rank.get(color>>>0))continue;
        // The common part of the root warms the rim on both drawings.
        if(body.color[i])paint(body,x+pivot.x,y+pivot.y,color);
        paint(surface,x+pivot.x,y+pivot.y,color);
      }
    }
    // A few detached hot flecks, following the same column as it recedes.
    const life=(2*t+rand(6))%1;
    if(life<.65){
      const x=round(root+lean+sin(life*5+rand(7)*tau)*1.5);
      const y=round(base-10-life*11);
      flecks.push({x:x+pivot.x,y:y+pivot.y,color:tones(5-life*6)});
    }
  }
  for(const {x,y,color} of flecks){
    if(!surface.color[y*body.w+x])for(const frame of [body,surface])paint(frame,x,y,color);
  }
  return {body,surface};
}

export function orbStudy(seed=53,route='solo'){
  if(!validSeed(seed)||!['solo','normal','bend'].includes(route))throw RangeError('Invalid orb study');
  const flight=route==='solo'?null:scene({orb:'fire',trail:'fire',burst:'fire'},route,seed);
  const length=flight?.stop??cycle,cache=new Map();
  function read(n){
    if(!Number.isInteger(n)||n<0||n>=length)throw RangeError('Outside orb study');
    if(cache.has(n))return cache.get(n);
    const {orb,trail}=flight?flight.states[n].parts:{orb:standalone('orb','fire',seed,n)};
    const pair=drawOrbPair(orb);
    const {body:core,surface:flow}=drawFlowOrb(orb,flight?(trail?.path??[]):null);
    const entry={point:orb.point,pivot:orb.pivot,base:render(orb),...pair,core,flow,trail:trail?render(trail):null};
    cache.set(n,entry);
    return entry;
  }
  return {length,read};
}
