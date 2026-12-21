import {Rng} from '../../../upstream/src/core/index.js';
import {zigzag} from '../../../upstream/src/fx/lightning/_lib.js';
import {tau,smooth,ring,ray} from '../../style-scenes/brush.js';

// Hold topology for several frames. Current can pulse through the same
// path without moving its endpoints or issuing a second contact.
function arc(g,seed,a,b,energy,forks=.5,level=energy,edgeTone=g.roles.mid){
  const {base,mid,lit,hot,spark}=g.roles;
  const paths=zigzag(new Rng(seed>>>0),...a,...b,.16,forks).paths;
  for(const {pts,w} of paths.reverse()){
    const power=level*w;
    const tone=power>.72?spark:power>.46?hot:power>.30?lit:power>.16?mid:base;
    for(let i=1;i<pts.length;i++){
      const [x,y]=pts[i-1],[u,v]=pts[i];
      if(energy*w>.53){
        const dx=Math.abs(y-v)>Math.abs(x-u)?1:0,dy=1-dx;
        for(const side of [-1,1])g.line(x+side*dx,y+side*dy,u+side*dx,v+side*dy,edgeTone);
      }
      g.line(x,y,u,v,tone);
      if(power>.42&&i%4===0)g.glow(u,v,7,.65*power);
    }
  }
}

export function plasma(g,{seed,age,radius:r}){
  const {edge,shade,base,mid,lit,hot,spark}=g.roles;
  const t=age*tau/36,step=Math.floor(age/3);
  g.fill(-r-1,-r-1,r+1,r+1,(x,y)=>{
    const d=Math.hypot(x,y)/r;
    if(d>1)return 0;
    if(d>.92)return x+y<0?hot:mid;
    if(d>.82)return x+y<0?mid:edge;
    if(d<.23)return spark;
    if(d<.36)return lit;
    return d<.54?base:shade;
  });
  for(let i=0;i<6;i++){
    const a=t+i*tau/6+g.rand(i,step)*.74;
    const radius=r*(i%2?1:1.12+g.rand(step,i)*.54);
    const tip=[radius*Math.cos(a),radius*Math.sin(a)];
    const k=[1,.51,.78][(i+age)%3];
    arc(g,seed+step*121+i,[0,0],tip,k);
    if(i%2===0){
      const next=[r*Math.cos(a+.78),r*Math.sin(a+.78)];
      arc(g,seed+step*63+i,tip,next,k*.88);
    }
    if(k>.93)g.star(...tip,2);
  }
  g.star(0,0,6);
  g.glow(0,0,32,1);
}

export function current(g,{seed,age}){
  const step=Math.floor(age/3);
  const pulse=[.98,.51,.75][age%3];
  const mid=[-37,g.rand(step)*8-4];
  arc(g,seed+step*7,[0,0],mid,pulse,.75);
  arc(g,seed+step*7+1,mid,[-74,0],pulse*.67,.48);
  for(let i=0;i<4;i++){
    const a=age*tau/18+i*1.5;
    const endpoint=[-48+11*Math.cos(a),Math.sin(a)*(9+5*g.rand(i))];
    arc(g,seed+step*9+i,[-4,0],endpoint,i===step%4?.85:.37,.22);
  }
  g.glow(-13,0,16,.7);
}

export const flashes=[0,7,12];
// A single falling envelope for the light. The base power still controls
// which paths exist, their endpoints, width and the size of each star.
export function singleFlash(f){
  // Step down as wider strokes return, so their area does not
  // recreate a flash. Within a group the current continues fading.
  if(f<5)return 1-.067*f;
  if(f<7)return .67-.06*(f-5);
  if(f<9)return .54-.04*(f-7);
  if(f<12)return .41-.03*(f-9);
  if(f<14)return .29-.04*(f-12);
  return Math.max(0,.15-.03*(f-14));
}

export function discharge(g,{seed,age:f},single=false){
  const i=flashes.findLastIndex(n=>n<=f);
  const dt=f-flashes[i];
  const power=([1,.58,.94,.53,.29,.14,.07][dt]??0)*[1,.78,.54][i];
  if(power){
    const level=single?singleFlash(f):power;
    const {mid,base,shade,edge}=g.roles;
    const outline=single?([mid,mid,base,shade][f]??edge):mid;
    const star=(x,y,r)=>{
      if(!single||!f)return g.star(x,y,r);
      const tone=level>.6?g.roles.mid:level>.28?g.roles.base:g.roles.shade;
      g.line(x-r,y,x+r,y,tone);
      g.line(x,y-r,x,y+r,tone);
      g.dot(x,y,level>.5?g.roles.hot:g.roles.lit);
    };
    for(let k=0;k<9;k++){
      const a=tau*(k+g.rand(k)*.54)/9;
      const length=(33+g.rand(k,4)*21)*(i===0||k%3?1:.82);
      const tip=[Math.cos(a)*length,Math.sin(a)*length*.87];
      arc(g,seed+k*173,[0,0],tip,power,.92,level,outline);
      if(power>.5)star(...tip,2);
    }
    star(0,0,3+power*11);
    g.glow(0,0,17+level*26,1.3);
  }
  if(f<13){
    const r=9+45*smooth((f+1)/12);
    ring(g,0,0,r,r*.72,1-smooth(f/13),.25*f,.86);
  }
  for(let k=0;k<21;k++){
    const q=f/(k===0?24:17+7*g.rand(k,6));
    if(q>=1)continue;
    const a=tau*g.rand(k,7);
    const d=(18+42*g.rand(k,8))*(1-(1-q)**4);
    const x=Math.cos(a)*d,y=Math.sin(a)*d*.74+15*q*q;
    const opacity=1-smooth(q);
    ray(g,x,y,a,13*(1-q),1.4,g.roles.lit,opacity);
    g.dot(x,y,g.roles.hot,opacity);
  }
}
