// Solid crystal sections, shared by the radial burst and the travelling spike wave.
import {splitPoly} from '../../upstream/src/fx/ice/_lib.js';
import {smooth} from '../../upstream/src/core/index.js';
import {StudyPanes} from './ice-probe-source.js';
import {icePalette as ice} from './ice-orb.js';

const {abs,cos,sin,hypot,max,min,round}=Math;

export function shape(q,polygon,mid,blade){
  const {width,offset,length,root,slope,shoulder}=blade;
  const ridge=Math.atan2(length,-offset);
  const vertices=[],faces=[];
  const zAt=v=>root+slope*v;
  q.z=zAt(mid.y);
  // Cut in the original blade coordinates. Each fragment inherits its
  // portion of the same oblique shoulder, even if cut across that line.
  const capDistance=([u,v])=>v/length-shoulder.at-shoulder.slant*u/width;
  function vertex(point,side,cap){
    const [u,v]=point;
    const du=u-mid.x,dv=v-mid.y;
    const taper=1-v/length;
    const depth=shoulder?width*(1-.25*v/length-.75*max(0,capDistance(point))/(1-shoulder.at)):width*.95*taper;
    const thickness=max(0,depth-.5*abs(u-offset*taper));
    vertices.push([dv*q.ny+du*q.nx,du*q.ny-dv*q.nx,slope*dv+side*thickness,u,v,side,cap]);
    return vertices.length-1;
  }
  const onRidge=([u,v])=>abs(u-offset*(1-v/length))<1e-5;
  function addSection(half){
    // A cut through the tip can return that vertex twice. Retain just one
    // so the first three points still span the plane for texture mapping.
    if(shoulder){
      half=half.filter(([u,v],i)=>{
        const [x,y]=half[(i+1)%half.length];
        return abs(u-x)+abs(v-y)>1e-7;
      });
      if(half.length<3)return;
    }
    const cap=shoulder&&half.some(p=>capDistance(p)>1e-6);
    const front=half.map(p=>vertex(p,1,cap)),back=half.map(p=>vertex(p,-1,cap));
    faces.push(front,back);
    for(let i=0;i<half.length;i++){
      const j=(i+1)%half.length;
      if(onRidge(half[i])&&onRidge(half[j]))continue;
      if(shoulder&&abs(capDistance(half[i]))<1e-6&&abs(capDistance(half[j]))<1e-6)continue;
      faces.push([front[i],front[j],back[j],back[i]]);
    }
  }
  for(const half of splitPoly(polygon,offset,0,ridge)){
    if(!shoulder)addSection(half);
    else for(const part of splitPoly(half,0,shoulder.at*length,Math.atan2(shoulder.slant*length,width)))
      addSection(part);
  }
  q.mesh={vertices,faces};
}

// A high viewpoint foreshortens the tip. Ease the drawing back to the
// physical mesh during the first 150 ms of the break, before landing.
export function pointTaper(angle,time,split){
  return smooth(70,86,angle)*(1-smooth(split,split+.15,time));
}

export function pointForDisplay(q,amount){
  if(!amount||!q.pointOffsets)return q;
  const vertices=q.mesh.vertices.map((vertex,i)=>{
    const p=vertex.slice(),delta=q.pointOffsets[i];
    for(let j=0;j<3;j++)p[j]+=delta[j]*amount;
    return p;
  });
  return {...q,mesh:{...q.mesh,vertices,taper:amount}};
}

// The solver uses downward Y. Apply the two tumble axes in world space
// before projecting. Contacts and shadows always use the physical mesh.
export class CrystalPanes extends StudyPanes {
  corners(q){
    const ca=cos(q.a),sa=sin(q.a),cf=cos(q.f),sf=sin(q.f);
    return q.mesh.vertices.map(([u,v,w])=>{
      const across=v*cf-w*sf;
      return [q.x+u*ca-across*sa,q.y+u*sa+across*ca,q.z+v*sf+w*cf];
    });
  }
}

// Tip a resting shard onto the next supporting edge if its centre is
// outside its current support. Use the actual floor of the simulation.
export function settle(panes,q){
  const corners=panes.corners(q);
  const [x,y]=corners.reduce((a,b)=>a[1]>b[1]?a:b);
  const direction=Math.sign(q.x-x);
  let turn=.065;
  for(const [px,py] of corners){
    const span=(px-x)*direction;
    if(span>0)turn=min(turn,Math.atan2(y-py,span));
  }
  q.a+=direction*turn;
  q.va=q.vf=0;
  q.y+=panes.ground(q.x)-.5-panes.seat(q);
}

export function drawCrystal(p,panes,q,view,floor,n,shine,palette=ice,paint=null){
  const {ridgeSide,taper}=q.mesh;
  const pts=panes.corners(q).map(([x,y,z])=>view.project(x,floor-y,z));
  const center=view.project(q.x,floor-q.y,q.z);
  const a=min(1,q.life/.35);
  for(const face of q.mesh.faces){
    const poly=face.map(i=>pts[i]);
    const [x,y,d]=poly[0];
    // Sum triangles so the zero-thickness tip may have coincident vertices.
    let nx=0,ny=0,nd=0;
    for(let i=2;i<poly.length;i++){
      const [u,v,w]=poly[i-1],[b,c,e]=poly[i];
      nx+=(v-y)*(e-d)-(w-d)*(c-y);
      ny+=(w-d)*(b-x)-(u-x)*(e-d);
      nd+=(u-x)*(c-y)-(v-y)*(b-x);
    }
    const sign=Math.sign(nx*(x-center[0])+ny*(y-center[1])+nd*(d-center[2]));
    if(nd*sign<.05)continue;
    const inv=sign/hypot(nx,ny,nd);
    nx*=inv;ny*=inv;nd*=inv;
    const lit=-nx*.72-ny*.52+nd*.36;
    const flash=shine&&(n===1||n>5&&!q.rest&&nd>.971);
    const tone=lit>.66?5:lit>.29?4:lit>-.05?3:2;
    if(paint){
      paint(p,poly,face.map(i=>q.mesh.vertices[i]),lit,sign);
      continue;
    }
    // Only the original long ridge catches the top-view highlight.
    // New cut edges keep their own reflection as the pieces separate.
    const shadow=taper&&ridgeSide&&face.some(i=>ridgeSide[i]>0);
    const shaded=shadow?round(tone+(2-tone)*taper):tone;
    p.poly(poly,palette[flash&&lit>.25?7:shaded],a);
    for(let i=0;i<poly.length;i++){
      const [x0,y0]=poly[i],[x1,y1]=poly[(i+1)%poly.length];
      const dx=x1-x0,dy=y1-y0,len=hypot(dx,dy);
      if(len<.55)continue;
      const light=sign*(dx*.84-dy*.55)/len;
      const rim=light>.80||flash?7:light>.1?6:light>-.36?4:1;
      const ridge=taper&&ridgeSide&&ridgeSide[face[i]]===0&&ridgeSide[face[(i+1)%face.length]]===0;
      p.line(x0,y0,x1,y1,palette[ridge?round(rim+(7-rim)*taper):rim],a);
    }
  }
  if(!paint&&n>=2)p.glow(center[0],center[1],5,palette[5],a*.14);
}

export function contactShade(p,panes,view,floor,palette=ice){
  for(const q of panes.list){
    const [x,y,z]=panes.corners(q).reduce((a,b)=>a[1]>b[1]?a:b);
    const gap=max(0,floor-y);
    if(gap>18)continue;
    const alpha=.35*(1-gap/18)*min(1,q.life/.35);
    const span=q.small?3:6,ry=max(1,view.ground(span*.64));
    for(let dx=-span;dx<=span;dx++)for(let dy=-Math.floor(ry);dy<=ry;dy++){
      const weight=1-(dx/span)**2-(dy/ry)**2;
      if(weight>0)p.blend(round(x)+dx,round(view.ground(z))+dy,palette[0],alpha*weight);
    }
  }
}
