import {createFrame} from '../../../src/core/runtime.js';
import {brush,tau,smooth} from '../../style-scenes/brush.js';
import {fireball,puff,smoke} from '../../style-scenes/fire.js';
import {ice} from '../../style-scenes/ice.js';
import {flameBody,flameTrail,crystalTrail} from '../../style-lab/shapes.js';
import {plasma,current,discharge} from './electric.js';
import {materials,cycle,reach} from './forms.js';

function frozen(g,{phase,radius:r}){
  const {edge,shade,base,mid,lit,hot,spark}=g.roles;
  const ridge=[4*Math.sin(phase),-3+2*Math.cos(phase)];
  const outside=[],inside=[];
  for(let i=0;i<10;i++){
    const a=tau*i/10-.18;
    outside.push([r*Math.cos(a),r*Math.sin(a)]);
    inside.push([.58*r*Math.cos(a+.18)+ridge[0]*.5,.58*r*Math.sin(a+.18)-2]);
  }
  for(let i=0;i<10;i++){
    const j=(i+1)%10;
    const a=outside[i],b=outside[j],u=inside[i],v=inside[j];
    const f=Math.cos(i*tau/10-phase);
    g.poly([a,b,u],i>4?mid:shade);
    g.poly([u,v,b],f>.68?hot:i>4?lit:base);
    g.poly([u,v,ridge],f>.96?spark:f>.44?lit:f>-.35?mid:base);
    g.line(...a,...b,i>4?hot:edge);
    if(i%2)g.line(...u,...ridge,i>4?hot:lit);
    if(f>.65)g.line(...a,...u,hot);
  }
  g.star(-7,-10,2.5+Math.cos(phase*2));
  g.glow(0,0,24,.45);
}

function vapour(g,{phase,radius:r}){
  for(let i=0;i<5;i++){
    const a=phase+i*tau/5;
    puff(g,Math.cos(a)*r*.51,Math.sin(a)*r*.48,r*(.49+.08*Math.cos(a)),a,false,1);
  }
  puff(g,1.6*Math.sin(phase),-2,r*.64,-phase,false,1);
}

function smokeTrail(g,{phase}){
  for(let i=8;i>=0;i--){
    const t=(i+phase*3/tau%1)/9;
    const x=-t*66,y=-13*t*t+Math.sin(2*phase+t*6)*3*t;
    const opacity=smooth(t*9)*(1-smooth((t-.64)/.36));
    puff(g,x,y,5+7*t,phase+t*4,false,opacity);
  }
  puff(g,0,0,5,phase,false,1);
}

const draw={
  orb:{
    fire:(g,p)=>{flameBody(g,p.phase,true,g.rand);g.glow(0,0,p.radius*1.9,.72)},
    ice:frozen,electric:plasma,smoke:vapour
  },
  trail:{
    fire:(g,p)=>flameTrail(g,p.phase,true,g.rand),
    ice:(g,p)=>crystalTrail(g,p.phase,true,g.rand),
    electric:current,smoke:smokeTrail
  },
  burst:{
    fire:(g,p)=>fireball(g,{impact:true,age:p.age},{compact:true}),
    ice:(g,p)=>ice(g,{impact:true,age:p.age}),
    electric:discharge,
    smoke:(g,p)=>smoke(g,{body:true,age:p.age})
  }
};

// Sample a local strip by distance along the actual path. A sharp turn
// must not rotate the whole tail or extend it back through the caster.
export function follow(strip,{path,pivot,length}){
  const {w,h}=strip;
  const result=createFrame(w,h);
  const last=path.at(-1),prior=path.at(-2),head=path[1];
  const nearest=new Float32Array(w*h).fill(Infinity);
  let start=0;
  for(let j=1;j<path.length;j++){
    const a=path[j-1],b=path[j];
    const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
    const tx=dx/d,ty=dy/d;
    const x0=Math.max(-pivot.x,Math.floor(Math.min(a.x,b.x)-30));
    const x1=Math.min(w-pivot.x-1,Math.ceil(Math.max(a.x,b.x)+30));
    const y0=Math.max(-pivot.y,Math.floor(Math.min(a.y,b.y)-30));
    const y1=Math.min(h-pivot.y-1,Math.ceil(Math.max(a.y,b.y)+30));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const u=(x-a.x)*tx+(y-a.y)*ty;
      if(x*head.x+y*head.y<0||(x-last.x)*(last.x-prior.x)+(y-last.y)*(last.y-prior.y)>0)continue;
      const at=Math.min(d,Math.max(0,u));
      const v=(x-a.x)*ty-(y-a.y)*tx;
      const dist=(u-at)**2+v*v;
      const dst=(pivot.y+y)*w+pivot.x+x;
      if(dist>=nearest[dst])continue;
      nearest[dst]=dist;
      const sx=pivot.x-Math.round((start+at)*reach/length),sy=pivot.y+Math.round(v);
      if(sy<0||sy>=h)continue;
      const src=sy*w+sx;
      result.color[dst]=strip.color[src];
      result.light[dst]=strip.light[src];
    }
    start+=d;
  }
  return result;
}

export function render(part){
  return renderDrawing(part,draw[part.shape][part.material]);
}

// Alternate research drawings still use the same pivot, clock and path sampler.
export function renderDrawing(part,paint){
  const {material,shape,seed,pivot}=part;
  const g=brush(materials[material].brush,'detail',seed,pivot.y,part.frameHeight);
  const age=part.loop?part.age%cycle:part.age;
  paint(g,{...part,age,phase:tau*age/cycle});
  const frame=g.finish();
  return shape==='trail'?follow(frame,part):frame;
}
