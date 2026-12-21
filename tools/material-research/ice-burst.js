// 5-4 impact study. Keep the seven axes, ground ring, flash and 22-frame
// clock. Each flying piece is a cut of the blade that occupied its position.
import {centroid,splitPoly} from '../../upstream/src/fx/ice/_lib.js';
import {ice} from '../style-scenes/ice.js';
import {clamp,smooth} from '../style-scenes/brush.js';
import {renderDrawing} from './combinations/render.js';

const {abs,cos,sin,exp,min,max,PI}=Math;

// Cross-cuts are computed once in blade space. Both halves use precisely
// the same cut, including its intersection with the long, off-centre ridge.
export function splitBlade(g,[x,h,angle],index){
  const r=k=>g.rand(70+index,k);
  const width=h*.136,offset=width*(.08+.13*r(0));
  const at=(u,v)=>[x*.72+u*cos(angle)+v*sin(angle),3+u*sin(angle)-v*cos(angle)];
  const outline=[[-width*.62,0],[-width,h*.32],[0,h],[width*.87,h*.25],[width*.58,0]];
  let rest=outline;
  const pieces=[];
  const cuts=h>50?[.24,.45,.69]:[.36,.65];
  for(const [j,t] of cuts.entries()){
    const [upper,lower]=splitPoly(rest,0,h*(t+.08*(r(1+j)-.5)),(j%2?1:-1)*(.27+.46*r(5+j)));
    pieces.push(lower);
    rest=upper;
  }
  pieces.push(rest);
  return {pieces,at,offset,width,outline};
}

function cutBlade(g,blade,index){
  const {pieces,at,offset,width}=splitBlade(g,blade,index);
  const [,h,angle]=blade;
  return pieces.map((pts,j)=>{
    const mid=centroid(pts),origin=at(mid.x,mid.y);
    const ridge=Math.atan2(h,offset);
    const faces=splitPoly(pts,-offset,0,ridge);
    const [lit,dark]=faces;
    const band=splitPoly(lit,-offset-1.25,0,ridge)[1];
    const inner=splitPoly(dark,-offset+width*.49,0,ridge);
    const pick=k=>g.rand(110+index*5+j,k);
    const side=abs(origin[0])<6?(j%2?1:-1):Math.sign(origin[0]);
    // Give each height of a blade its own sector, even on seeds where
    // neighbouring cuts would otherwise land in the same pile.
    const spread=((j*.618+index*.41)%1)*.66+.34*pick(1);
    const distance=side*(5+(66-abs(origin[0]))*spread)*(index===2?.54:1);
    const release=1+(index>4?1:0)+.45*pick(2);
    const duration=13.5+4.7*pick(3);
    const omega=side*(.09+.21*pick(4));
    const tumble=.045+.33*pick(5);
    const gravity=(1.56-.76*clamp((-origin[1]-19)/48))*(.48+.52*pick(7));
    const chipX=side*(4+9*pick(8)),chipY=17*pick(9)-5;
    const sparkle=pick(6)>.53;
    const tip=j===pieces.length-1;
    return (g,n,shine)=>{
      const age=max(0,n-release),t=age/duration;
      // Drag slows the lateral spray. Constant gravity takes each centre
      // from its actual height to the floor, followed by one small rebound.
      const x=origin[0]+distance*(1-exp(-2.7*t));
      const y=t<1?origin[1]*(1-t)-.5*gravity*age*(duration-age)
        :-3.5*sin(PI*clamp((age-duration)/3.4));
      const size=(1-smooth((t-.55)/.52))*(1-.22*smooth(age/5));
      if(size<.075)return;
      const roll=cos(age*tumble),a=angle+omega*age,ca=cos(a),sa=sin(a);
      const thickness=Math.hypot(roll,.42*sin(age*tumble));
      const place=([u,v])=>{
        const dx=(u-mid.x)*thickness*size,dy=(v-mid.y)*size;
        return [x+dx*ca+dy*sa,y+dx*sa-dy*ca];
      };
      const flash=shine&&(n===1||age>4&&abs(roll)>.985);
      const dim=Number(index<2||abs(roll)<.55);
      g.poly(dark.map(place),2);
      if(inner.length===2)g.poly(inner[0].map(place),4-dim);
      g.poly(lit.map(place),flash?7:5-dim);
      if(band)g.poly(band.map(place),flash?7:6);
      const vertices=pts.map(place);
      for(let k=0;k<vertices.length;k++){
        const p=vertices[k],q=vertices[(k+1)%vertices.length];
        // Light from the upper left. The shared cut edges only appear
        // when the pieces start to separate.
        const [u,v]=pts[k],[u1,v1]=pts[(k+1)%pts.length];
        const cut=u*u1<0&&v>0&&v1>0;
        if(!age&&cut)continue;
        const dx=q[0]-p[0],dy=q[1]-p[1];
        const facing=(.84*dx-.55*dy)/Math.max(.1,Math.hypot(dx,dy));
        g.line(...p,...q,facing>.32?(flash||facing>.9?7:6):facing>-.32?4:1);
      }
      if(tip&&size>.48)g.dot(...place([0,h]),7);
      if(shine&&n>3&&size>.55&&abs(roll)>.985&&sparkle)g.star(...vertices[0],2);
      // A chip leaves the same fracture and loses speed before the slab.
      if(age>0&&t<.87){
        const dx=chipX*smooth(age/5),dy=chipY*sin(PI*t);
        g.line(x+dx,y+dy,x+dx+ca*size,y+dy+sa*size,6,1-smooth((t-.5)/.37));
      }
    };
  });
}

function frost(g,n){
  // A low, outward-moving veil behind the shards. The brush retains the
  // strongest coverage, so translucent wisps cannot bleach opaque faces.
  for(let i=0;i<16;i++){
    const r=k=>g.rand(230+i,k),side=i%2?1:-1;
    const t=(n-1-r(0)*4)/(13+4*r(1));
    if(t<=0||t>=1)continue;
    const fade=min(1,5*t)*(1-smooth((t-.42)/.58));
    const x=side*(3+11*r(2)+(8+39*r(3))*(1-(1-t)**2));
    const y=-2+5*r(4)-(3+7*r(5))*sin(PI*t);
    const width=5+9*t,h=2+3*r(6);
    for(let u=-Math.floor(width);u<=width;u++){
      const s=u/width;
      const v0=1.6*sin(4*s+5*t+i)+s;
      for(let v=-8;v<=8;v++){
        const d=s*s+((v-v0)/h)**2;
        if(d<1)g.dot(x+side*u,y+v,d<.38?5:4,fade*(d<.38?.34:.17));
      }
    }
    g.dot(x,y-h-9*r(7)*sin(PI*t),6,.83*fade);
  }
}

export function burstPaint(){
  let blades,seed;
  return (part,{mist=true,shine=true,impactRing}={})=>renderDrawing(part,(g,{age})=>{
    ice(g,{impact:true,age},{impactRing,fracture(g,fan,n){
      if(seed!==part.seed){
        blades=fan.flatMap((blade,i)=>cutBlade(g,blade,i));
        seed=part.seed;
      }
      if(mist)frost(g,n);
      for(const paint of blades)paint(g,n,shine);
    }});
  });
}
