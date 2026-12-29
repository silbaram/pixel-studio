// Two more brushes for the revised style A drafts of this folder. They say where a blow goes: a spike of light that is thrown out
// straight and lets go of its root, and a tongue of fire that is driven along a way and torn off at its end. Both have the plain steps
// of fire.contact: a thin dark red rim, orange, yellow, and next to no white. The other brushes are those of ../remake-64/style-a.js.
import {clamp} from '../remake-1/relief-forge.js';
import {FIRE,soft} from '../remake-64/style-a.js';

const {sin,cos,floor,ceil,round,max,abs,sqrt,PI}=Math;

// A heavy piece: a lump broken off all round, nearly as deep as it is broad; one end is narrower and pushed aside. The thin wedges
// of style A are for what is light.
export function block(q){
  const V=[],thin=q.in(.42,.74),lean=q.in(-.34,.34);
  for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])V.push([x*q.in(.56,1.2),y*q.in(.6,1.08)*(x>0?thin:1)+(x>0?lean:0),z*q.in(.5,1)*(x>0?.6+.4*thin:1)]);
  return {V,ax:q.in(-1,1),ay:q.in(-1,1),az:q.in(.3,1),ph:q()*PI*2};
}

export function strokes({put},W=0,H=0){
  // From `from` to `to` along `a`, at most `w` to each side; its lower side is the darker one. `cool` takes it down the steps.
  const spike=(f,x,y,a,from,to,w,{cool=0,heart=6,tones=FIRE,low=1e9}={})=>{
    const c=cos(a),s=sin(a),L=to-from,down=c<0?-1:1;if(L<2||w<.3)return;
    for(let i=0;i<=L;i+=.5){
      const u=i/L,h=w*(u<.2?.3+.7*u/.2:((1-u)/.8)**1.12),X=x+c*(from+i),Y=y+s*(from+i);
      for(let d=-ceil(h*2)/2;d<=h;d+=.5){
        if(abs(d)>max(.5,h))continue;const q=d*down/max(.7,h),r=abs(q+.12),py=Y+c*d;if(py>low)continue;
        const v=h<.8?(u>.8?3:4):r>.8||q>.66?2:r>.5?4:u>.72?4:r>.24||u>.44?5:heart;
        put(f,X-s*d,py,tones[clamp(round(v-cool),0,tones.length-1)]);
      }
    }
  };
  // A tongue `L` long that starts at (x,y) along `a` and turns by `bend` on its way. `root` is how much of it has come off its foot,
  // `rags` how far it is torn. Tongues are first gathered: where some lie over each other the hottest one counts, so that they are
  // one fire with one dark rim round all of it, and not a flower of petals. `pour` then lays them down.
  let pool=null;
  const lick=(x,y,a,L,w,{heat=1,bend=0,key=0,flow=0,root=0,rags=0,low=1e9}={})=>{
    if(L<3||heat<=0)return;if(!pool)pool=new Float32Array(W*H);let X=x,Y=y;
    for(let i=0;i<=L;i+=.5){
      const v=i/L,b=a+bend*v+.7*soft(i/19-flow*.16,key*1.3)*v,c=cos(b),s=sin(b);X+=c*.5;Y+=s*.5;if(v<root+.07*soft(key,i/5))continue;
      const edge=root>0?clamp((v-root)/.16):1,h=w*(v<.26?.6+.4*sqrt(v/.26):((1-v)/.74)**.78)*(1+.24*soft(i/7-flow*.5,key*3.1))*sqrt(edge);
      for(let d=-ceil(h*2)/2;d<=h;d+=.5){
        if(abs(d)>max(.5,h))continue;const q=abs(d)/max(.8,h),py=Y+c*d;if(py>low)continue;
        if(rags>0&&soft(i/6.5-flow*.7+key,d/3.2+key)>1.02-rags*(.5+.9*v))continue;
        const e=heat*(7.7-v*3.9)-q*q*3.1*clamp(.15+v*3.4)+.6*soft(i/5-flow,d/2.6+key),px=floor(X-s*d),o=floor(py)*W+px;
        if(e>-.4&&px>0&&px<W&&py>0&&py<H)pool[o]=max(pool[o],e+1);
      }
    }
  };
  const pour=(f,{cap=7,tones=FIRE}={})=>{
    if(!pool)return;for(let o=0;o<pool.length;o++)if(pool[o]>.6)put(f,o%W,floor(o/W),tones[clamp(round(pool[o]-1),0,cap)]);pool=null;
  };
  return {spike,lick,pour};
}
