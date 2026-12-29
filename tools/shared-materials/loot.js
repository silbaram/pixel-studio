// What is picked up: the coins, the cut stones and the hearts that the confirmed drawings of the coin spin, the coin drop, the gem spin, the crystal shard, the chest, the healing
// heart, the lost heart, the heal and the charm each had inside themselves.
// As with the lights, the water, the electricity, the ice and what drifts the sum is written once here, an effect keeps its colours, its ways and its moments and gives them from outside,
// and recompose.mjs puts the pieces back and compares every cell.
//
//   disc       a thick disc in space, its two faces and its edge          coin spin, coin drop
//   fivefold   the star that is struck into a face                        coin spin, coin drop
//   caught     what a polished thing throws on the floor                  coin spin, gem spin
//   between    where a look meets a solid that is cut by planes           gem spin, crystal shard, chest
//   onward     and where it leaves it again                               gem spin, crystal shard
//   plump      a round heart, `sunk` finds its skin                       healing heart, charm
//   heartRim   how far its outline is from its middle, each way round     healing heart, charm
//   heartDeep  a flat heart, heartSwell how high its face stands          lost heart, heal, health bar
import {chain,clamp,dice,grain,keep,mix,smooth,turn} from '../remake-1/relief-forge.js';
import {ramp} from '../remake-2/quiet-ink.js';
import {BOARD} from '../assembly-kit/kit/materials.js';
import {sheet,solid,trail} from './lights.js';

const {sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,cbrt,exp,atan2,PI}=Math,TAU=PI*2,wrap=(v,m)=>((v%m)+m)%m;

// ---- the brushes
/** A thick disc in space: R its radius, `half` half of its thickness, m its right, its up and its axis, nine numbers in a row each for right, up and near as the eye has them.
 *  Every cell round (cx,cy), as far as S, is looked up on it. face(i,j,u,v,r,side): the place on the face that is seen, 1 or -1; edge(i,j,p,q,h): the way out of the edge there and how far along the axis. */
export const disc=([ux,vx,ax,uy,vy,ay,uz,vz,az],R,half,S,face,edge,cx=0,cy=0)=>{
  const X=floor(cx),Y=floor(cy),side=az<0?-1:1;
  for(let j=-S;j<=S;j++)for(let i=-S;i<=S;i++){
    const x=X+i+.5-cx,y=cy-Y-j-.5,z=abs(az)<1e-4?1e9:(side*half-ax*x-ay*y)/az,u=x*ux+y*uy+z*uz,v=x*vx+y*vy+z*vz,r=hypot(u,v);
    if(r<=R&&abs(az)>.05){face(i,j,u,v,r,side);continue;}
    const A=1-az*az;if(A<1e-4)continue;
    const e=ax*x+ay*y,B=-az*e,C=x*x+y*y-e*e-R*R,D=B*B-A*C;if(D<0)continue;
    const Z=(-B+sqrt(D))/A,h=e+az*Z;if(abs(h)>half)continue;
    edge(i,j,(x*ux+y*uy+Z*uz)/R,(x*vx+y*vy+Z*vz)/R,h);
  }
};
/** A star of five ridges, its points `far` from the middle and its notches `near`. At (u,v): how deep inside it that is, and which way its slope looks there, right and up. */
export const fivefold=(far,near)=>{
  const F=TAU/5,a=near*cos(F/2),b=near*sin(F/2),l=hypot(far-a,b),sx=b/l,sy=(far-a)/l;
  return (u,v)=>{let w=atan2(u,v);const arm=round(w/F);w-=arm*F;const r=hypot(u,v),y=r*sin(w),c=cos(arm*F),q=sin(arm*F),n=y<0?-sy:sy;return [(far-r*cos(w))*sx-abs(y)*sy,n*c+sx*q,sx*c-n*q];};
};
/** What a polished thing throws on the floor: a flat pool, rx cells to either side of x, with a thin bright line in it at the height y. lay(i,j,much) for the rows from j0 to j1. */
export const caught=(lay,x,rx,y,j0,j1)=>{
  for(let j=j0;j<=j1;j++)for(let i=floor(x-rx);i<=x+rx;i++){const p=(i+.5-x)/rx,q=j+.5-y,d=1-p*p-(q/2.6)**2;if(d>0)lay(i,j,.34*d**1.5+.62*(1-p*p)**1.8*exp(-((q/.7)**2)));}
};
const HIT={z:0,face:0,back:0,rear:0,next:0},OUT={t:0,k:0};
/** A solid that is what lies inside of planes, each [right, up, near, how far out]. Straight into the picture at (x,y) it is met at z on the plane `face`, `next` is where it would be met on the next one,
 *  and it is left at `back` on `rear`. Nothing where it is missed. A plane that looks no more than `flat` to us or away has neither a front nor a back. It is one and the same answer that is filled anew. */
export const between=(P,x,y,flat)=>{
  let z=1e9,back=-1e9,next=1e9,face=-1,rear=-1;
  for(let k=0;k<P.length;k++){
    const p=P[k],n=p[2],s=p[3]-p[0]*x-p[1]*y;
    if(n>flat){const q=s/n;if(q<z){next=z;z=q;face=k;}else if(q<next)next=q;}else if(n<-flat){const q=s/n;if(q>back){back=q;rear=k;}}else if(s<0)return null;
  }
  if(z<back||face<0||rear<0)return null;
  HIT.z=z;HIT.face=face;HIT.back=back;HIT.rear=rear;HIT.next=next;return HIT;
};
/** From a place inside of it on in the direction (dx,dy,dz): after how much, t, and by which plane, k, one is out again. `near`: one that lies further behind than that does not count. */
export const onward=(P,x,y,z,dx,dy,dz,least=1e-6,near=-Infinity)=>{
  let t=1e9,k=-1;
  for(let i=0;i<P.length;i++){const p=P[i],f=p[0]*dx+p[1]*dy+p[2]*dz;if(f<least)continue;const s=(p[3]-p[0]*x-p[1]*y-p[2]*z)/f;if(s<t&&s>near){t=s;k=i;}}
  if(k<0)return null;OUT.t=t;OUT.k=k;return OUT;
};
/** A round heart: below 0 inside of it. x right, y up, z to us, about 1 from its middle to its rim; `deep` and `cleft` say how flat it is and how far its cleft runs round it. */
export const plump=(x,y,z,deep=2,cleft=.11)=>x*x+y*y+deep*z*z-1-cbrt(x*x+cleft*z*z)*y;
/** How near to us its skin is: from `from` on in steps until out(z) says no more that this is outside, then halved `times` times. Nothing below `least`, or, if there is a `rest`, from there on. */
export const sunk=(out,from,step,least,times,rest=null)=>{
  let z=from;while(z>least&&out(z))z-=step;if(z<=least){if(rest===null)return null;z=max(rest,z);}
  let q=z+step;for(let k=0;k<times;k++){const m=(z+q)/2;if(out(m))q=m;else z=m;}return z;
};
/** How far the outline of that heart is from its middle in each of n directions; way(i) is the i-th one, counted upward from the right. */
export const heartRim=(n,way,from=0,to=1.6,times=24)=>Array.from({length:n},(_,i)=>{const a=way(i),x=cos(a),y=sin(a);let p=from,q=to;for(let k=0;k<times;k++){const m=(p+q)/2;if(plump(x*m,y*m,0)>0)q=m;else p=m;}return p;});
/** A flat heart, 38 wide and 32 high, y down: how deep a point lies inside of it. And how high a face stands there that is round at its rim and level in its middle. */
export const heartDeep=(u,v)=>{u=abs(u);return max(9.8-hypot(u-9.2,v+6.2),min(-.687*u-.727*(v-16),u<9.2?v+9.5-u*.36:(v+6.2-(u-9.2)*1.058)*.687));};
export const heartSwell=(u,v)=>{const k=1-clamp(heartDeep(u,v),0,11)/11;return 10*sqrt(1-k*k);};

// ---- colours: fifteen tones from the dark line to white, and the light it gives. The gold is that of the coin spin, the ruby of the gem spin, the amber of the crystal shard, the red of the healing heart.
const hue=(name,tones,lamp)=>Object.freeze({name,T:ramp(tones),lamp});
export const LOOTS={
  gold:hue('금빛','#1e1206 #341f07 #4a2c08 #683f0a #86520c #a56b0f #c48412 #da9c1b #f0b424 #f8ca45 #ffe066 #ffeb95 #fff6c4 #fffbe2 #ffffff',[84,52,2]),
  silver:hue('은빛','#10101c #1c1e30 #2a2e44 #3b415c #525a78 #6c7694 #8994b0 #a5b0c8 #bfc9dc #d3dbe9 #e2e8f2 #edf1f8 #f5f8fc #fbfcfe #ffffff',[34,40,54]),
  copper:hue('구릿빛','#1e0a06 #34130a #4c1d0e #682a13 #873a1a #a64e24 #c26632 #d98045 #ea9a5c #f4b27a #fac79a #fddab8 #feead4 #fff5ea #ffffff',[78,34,10]),
  ruby:hue('루비 붉은빛','#16040e #2a0716 #3e0a1e #5a0c26 #760e2e #971235 #b8163c #d22446 #ec3250 #f6536a #ff7482 #ff9ca5 #ffc4c8 #ffe2e4 #ffffff',[86,5,20]),
  emerald:hue('에메랄드 초록','#04160e #08261a #0c3a26 #105236 #166c46 #1e8a58 #2aa868 #3ec47a #5cdc90 #82ecaa #a8f5c4 #c8fad8 #e0fde9 #f2fff6 #ffffff',[6,70,34]),
  sapphire:hue('사파이어 파랑','#060a24 #0c1440 #122060 #183084 #2046a8 #2a60c8 #387ee2 #529cf2 #74b8fa #98d0fe #b8e2ff #d2eeff #e6f7ff #f4fcff #ffffff',[8,42,92]),
  amethyst:hue('자수정 보라','#12061e #200c36 #321452 #481e72 #602c94 #7a3eb6 #9454d4 #ae70ea #c48ef8 #d6acff #e4c6ff #efdcff #f7ecff #fcf7ff #ffffff',[56,18,88]),
  amber:hue('호박빛','#1a0a04 #2c1005 #3e1606 #571f07 #702a08 #8c390a #a8480c #c4600f #e07818 #f09028 #ffa838 #ffc05e #ffd890 #ffecc4 #ffffff',[84,36,2]),
  rose:hue('하트 붉은빛','#1a0408 #320710 #4a0a14 #6a0e1b #8a1222 #ad1b2c #d02436 #e83746 #ff4a56 #ff6a72 #ff8a8e #ffadad #ffd0cc #ffe8e6 #ffffff',[92,8,20]),
  pink:hue('분홍빛','#22060f #3a0a1e #560e2a #741338 #941a46 #b42455 #d03266 #e84a7c #f66894 #fd88ac #ffa6c2 #ffc2d5 #ffdbe6 #ffeef3 #ffffff',[86,16,46]),
  mixed:hue('여러 빛깔 섞기','#1e1206 #341f07 #4a2c08 #683f0a #86520c #a56b0f #c48412 #da9c1b #f0b424 #f8ca45 #ffe066 #ffeb95 #fff6c4 #fffbe2 #ffffff',[60,42,34])
};
const MIXED={'loot.coin':['gold','silver','gold','copper'],'loot.gem':['ruby','emerald','sapphire','amethyst'],'loot.heart':['rose','pink','amethyst','amber']};

// ---- how a thing lies: nine numbers, a row each for right, up and toward us. `seen` is that from a little above, as the picture has it.
const seen=(m,down)=>{const c=cos(down),s=sin(down);return [m[0],m[1],m[2],m[3]*c-m[6]*s,m[4]*c-m[7]*s,m[5]*c-m[8]*s,m[3]*s+m[6]*c,m[4]*s+m[7]*c,m[5]*s+m[8]*c];};
const upright=(a,lean=0)=>chain(turn(0,0,1,lean),[cos(a),0,sin(a),0,1,0,-sin(a),0,cos(a)]);
/** A disc by how far it stands up, 0 flat to PI/2 on its edge, by where its axis points and by how far it has rolled. As the coin drop has it. */
const standing=(lean,way,roll)=>{
  const s=sin(lean),c=cos(lean),p=cos(way),q=sin(way),a=[s*p,c,s*q],e=[-q,0,p],g=[a[1]*e[2]-a[2]*e[1],a[2]*e[0]-a[0]*e[2],a[0]*e[1]-a[1]*e[0]],k=cos(roll),l=sin(roll),u=e.map((v,i)=>v*k+g[i]*l),v=g.map((w,i)=>w*k-e[i]*l);
  return [u[0],v[0],a[0],u[1],v[1],a[1],u[2],v[2],a[2]];
};
const unit=(x,y,z)=>{const l=hypot(x,y,z);return [x/l,y/l,z/l];},[LX,LY,LZ]=unit(-.552,.452,.702),[HX,HY,HZ]=unit(LX,LY,LZ+1);

// ---- the cuts of a stone, for one that is 1 wide from its middle to its rim: planes [right, up, near, how far out, whether it is of the crown]
const round_=(n,tip,far,off=0,top=1)=>Array.from({length:n},(_,i)=>{const a=(i+off)/n*TAU;return [cos(a)*sin(tip),cos(tip),sin(a)*sin(tip),far,top];});
/** The brilliant of the gem spin: a table, eight broad facets and eight steep ones between them, a girdle, and the same again down to the point. */
const BRILLIANT=(()=>{
  const crown=.434,girdle=.0566,deep=1.195,cs=atan2(crown,.35),ps=atan2(deep,1),out=[[0,1,0,crown+girdle,1]];
  for(let i=0;i<16;i++){const a=i*PI/8,half=i%2,c=half?cs+.16:cs,p=half?ps-.1:ps;
    out.push([sin(c)*cos(a),cos(c),sin(c)*sin(a),sin(c)*(half?1.012:1)+girdle*cos(c),1],[cos(a),0,sin(a),1,1],[sin(p)*cos(a),-cos(p),sin(p)*sin(a),sin(p)*(half?1.03:1)+girdle*cos(p),0]);}
  // its middle is half way between the table and the point
  return out.map(([x,y,z,d,t])=>[x,y,z,d+y*.38,t]);
})();
// the four of the chest and a splinter of the crystal shard
const ROUGH=[[0,1,0,.62,1],...round_(8,.82,.8),...round_(8,PI/2,.95,.5),...round_(8,2.22,.76,.5,0)];
const STEPPED=[[0,1,0,.55,1],[0,-1,0,.55,0],...[[1,0,.98],[-1,0,.98],[0,1,.66],[0,-1,.66],[.707,.707,.96],[-.707,.707,.96],[.707,-.707,.96],[-.707,-.707,.96]].flatMap(([x,z,d])=>[[x,0,z,d,1],[x*.72,.694,z*.72,d*.72+.24,1],[x*.72,-.694,z*.72,d*.72+.24,0]])];
const COLUMN=[[0,-1,0,1.02,0],...round_(6,PI/2,.6),...round_(6,.72,.92)].map(([x,y,z,d,t])=>[x,y,z,d,t]);
const SLIVER=[0,1,2,3].flatMap(k=>{const a=(k*90+[9,-12,14,-6][k])*PI/180,r=(k&1?.34:.46)*[1,.86,1.12,.94][k];return [[1,1.5,1],[-1,.95,0]].map(([s,l,t])=>{const q=unit(l*cos(a),s*r,l*sin(a));return [...q,q[1]*s*l,t];});});
const CUTS={round:p=>p.R*p.k>9?BRILLIANT:ROUGH,square:()=>STEPPED,column:()=>COLUMN,sliver:()=>SLIVER};
// how each of them comes to lie on the floor: how far it is tipped over, and how high its middle is then
const LIES={round:[.74,.72],square:[1.28,.74],column:[1.5,.6],sliver:[1.54,.4]},CUTS_MIXED=['round','square','column','round','square','round','sliver'];

// ---- a picture in the making
const FIFTH=fivefold(.645,.282),TINY=['.#.#. ##### .###. ..#..','.##.##. ####### ####### .#####. ..###.. ...#...'].map(m=>{const rows=m.split(' ');return rows.flatMap((row,j)=>[...row].map((v,i)=>v==='#'&&[i-(row.length>>1),j-(rows.length>>1)]).filter(Boolean));});
const making=x=>{
  const {put,form,k:{size}}=x,list=x.mixed?MIXED[x.material].map(n=>LOOTS[n].T):null,tones=p=>list?list[p.i%list.length]:x.T;
  const inks=(f,T,k,cold,cut)=>{const tone=v=>T[clamp(round(v-cold),2,14)];return {lay:(X,Y,v)=>{if(Y<=cut)put(f,X,Y,tone(v),k);},line:(X,Y)=>{if(Y<=cut)put(f,X,Y,T[1],k);}};};
  // the cells of one thing, by their tones; round it goes a dark line
  const board=(S,lay,line,X,Y)=>{
    const N=2*S+3,v=new Float32Array(N*N).fill(-1),id=new Int16Array(N*N);
    return {N,v,id,set(i,j,t,k=0){const o=(j+S+1)*N+i+S+1;v[o]=t;id[o]=k;},shut(ridge){
      for(let j=0;j<N;j++)for(let i=0;i<N;i++){
        const o=j*N+i;if(v[o]<0){if(i&&v[o-1]>=0||i<N-1&&v[o+1]>=0||j&&v[o-N]>=0||j<N-1&&v[o+N]>=0)line(X+i-S-1,Y+j-S-1);continue;}
        lay(X+i-S-1,Y+j-S-1,ridge?ridge(o,N,v,id):v[o]);
      }
    }};
  };
  /** A coin that lies as `m` says. A large one is struck as that of the coin spin, a small one as those of the coin drop. Gives back how much it flashes. */
  const coin=(f,p,px,py,m,{k=1,cut=1e9,cold=0,lit=0,down=.2,grow=1}={})=>{
    const R=p.R*size*grow;if(R<1.6||k<=0)return 0;
    const w=seen(m,down),[ux,vx,ax,uy,vy,ay,uz,vz,az]=w,side=az<0?-1:1,half=max(1,R*.222),S=ceil(R+half+1),big=R>=10,X=floor(px),Y=floor(py),{lay,line}=inks(f,tones(p),k,cold,cut),B=board(S,lay,line,X,Y);
    const light=(a,b,c)=>{const x=a*ux+b*vx+c*ax,y=a*uy+b*vy+c*ay,z=a*uz+b*vz+c*az,l=hypot(x,y,z)||1;return [(x*LX+y*LY+z*LZ)/l,max(0,(x*HX+y*HY+z*HZ)/l),y/l];};
    const lam=light(0,0,side)[0],rim=big?.779:.743,sweep=1.5-wrap(atan2(m[2],m[8])/PI+.167,1)*3,teeth=round(R*3);let shine=0;
    disc(w,R,half,S,(i,j,u,v,r)=>{
      const e=r/R,a=u*side/R,b=v/R,[deep,sx,sy]=form==='star'&&R>=4?FIFTH(a,b):form==='mark'?[.44-abs(a)-abs(b),a<0?-.7:.7,b<0?-.7:.7]:[-1,0,0];let n=[0,0],lift;
      if(e>rim){const q=big?(e-(rim+.1))/.107*.85:e>rim+.13?.75:-.35;n=[u/r*q,v/r*q];lift=big?1.1:1.7;}
      else if(deep>0){n=[sx*side*.62,sy*.62];lift=2.6-(big&&deep<.04?.6:0);}
      else{lift=big&&e<rim-.08?-1.5:-2;if(big&&side<0&&e>.36&&form==='star')lift+=sin(atan2(a,b)*20)>.1?.55:-.75;if(big&&form!=='plain'&&deep>-.075&&(sx*side*.6-sy*.8)>.1)lift-=1.3;}
      const [d]=light(n[0],n[1],side),[,g]=light(u/R*.22,v/R*.22,side),sp=g**(big?130:60),band=big?1.5*max(0,1-abs(a*.8+b*.6-sweep)*3.4):0;shine=max(shine,sp);
      B.set(i,j,mix((big?3.6+6*max(0,lam)+9.5*(d-lam):4+5.6*max(0,lam)+7.5*(d-lam))+lift+5.4*sp+band,13,lit));
    },(i,j,p,q,h)=>{
      const ring=atan2(q,p)*teeth/TAU,g=ring-floor(ring)<.5,lip=big&&abs(h)>half-1.05,t=big&&!lip?(g?-.62:.62):0,[d,s,up]=light(p-q*t,q+p*t,lip?h/half*.75:0);
      B.set(i,j,mix(big?3.3+6.6*max(0,d)+1.6*max(0,up)+(lip?1.5:g?-.7:.2)+2.4*max(0,d)**8:3.4+6*max(0,d)+3.4*s**12+(g?-.9:.4),13,lit));
    },px,py);
    B.shut();return shine;
  };
  // what is seen in a direction: a lamp up to the left, a little sky, and a faint warmth from below; and the way of a look through the stone, bent where it goes in and thrown back at most twice
  const round__=(x,y,z)=>{const k=max(0,x*LX+y*LY+z*LZ);return .1+.2*max(0,y)+.85*k*k*k+.25*max(0,x*.5-y*.5)**2;};
  const inside=(P,x,y,z,n)=>{
    const E=1.7,c1=n[2],k=c1/E-sqrt(1-(1-c1*c1)/E/E);let dx=n[0]*k,dy=n[1]*k,dz=n[2]*k-1/E,way=0,v=.05;
    for(let i=0;i<3;i++){
      const o=onward(P,x,y,z,dx,dy,dz,1e-6,-1e-3);if(!o)break;const q=P[o.k];x+=dx*o.t;y+=dy*o.t;z+=dz*o.t;way+=max(0,o.t);const c=q[0]*dx+q[1]*dy+q[2]*dz,s=E*E*(1-c*c);
      if(s<1&&i){const r=sqrt(1-s)-E*c;v=round__(dx*E+q[0]*r,dy*E+q[1]*r,dz*E+q[2]*r);break;}
      dx-=2*c*q[0];dy-=2*c*q[1];dz-=2*c*q[2];
    }
    return v*exp(-way*.14);
  };
  const cutOf=p=>form==='mixed'?CUTS_MIXED[p.i%7]:form;
  /** A stone that lies as `m` says: one looks into it, through its facets on to those behind. Gives back how much it flashes. */
  const gem=(f,p,px,py,m,{k=1,cut=1e9,cold=0,lit=0,down=.24,grow=1}={})=>{
    const R=p.R*size*grow;if(R<1.6||k<=0)return 0;
    const w=seen(m,down),kind=cutOf(p),P=CUTS[kind]({R,k:1}).map(([a,b,c,d,t])=>[w[0]*a+w[1]*b+w[2]*c,w[3]*a+w[4]*b+w[5]*c,w[6]*a+w[7]*b+w[8]*c,d,t]),far=kind==='sliver'?1.55:1.42,S=ceil(R*far),X=floor(px),Y=floor(py),{lay,line}=inks(f,tones(p),k,cold,cut),B=board(S,lay,line,X,Y);let shine=0;
    for(let j=-S;j<=S;j++)for(let i=-S;i<=S;i++){
      const x=(X+i+.5-px)/R,y=(py-Y-j-.5)/R,hit=between(P,x,y,1e-4);if(!hit)continue;const {z,face,next}=hit,n=P[face],d=max(0,n[0]*LX+n[1]*LY+n[2]*LZ);
      // every facet is a trifle domed, so that the lamp slides over it and on to the next
      const [a,b,c]=unit(n[0]+x*.2,n[1]+y*.2,n[2]),g=max(0,a*HX+b*HY+c*HZ),h=max(0,a*.38+b*.12+c*.917);shine=max(shine,g**90);
      B.set(i,j,mix(6.2*inside(P,x,y,z,n)+(n[4]?2.4:2)+5.8*d**1.5+4.8*g**(R>9?80:30)+3*h**110+1.2*g**14+(R<=9&&(next-z)*R<.8?1.2:0),13,lit),face);
    }
    // a ridge catches light where the facet above it or to its left ends
    B.shut(R>9?(o,N,v,id)=>v[o]+(v[o-1]>=0&&id[o-1]!==id[o]||v[o-N]>=0&&id[o-N]!==id[o]?1.8:0):null);return shine;
  };
  /** A heart: `yaw` turns it to the side, `roll` leans it over, b is how far it is thrown wide by a beat, `late(v)` the same for each height of it. left: how much of it is still filled. */
  const heart=(f,p,px,py,{yaw=0,roll=0,b=0,late,warm=0},{k=1,cut=1e9,cold=0,left=1,grow=1}={})=>{
    const R=p.R*size*grow;if(R<1.2||k<=0)return 0;const T=tones(p),X=floor(px),Y=floor(py),{lay,line}=inks(f,T,k,cold,cut);
    if(R<3.1&&left>=1){for(const [i,j] of TINY[R<2.4?0:1])lay(X+i,Y+j,i+j*1.1<-1?10:i+j>1?6:8);return 0;}
    const c=cos(roll),s=sin(roll),flat=form==='flat'||R<5||left<1,S=ceil(R*1.5)+1,B=board(S,lay,line,X,Y),wide=late??(()=>b),tall=R*(1-.1*b);
    if(flat){
      // as the lost heart has it: a face that is round at its rim and level in its middle. One that goes out is only its line, and that breaks up.
      const q=R*1.12/19,thin=max(.34,abs(cos(yaw)));
      for(let j=-S;j<=S;j++)for(let i=-S;i<=S;i++){
        const a=X+i+.5-px,d=Y+j+.5-py,v=(d*c-a*s)/q/(1-.1*b),u=(a*c+d*s)/q/thin/(1+.19*wide(-v/16)),e=heartDeep(u,v)*q;if(e<0)continue;
        if(left<1){if(e<(R<7?1.1:1.6)&&(left>.5||(i*3+j*5+80)%4>=(.5-left)*9))B.set(i,j,j+i<0?10:8);continue;}
        const p_=(heartSwell(u-.7,v)-heartSwell(u+.7,v))/1.4,r=(heartSwell(u,v-.7)-heartSwell(u,v+.7))/1.4,l=(-.5*(p_*c-r*s)-.62*(p_*s+r*c)+.6)/hypot(p_,r,1),gleam=((u+10.3)*.8-(v+10)*.6)**2/19+((u+10.3)*.6+(v+10)*.8)**2/5<1||R>9&&hypot(u+15,v+4.6)<1.5;
        B.set(i,j,(gleam?13.4:2.8+8*max(0,l)+(l<.2&&u+v>8?1.3:0))+warm);
      }
      if(left<1){for(let o=0;o<B.v.length;o++)if(B.v[o]>=0)lay(X+o%B.N-S-1,Y+floor(o/B.N)-S-1,B.v[o]);}else B.shut();
      return 0;
    }
    const cy=cos(yaw),sy=sin(yaw),K=R/1.14,LAMP=unit(-.55,.62,.56),MID=unit(LAMP[0],LAMP[1],LAMP[2]+1),e=.02;
    for(let j=-S;j<=S;j++)for(let i=-S;i<=S;i++){
      const a=X+i+.5-px,d=Y+j+.5-py,v=.12-(d*c-a*s)/tall*1.14,u=(a*c+d*s)/K/(1+.19*wide(v));if(v<-1.05||v>1.28||abs(u)>1.2)continue;
      const z=sunk(z=>plump(u*cy+z*sy,v,z*cy-u*sy)>0,1.05,.13,-.8,5);if(z===null)continue;
      const x=u*cy+z*sy,w=z*cy-u*sy,g0=plump(x+e,v,w)-plump(x-e,v,w),gy=plump(x,v+e,w)-plump(x,v-e,w),g2=plump(x,v,w+e)-plump(x,v,w-e),gx=g0*cy-g2*sy,l=hypot(g0,gy,g2)||1,nx=(gx*c+gy*s)/l,ny=(gy*c-gx*s)/l,nz=(g0*sy+g2*cy)/l;
      const lam=max(0,nx*LAMP[0]+ny*LAMP[1]+nz*LAMP[2]),shine=max(0,nx*MID[0]+ny*MID[1]+nz*MID[2]),low=max(0,nx*.62-ny*.6+nz*.1);
      B.set(i,j,3.3+6.6*lam**1.1+3.8*shine**(R<9?16:22)+3.4*shine**(R<9?50:90)+2.4*low**3+warm);
    }
    B.shut();return 0;
  };
  return {coin,gem,heart,tones,cutOf};
};
/** A glint, white in the middle and deep at the ends, so that it is seen on a pale ground too. */
const glint=(x,f,p,px,py,n,k=1)=>{n=round(n);if(n<1||k<=0)return;const T=x.tones(p);solid((f,X,Y,c)=>x.put(f,X,Y,c,k),f,px,py,n,{tip:T[8],mid:T[10],near:T[12],heart:T[14],corner:T[n>4?10:8]});x.shine(px+.5,py+.5,5+n*1.6,.14+.05*n);};
const isCoin=x=>x.material==='loot.coin',isGem=x=>x.material==='loot.gem',isHeart=x=>x.material==='loot.heart';
/** Draws one of them where it is, lying as `pose` says. A hard one that turns its face to the lamp throws a glint. */
const show=(x,f,p,px,py,pose,o={})=>{
  if((o.k??1)<=0)return;const R=p.R*x.k.size*(o.grow??1);
  const flash=isHeart(x)?x.heart(f,p,px,py,pose,o):x[isCoin(x)?'coin':'gem'](f,p,px,py,pose,o);
  if(!o.cold){x.shine(px,py,R*2.2,(isHeart(x)?.2+.3*(pose.b>0?pose.b:0):.14+.26*flash)*(o.k??1));if(flash>.72&&!o.lit&&!o.quiet&&R>4)glint(x,f,p,px-R*.45,py-R*.42,(R>10?6.5:4.4)*(flash-.6)/.4,o.k??1);}
};
/** One of them, dealt from its seed: how large it is, how it leans, about which way it tumbles, how it hangs in the air. */
const DEALT={
  'loot.coin':q=>({R:q.in(7,7.9),lean:q.in(-.34,.34),at:q()*TAU,ph:q()*TAU,axis:[q()-.5,q()*.5,q()-.5]}),
  'loot.gem':q=>({R:q.in(6.6,7.8),lean:q.in(-.4,.4),at:q()*TAU,ph:q()*TAU,axis:[q()-.5,q()*.5+.1,q()-.5]}),
  'loot.heart':q=>({R:q.in(5.6,7.6),lean:q.in(-.2,.2),at:q()*TAU,ph:q()*TAU,axis:[0,1,0]})
};
const sign=q=>q()<.5?-1:1;
/** So many of a material for a movement, each with six numbers of its own, `o`, for its way. */
const deal=(salt,counts)=>{
  const made=keep(key=>{const [material,seed]=key.split(' '),q=dice(+seed,salt+Object.keys(DEALT).indexOf(material)),n=counts[material];return Array.from({length:n},(_,i)=>({i,...DEALT[material](q),o:Array.from({length:6},()=>q())}));},8);
  return x=>made(x.material+' '+x.seed).filter(p=>x.keep(p.i));
};
/** How it lies when it has turned by `a`: a coin about its height, a stone upright or tumbling, and a heart only sways. */
const turned=(x,p,a,tumble=false)=>isHeart(x)?{yaw:.8*sin(a+p.at),roll:.2*sin(a+p.ph)+p.lean*.6}:tumble?chain(turn(...p.axis,a),upright(p.at,p.lean)):upright(a+p.at,p.lean*(isGem(x)?.7:1));
/** Its shadow on the floor, the wider and darker the nearer it is, and the light under it. */
const shade=(x,px,low,wide,k)=>{if(k>.02)for(let j=-2;j<=3;j++)for(let i=-ceil(wide);i<=wide;i++){const d=hypot((i+.5)/wide,j/(1.6+wide*.06));if(d<1)x.put(x.back,px+i,low+j,0xff0c0a0e,(d<.64?.62:.36)*k);}};

// ---- the movements
/** The beat of the healing heart: it draws together, is thrown wide, springs back and rings out. u is a part of a round. */
const beat=u=>{u=wrap(u+.09,1)-.09;if(u<-.035)return -.3*smooth(-.09,-.035,u);if(u<.004)return mix(-.3,1,smooth(-.035,.004,u));return exp(-(u-.004)*11.5)*cos((u-.004)*31)*(1-smooth(.28,.42,u));},LUB=.05,DUB=.245,pulse=ph=>beat(ph-LUB)+.5*beat(ph-DUB);
const TURNING=144,one=deal(4211,{'loot.coin':1,'loot.gem':1,'loot.heart':1}),winks=keep(seed=>{const q=dice(seed,4217);return Array.from({length:10},(_,i)=>({i,at:(i+q.in(-.3,.3))/10*TURNING,a:i*2.4+q()*.8,d:q.in(1.35,2.3),n:q.in(3.4,5.4)}));});
/** One large one that hovers over the floor and turns: a coin once in 48 pictures, a stone half round in 72, a heart that beats in between. What its faces throw glides over the floor. */
export const spin=x=>{
  const {X,F,t,k:{spread:s,size,land}}=x,p={...one({...x,keep:()=>true})[0],R:isCoin(x)?14:isGem(x)?15.6:14.4,at:0,lean:0},ph=t/(isCoin(x)?48:72),high=isGem(x)?38+3.6*sin(ph*TAU):isCoin(x)?34+4*sin(ph*TAU):36+2.4*sin(ph*TAU*2),py=F-high-max(0,size-1)*16,R=p.R*size,face=isCoin(x)?abs(cos(ph*TAU)):1;
  if(land>0){
    shade(x,X,F,(isCoin(x)?5+9*face:isGem(x)?15-(high-34)*.7:15)*size,min(1,land)*(1-(high-30)*.012));x.cast(X,F,R*1.7,.13*land);
    if(isCoin(x))for(const k of [0,1]){const u=wrap(t+3+k*24,48)/24,far=sin(PI*u);if(u<1)x.cast(X+mix(-25,25,u)*size,F,(11+7*(1-far))*size,smooth(0,.65,far)*.85*land);}
    if(isGem(x))for(let k=0;k<3;k++){const a=ph*TAU*2+k*TAU/3,near=.5+.5*cos(a);x.cast(X+sin(a)*19*size,F+cos(a)*2.4,(8+4*near)*size,smooth(.05,.9,near)*.9*land);}
  }
  if(isHeart(x)){const q=wrap(t/36,1),b=pulse(q);show(x,x.front,p,X,py,{yaw:.62*sin(ph*TAU),roll:.06*sin(ph*TAU+1),b,late:v=>pulse(q-.022*(1-v)*.5),warm:.9*max(0,b)});}
  else show(x,x.front,p,X,py,upright(ph*(isCoin(x)?TAU:PI)),{down:isCoin(x)?.17:.25});
  x.shine(X,py,R*2.6,.34);
  for(const w of winks(x.seed)){if(!x.keep(w.i))continue;const h=wrap(t-w.at,TURNING);if(h>=11)continue;const y=py+sin(w.a)*R*w.d*.8*s-h*.45;glint(x,x.front,{i:w.i},X+cos(w.a)*R*w.d*s,y>F-6?2*(F-6)-y:y,w.n*sin(h/11*PI)*min(1.5,size));}   // none of them under the floor
};
const RIMS=heartRim(96,i=>i/96*TAU),rimAt=a=>{const v=wrap(a/TAU*96,96),i=floor(v);return mix(RIMS[i],RIMS[(i+1)%96],v-i);};
/** A heart that beats twice in a round of 36 pictures, a strong beat and a weak one. Each throws off a ring that leaves with its outline and grows round. */
export const throb=x=>{
  const {X,F:Y,t,k:{spread:s,size}}=x,ph=t/36,b=pulse(ph),p={...one({...x,keep:()=>true})[0],R:14.4,i:0},T=x.tones(p),R=p.R*size;
  const ring=(k,to,power)=>{
    if(k>=1)return;const q=1-(1-k)**3,r=mix(R*1.05,R*(1+(to-1)*s),q),bend=smooth(0,.55,k),thick=(2.1*(1-k)+.7)*power,N=ceil(r*1.3)+3;
    for(let j=-N;j<=N;j++)for(let i=-N;i<=N;i++){const a=atan2(-j-.5,i+.5),d=hypot(i+.5,j+.5),off=abs(d-mix(rimAt(a)*r*.94,r,bend));if(off<thick/2&&.5+.5*cos(a*3+PI/2+k*1.2)>k*1.15-.25)x.put(x.back,X+i,Y+j,T[round(mix(11.5,7.5,k))]);}
    x.shine(X,Y,r*1.25,.4*power*(1-k));
  };
  ring(wrap(ph-DUB,1)/.25,1.75,.64);ring(wrap(ph-LUB,1)/.31,2.45,1);
  show(x,x.front,p,X,Y,{yaw:.18*sin(ph*TAU),b,late:v=>pulse(ph-.022*(1-v)*.5),warm:.9*max(0,b)});x.shine(X,Y,R*2.8,.34+.24*max(0,b));
  const g=wrap(ph-.12,.5);if(g<.12)glint(x,x.front,p,X-R*.5,Y-R*.56,5*sin(g/.12*PI)*min(1.6,size));
};

// a coin after its last strike: it leans, circles and rings down ever quicker, or rolls away on its edge and topples. As the coin drop has them.
const TEMPER=[
  {keep:[.4,.36],lean:1.5,up:15,fall:13,turn:[.02,.95],roll:30},{keep:[.27],lean:.62,up:0,fall:13,turn:[.7,1.1],roll:3},{keep:[.43],lean:1.46,up:15,fall:15,turn:[.62,1.15],roll:2},{keep:[.58,.52,.45],lean:.5,up:0,fall:9,turn:[.8,1.1],roll:2},
  {keep:[.46,.42],lean:1.05,up:0,fall:16,turn:[.45,1.1],roll:7},{keep:[.36,.4],lean:1.5,up:12,fall:14,turn:[-.02,-.95],roll:24},{keep:[.5,.38],lean:.8,up:0,fall:13,turn:[-.6,-1.1],roll:5}];
const STONES=[{keep:[.36,.24]},{keep:[.3]},{keep:[.4,.26,.2]},{keep:[.33,.2]}],SOFT={keep:[.42,.3]},G=820*2/900,DOWN=.44,CP=cos(DOWN);
const spilt=deal(4229,{'loot.coin':12,'loot.gem':9,'loot.heart':7});
/** The whole way of everything that is spilt, once for a set of settings: every flight from strike to strike, how it lies when it is still, and when it goes. */
const spilling=keep(key=>{
  const [material,seed,s,land,life,size,form]=key.split(' '),x={material,seed:+seed,keep:()=>true},L=spilt(x),n=L.length,q=dice(+seed,4231),order=L.map((_,i)=>[q(),i]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]),coin=material==='loot.coin',gem=material==='loot.gem',bounce=+land;
  const ways=L.map((p,i)=>{
    const [a,b,c,d,e,g]=p.o,R=p.R*size,half=R*.222,side0=((i+.5)/n-.5)*2,w=-PI/2+side0*.8+(a-.5)*.2,v=15+5*b,t=coin?TEMPER[order[i]%7]:gem?STONES[order[i]%4]:SOFT,flights=[],kind=form==='mixed'?CUTS_MIXED[p.i%7]:form;
    // a heart is light: it is thrown as high, is soon held by the air and sinks slowly, from side to side
    const g_=coin||gem?G*(gem?1.08:1):.92,vx=cos(w)*v*.42*s,vy=abs(sin(w))*v*(coin?1:gem?.97:.72),low=coin?R*.8:gem?R*.72:R*.98,rests=coin?R*sin(t.lean)+half*cos(t.lean):gem?R*(LIES[kind]??LIES.round)[1]:R*.98;
    let T=.8+3*c,X=(d-.5)*14,Y=16,V=vy,U=vx;const born=T;
    if(coin||gem)for(let k=0;k<=t.keep.length;k++){
      const last=k===t.keep.length||bounce<=0,ground=last?rests:low,go=(V+sqrt(max(0,V*V+2*g_*(Y-ground))))/g_;flights.push({t:T,x:X,y:Y,vx:U,vy:V,end:T+go});
      T+=go;X+=U*go;Y=ground;const hit=g_*go-V,own=t.keep[k]??0,back=min(.82,own*(.35+.65*bounce));V=hit*back;U*=(gem?.45:.7)*(back?min(1.6,own/back):1);if(last)break;   // from a hard floor it springs up higher, not further
    }else{const up=V/g_,top=Y+V*up/2,fall=(top-rests)/2.3+3,x1=X+U*(up+(1-exp(-fall*.16))/.16);flights.push({t:T,x:X,y:Y,vx:U,vy:V,up,top,end:T+up+fall});T+=up+fall;X=x1;}
    const side=U<0?-1:1,way=coin?(t.lean>1.4&&t.roll>9?PI/2+.12*side:e*TAU):e*TAU,roll=coin?t.roll*side*min(1.3,s):0,spin=(.3+.2*g)*(q()<.5?-1:1);
    // backwards from how it lands: before each strike it turned about an axis of its own
    let m=coin?standing(t.lean,way,p.ph):gem?chain(turn(0,0,1,(e<.5?-1:1)*(LIES[kind]??LIES.round)[0]),upright(p.ph)):null;const still=m;
    if(m)for(let k=flights.length-1;k>=0;k--){const o=q()*PI,f=flights[k];f.m=m;f.axis=[cos(o),sin(o),q()-.5];f.spin=spin*(k?1.15:1)*(k&1?-1:1);m=chain(turn(...f.axis,-f.spin*(f.end-f.t)),m);}
    return {p,temper:t,g_,flights,born,rest:T,x:X,rests,way,side,roll,still,low,deep:round((((i*.6180339887+.2)%1)-.5)*17),out:0,sway:7+7*a,sw:.13+.04*b,k:q()};
  });
  // they come to lie side by side: whoever would end on top of another rolls a little less or further
  for(let r=0;r<24;r++){const row=[...ways].sort((a,b)=>a.x+a.roll-b.x-b.roll);for(let i=1;i<n;i++){const a=row[i-1],b=row[i],apart=abs(a.deep-b.deep)>9?.55:1,gap=((a.p.R+b.p.R)*size*1.16)*apart-(b.x+b.roll-a.x-a.roll);if(gap>0){a.roll-=gap*.4;b.roll+=gap*.4;}}}
  for(const w of ways)if(!coin){for(const f of w.flights)f.slide=w.roll/w.flights.length;}
  [...ways].sort((a,b)=>a.k-b.k).forEach((w,i)=>w.out=max(w.rest+7,40+26*life+i/n*18));
  return ways;
},6);
const STILL=8;
/** Thrown up out of one point, down on the floor, up again as often as its weight lets it, and still. Then they go one after another. */
export const spill=x=>{
  const {X,F,t,k:{spread:s,land,life,size}}=x,L=spilling([x.material,x.seed,s,land,life,size,x.form].join(' ')),floor_=land>0,end=x.frames;
  const list=L.filter(w=>x.keep(w.p.i)&&t>=w.born).map(w=>{
    const {p,flights}=w,out=min(w.out,end-STILL);let f=flights[0];for(const g of flights)if(t>=g.t)f=g;
    let px,y,m=w.still,lit=0,pose=null;
    if(t<w.rest||!floor_){
      const h=t-f.t;
      if(isHeart(x)){
        const a=max(0,h-f.up),held=(1-exp(-a*.16))/.16,sway=smooth(0,14,a)*(floor_?1-smooth(w.rest-9,w.rest,t):1);px=f.x+f.vx*(min(h,f.up)+held)+w.sway*sway*(sin(w.sw*t+p.ph)-0);y=h<f.up?f.y+f.vy*h-.5*w.g_*h*h:f.top-2.3*max(0,a-3*(1-exp(-a/3)));px+=(f.slide??0)*clamp(h/(f.end-f.t));
        pose={yaw:.7*sin(w.sw*t+p.at),roll:.26*sway*cos(w.sw*t+p.ph)};
      }else{px=f.x+f.vx*h+(f.slide??0)*(flights.indexOf(f)+clamp(h/(f.end-f.t)));y=f.y+f.vy*h-.5*w.g_*h*h;m=chain(turn(...f.axis,f.spin*(t-f.end)),f.m);}
    }else{
      const h=t-w.rest;px=w.x+(isCoin(x)?0:w.roll);y=w.rests;
      if(isCoin(x)){
        const q=w.temper,R=p.R*size,half=R*.222,u=min(h,q.up+q.fall),fall=clamp((u-q.up)/q.fall),lean=q.lean*(1-.06*min(1,u/max(1,q.up)))*(1-fall)**.72,quick=fall*q.fall,way=w.way+w.side*(q.turn[0]*min(u,q.up)+q.turn[0]*quick+(q.turn[1]-q.turn[0])*quick*fall*.5)+(q.roll>9?w.side*.5*smooth(0,1,u/(q.up+1)):0),far=w.roll*(1-(1-u/(q.up+q.fall))**2.1);
        px=w.x+far;y=R*sin(lean)+half*cos(lean);m=standing(lean,way,p.ph-far/R*(q.lean>1.4?1:.3));
      }else if(isGem(x)){const r=.2*exp(-h*.3)*cos(h*.9);m=chain(turn(0,0,1,r),w.still);}   // it rocks on its facet
      else{const v=2.6*min(1.6,land),up=2*v/.62,a=h<up?v*h-.31*h*h:h<up*1.5?v*.5*(h-up)-.31*(h-up)**2:0,sq=h<up*1.5?0:-.5*exp(-(h-up*1.5)*.35)*cos((h-up*1.5)*.8);y+=max(0,a);pose={yaw:.5*sin(p.at)*exp(-h*.08),roll:0,b:sq+pulse((t+p.at*6)/36)*.45*smooth(up*1.5,up*1.5+8,h)};}
    }
    // its last hop
    const k=clamp((t-out+5)/5);if(k>0&&floor_){y+=(isHeart(x)?16:11)*sin(k*PI*.62);if(isCoin(x)){m=chain(turn(0,1,0,k*2.2),chain(turn(1,0,.2,1.5*smooth(0,.8,k)),m));lit=k*k;}else if(isGem(x)){m=chain(turn(0,1,.2,k*1.6),m);lit=.8*k*k;}}
    return {w,p,px,y,m,pose,lit,k,out};
  });
  for(const {w,px,y,k} of list){if(!floor_||k>=1)continue;const near=1/(1+max(0,y-w.low)*.035);shade(x,X+px,F+w.deep,w.p.R*size*(.62+.38*near),near*min(1,land));if(!isHeart(x)&&near>.3)x.cast(X+px,F+w.deep,w.p.R*size*1.7,.16*near*land);}
  for(const {w,p,px,y,m,pose,lit,k,out} of [...list].sort((a,b)=>a.w.deep-b.w.deep)){
    const f=w.deep<-3?x.back:x.front,up=y-min(max(0,y),w.p.R*size)*(1-CP),py=F+w.deep-up,gone=floor_?1:1-smooth(0,1,(-y-4)/38),age=t-out;
    if(age<0)show(x,f,p,X+px,py,isHeart(x)?pose:m,{k:gone*smooth(-.6,.8,t-w.born),down:DOWN,lit,quiet:t<w.rest&&!isHeart(x)&&t-w.born<4,left:isHeart(x)?1-smooth(.35,1,k)*.75:1});
    else if(floor_&&age<STILL)if(isHeart(x))x.heart(f,p,X+px,py-6-age*1.4,{},{left:.55-age*.08,k:1-age/STILL,grow:1+age*.02});
      else{glint(x,f,p,X+px,py,[10,8,5,2][floor(age)]??0);const r=5+15*(1-(1-age/6)**2);if(age<6)for(let i=0;i<72;i++){const a=i/72*TAU;if(grain(i*7+p.i*9,floor(age)*9)>age/6*1.1)x.put(f,X+px+cos(a)*r,F+w.deep+sin(a)*r*.42,x.tones(p)[age<2?10:age<4?8:6]);}}
    // the tink at each strike
    if(floor_&&!isHeart(x))w.flights.forEach((g,i)=>{const h=t-ceil(g.end);if(h<0||h>4)return;const X1=g.x+g.vx*(g.end-g.t)+(g.slide??0)*(i+1);glint(x,f,p,X+X1+w.side*3,F+w.deep-4-h,6*(1-h/5)*(i?.7:1)*min(1.3,.5+.5*land));});
  }
  if(t<9){x.shine(X,F-14,64*s**.5,.55*exp(-t/3));if(t<3)glint(x,x.front,{i:0},X,F-14,[13,10,5][floor(t)]);}
};
// one half, a quarter, three quarters, an eighth: near and far by turns round the place, so that no side is left empty
const halves=i=>{let v=0;for(let b=.5;i>0;i>>=1,b/=2)if(i&1)v+=b;return v;};
const flung=deal(4241,{'loot.coin':13,'loot.gem':11,'loot.heart':11}),FLUNG=34;
/** Out of what was hit to all sides, and down as each is heavy. There is no floor: they are gone before they are far. */
export const burst=x=>{
  const {X,F:Y,t,k:{spread:s,life}}=x,L=flung(x),n=L.length;
  for(const p of L){
    const [a,b,c,d,e]=p.o,h=(t+.6)/life-c*1.4;if(h<=0)continue;const end=20+10*d+(isHeart(x)?3:0),u=h/end;if(u>=1.12)continue;
    const at=p.i*3%n,w=(at+a*.6)/n*TAU,far=38+56*halves(at)+8*b,go=1-exp(-(isHeart(x)?.2:.13)*h),q=min(h,end),fall=isHeart(x)?-.028*q*q+.5*q*0:(isGem(x)?.19:.165)*q*q,px=X+cos(w)*(4+far*go)*s+(isHeart(x)?6*sin(q*.24+p.ph)*smooth(3,14,q):0),py=Y+sin(w)*(4+far*.82*go)*s-(isHeart(x)?4:20)*go+fall;
    if(u>=1){glint(x,x.front,p,px,py,u<1.05?5:3);continue;}
    show(x,c<.42?x.back:x.front,p,px,py,turned(x,p,h*(isHeart(x)?.26:.34+.16*e)*sign(()=>e),true),{grow:.5+.5*smooth(0,3,h),left:isHeart(x)?1-smooth(.68,1,u):1,lit:isHeart(x)?0:smooth(.86,1,u)*.8});
  }
  x.shine(X,Y,80*s**.5,.5*exp(-t/4));if(t<3)glint(x,x.front,{i:0},X,Y,[15,11,6][floor(t)]);
};
const called=deal(4253,{'loot.coin':12,'loot.gem':9,'loot.heart':9}),HANG=9,TRIP=9,GAP=2.3;
/** They hop up in a loose heap at the side, hang, and are drawn into the place it is hung up by one after another, each on a curve and quicker the nearer it is. As the coin collect has it. `turn` says which way they go. */
export const gather=x=>{
  const {X,F:Y,t,turn:dir,k:{spread:s,life}}=x,L=called(x),n=L.length,c=cos(dir),z=sin(dir);let last=99;
  const heap=(p,h)=>{const [a,b,d,e]=p.o,q=sqrt((p.i+.4)/n),w=p.i*2.39996,k=1-(1-clamp(h/7))**2.2;return [(-104+cos(w)*q*34*k)*s,(sin(w)*q*38*k)*s-10*k+2.4*sin(h*.3+p.ph)*smooth(5,9,h)];};
  const at=(p,h,go)=>{
    if(h<=go)return heap(p,h);const [x0,y0]=heap(p,go),u=clamp((h-go)/TRIP),slow=isGem(x)?.08:isHeart(x)?.3:.16,v=u*(slow+(1-slow)*u),w=1-v,bow=(p.i%2?1:-1)*(16+20*p.o[4]);
    return [x0*w*w+(x0*.62)*2*v*w,y0*w*w+(y0*.7-bow*s-14)*2*v*w];
  };
  for(const p of L){
    const h=t+1-p.o[0]*1.5,go=(HANG+p.i*GAP)*life,hit=go+TRIP,age=h-hit;if(h<0)continue;
    if(age>=0){last=min(last,age);continue;}
    const place=h=>{const [a,b]=at(p,h,go);return [X+c*a-z*b,Y+z*a+c*b];},[px,py]=place(h),u=clamp((h-go)/TRIP),f=p.o[5]<.35?x.back:x.front;
    if(h>go){const T=x.tones(p),N=9;for(let i=0;i<N;i++){const [a,b]=place(max(go,h-i*.42)),[e,g]=place(max(go,h-(i+1)*.42));trail((f,X,Y,c,k)=>x.put(f,X,Y,c,k),f,a,b,e,g,0,()=>T[i<3?10:i<6?8:6],(1-i/N)*u,{thin:.05});}}
    show(x,f,p,px,py,turned(x,p,h*(isHeart(x)?.24:.3),!isCoin(x)),{grow:(.3+.7*smooth(0,3,h))*(1-.3*u*u),lit:isHeart(x)?0:.4*u});
  }
  // each that comes in makes the place light up
  if(last<6){glint(x,x.front,{i:0},X,Y,9*(1-last/6));const r=4+last*2.6;for(let i=0;i<60;i++){const a=i/60*TAU;if(sin(a*6)>-.45)x.put(x.front,X+cos(a)*r,Y+sin(a)*r,x.T[10],1-last/6);}x.shine(X,Y,34,.6*(1-last/6));}
};
const RISING=72,rising=deal(4259,{'loot.coin':8,'loot.gem':8,'loot.heart':11});
/** Up from beside a body, some of them behind it, and out: a heart sways and goes out as an empty line, a coin spins ever slower and is gone in a flash. Without a seam. */
export const rise=x=>{
  const {X,F,k:{spread:s}}=x,L=rising(x),n=L.length;
  for(const p of L){
    const [a,b,c,d,e]=p.o,life=44+14*d,h=wrap(x.t-(p.i+a*.7)/n*RISING,RISING);if(h>=life+5)continue;
    const u=min(1,h/life),side=p.i%2?1:-1,f=p.i%3===0?x.back:x.front,soft=isHeart(x),go=soft?u:1-(1-u)**1.7,px=X+side*(8+20*b+(5+20*c)*u**(.7+e))*s+(soft?3.6:1)*sin(h*TAU/RISING*2+p.ph)*smooth(0,.3,u),py=F-14-34*e-(soft?66+20*d:74+24*d)*go;
    if(h>=life){if(!soft)glint(x,f,p,px,py,5*(1-(h-life)/5));continue;}
    const angle=isCoin(x)?14*(1-(1-u)**2)+p.at:h*.09;
    show(x,f,p,px,py,turned(x,p,soft?h*TAU/RISING*2:angle),{grow:smooth(0,9,h)*(soft?.86:.8),cold:f===x.back?1.4:0,left:soft?1-smooth(.62,1,u):1,lit:soft?0:smooth(.88,1,u)*.7,quiet:true});
  }
};
const ROUND=96,ringed=deal(4261,{'loot.coin':6,'loot.gem':6,'loot.heart':6});
/** Round a body on a tilted ring, the far half of it behind the body. Without a seam. */
export const orbit=x=>{
  const {X,F,t,k:{spread:s,size}}=x,L=ringed(x),n=L.length;
  for(const p of [...L].sort((a,b)=>sin(t/ROUND*TAU+a.i/n*TAU)-sin(t/ROUND*TAU+b.i/n*TAU))){
    const a=t/ROUND*TAU+p.i/n*TAU,z=sin(a),near=(z+1)/2,px=X+cos(a)*46*s,py=F-46+z*13*s-cos(a)*4*s+2.4*sin(a*2+p.ph);
    show(x,z<0?x.back:x.front,p,px,py,turned(x,p,t/ROUND*TAU*(isCoin(x)?2:1),isGem(x)&&x.form==='sliver'),{cold:z<0?1.6:0,grow:(isHeart(x)?.84:.9)+.16*near});
  }
};
// ---- the seamless sample: three of them side by side that turn where they are
const three=deal(4271,{'loot.coin':3,'loot.gem':3,'loot.heart':3});
const resting=x=>{for(const p of three(x)){const u=x.t/BOARD.frames,k=p.i-1,b=pulse(u*2+p.i*.16);show(x,x.front,{...p,R:p.R*1.7,at:p.i*.9,lean:k*.12},x.X+k*52,x.F-46+3*sin(u*TAU+p.i*1.9)-(k?0:8),isHeart(x)?{yaw:.5*sin(u*TAU+p.i),roll:-k*.16,b:b*.8,warm:.6*max(0,b)}:upright(u*TAU*(isGem(x)?.5:1)+p.i*.9,-k*.12));}};

/** id → {name,from,note,begins,draw(x)}. `from` are the finished effects that have it in them: the lists can be searched by their names. */
export const LOOT_MATERIALS=[
  {id:'loot.coin',name:'동전',tint:'gold',from:['pickups/coin-spin','spawn/coin-drop'],
    note:'앞뒤 무늬와 톱니 옆면이 있는 두꺼운 동전입니다. 돌면 빛이 앞면을 스치고, 떨어지면 튀거나 굴러가다 넘어집니다.',begins:'loot.spill',draw:resting},
  {id:'loot.gem',name:'보석',tint:'ruby',from:['pickups/gem-spin','pickups/crystal-shard','pickups/chest-open'],
    note:'면을 깎은 보석입니다. 앞면 너머로 뒷면이 비치고, 면이 빛 쪽으로 돌 때 반짝입니다. 무거워서 낮게 튀고 구르지 않습니다.',begins:'loot.spill',draw:resting},
  {id:'loot.heart',name:'하트',tint:'rose',from:['pickups/heart-pickup','status/charmed','ui/heart-lost','holy/heal','ui/health-bar-hit'],
    note:'부푼 하트입니다. 두 번씩 뛰고, 가볍게 흔들리며 떠오르다 테두리만 남기고 사라집니다.',begins:'loot.beat',draw:resting}
].map(m=>({group:'loot',users:[],loot:true,...m}));
export const LOOT_FORMS={
  'loot.coin':{name:'동전 무늬',values:{star:'별',mark:'마름모',plain:'무늬 없음'}},
  'loot.gem':{name:'깎은 모양',values:{round:'둥근 보석',square:'네모난 보석',column:'육각 결정',sliver:'깨진 조각',mixed:'여러 모양 섞기'}},
  'loot.heart':{name:'하트 모양',values:{plump:'통통한 하트',flat:'납작하게 깎은 하트'}}
};
export const LOOT_KNOBS={
  land:{name:'바닥 반응',min:0,max:2,step:.1,value:1,hint:'바닥에서 튀는 높이와 그림자, 비친 빛의 세기. 0이면 바닥이 없는 것처럼 지나가거나 떠 있습니다'},
  turn:{name:'방향',min:-180,max:180,step:5,value:0,unit:'°',hint:'빨려 가는 쪽. 0이면 왼쪽에서 오른쪽으로 날아갑니다'},
  edge:{name:'어두운 테',min:0,max:1,step:.1,value:0,always:true,hint:'밝은 배경이나 겹친 빛 위에서 모양이 보이게 두르는 어두운 선'}
};
const PIECES=['size','spread','amount','life'],ALL=['loot.coin','loot.gem','loot.heart'];
export const LOOT_MOTIONS=[
  {id:'loot.spin',name:'떠서 돎',note:'하나가 바닥 위에 크게 떠서 돕니다. 바닥에 그림자가 지고, 동전과 보석은 비친 빛이 미끄러집니다. 4.8초마다 이음새 없이 되풀이됩니다.',materials:ALL,knobs:['size','spread','amount','land'],round:true,at:'floor',W:340,H:240,X:170,Y:202,frames:()=>TURNING,draw:x=>spin(x)},
  {id:'loot.beat',name:'두근거림',note:'세게 한 번, 약하게 한 번 뛰고 하트 모양 파동을 냅니다. 1.2초마다 이음새 없이 되풀이됩니다.',materials:['loot.heart'],knobs:['size','spread'],round:true,at:'middle',W:360,H:360,X:180,Y:180,frames:()=>36,draw:x=>throb(x)},
  {id:'loot.spill',name:'튀어 올라 쏟아짐',note:'한 점에서 솟았다가 바닥에 떨어져 무게대로 튀고, 멈춘 뒤 하나씩 사라집니다. 처치 보상이나 상자에 씁니다.',materials:ALL,knobs:[...PIECES,'land'],strays:true,at:'floor',W:860,H:330,X:430,Y:250,shows:18,frames:life=>ceil(66+26*life),draw:x=>spill(x)},
  {id:'loot.burst',name:'맞은 점에서 튐',note:'맞은 자리에서 사방으로 튀어 나가 떨어지다가 사라집니다. 바닥이 없는 공중에 씁니다.',materials:ALL,knobs:PIECES,at:'middle',W:560,H:620,X:280,Y:270,shows:8,frames:life=>ceil(FLUNG*life)+1,draw:x=>burst(x)},
  {id:'loot.gather',name:'빨려 들어감',note:'옆에서 떠올랐다가 하나씩 기준점으로 빨려 들어가고, 닿을 때마다 반짝입니다. 획득 연출에 씁니다.',materials:ALL,knobs:[...PIECES,'turn'],at:'middle',W:760,H:760,X:380,Y:380,shows:20,frames:life=>ceil((HANG+11*GAP)*life+TRIP+8),draw:x=>gather(x)},
  {id:'loot.rise',name:'떠오름',note:'대상 둘레에서 떠올라 사라집니다. 하트는 테두리만 남기고, 동전과 보석은 반짝이며 사라집니다. 이음새 없이 되풀이됩니다.',materials:ALL,knobs:['size','spread','amount'],round:true,at:'floor',W:320,H:260,X:160,Y:222,frames:()=>RISING,draw:x=>rise(x)},
  {id:'loot.orbit',name:'둘레를 돎',note:'기운 고리를 따라 대상을 돕니다. 뒤쪽은 대상 뒤에 그립니다. 이음새 없이 되풀이됩니다.',materials:ALL,knobs:['size','spread','amount'],round:true,at:'floor',W:320,H:240,X:160,Y:176,frames:()=>ROUND,draw:x=>orbit(x)}
].map(m=>({loot:true,...m}));

/** One picture of a movement or of a sample. `material` is one of LOOT_MATERIALS; an unknown `tint` is the colour the material starts with. */
export function lootPicture({W,H,X,Y,draw,frame,frames},material,{seed=1,tint,size=1,spread=1,amount=1,life=1,form,land=1,turn=0,edge=0}={}){
  const mine=LOOT_MATERIALS.find(m=>m.id===material),mixed=tint==='mixed',{T}=LOOTS[mixed?mine.tint:tint]??LOOTS[mine.tint],{lamp}=LOOTS[tint]??LOOTS[mine.tint],on=sheet(W,H,lamp);let floorLight=null;
  if(frame!==null){
    const x={...on,W,H,t:frame,seed,material,T,mixed,form:form??Object.keys(LOOT_FORMS[material].values)[0],turn:turn*PI/180,X,F:Y,frames:frames?.(life)??0,k:{size,spread,amount,life,land},keep:amount>=1?()=>true:i=>(i*.6180339887+.37)%1<amount,
      cast(px,py,rx,k){if(k<=0)return;floorLight??=new Float32Array(W*H);caught((i,j,b)=>{if(i>2&&j>2&&i<W-3&&j<H-3)floorLight[j*W+i]+=b*k;},px,rx,py+.7,floor(py)-3,floor(py)+3);}};
    draw(Object.assign(x,making(x)));
  }
  if(edge>0)on.outline(T[0],edge);
  on.develop();
  // what the faces throw on the floor is light and nothing else
  if(floorLight){const L=on.front.light,[r,g,b]=lamp.map(v=>218*(.08+.92*v/max(...lamp)));for(let o=0;o<W*H;o++){const v=min(1,floorLight[o]),l=L[o];if(v>.01)L[o]=min(255,(l&255)+round(r*v))|min(255,(l>>>8&255)+round(g*v))<<8|min(255,(l>>>16&255)+round(b*v))<<16;}}
  return {back:on.back,front:on.front};
}
