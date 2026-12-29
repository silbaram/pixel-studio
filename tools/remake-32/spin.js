// A second drawing of melee/spin-slash, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the blade that runs once round the waist on a tilted ring, from the front right up behind
// the body, down on the left and back across the front; closed in the seventh frame; teal and white, gold sparks along
// the turn, the slight slant to the right; 24 frames, nothing outside of them.
// New: the ring has a near and a far side. In front the band is broad, bright and close, behind it is a thin dark line,
// seen almost on edge. The blade runs into its own beginning and recoils: the ring jumps outward and dips, two waves
// run back round it from there, and it falls apart into bows that slide on the way they were going.
// `halves` gives what is behind a body and what is in front of it apart, `render` puts the one over the other.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=416,H=208,OX=208,OY=168,LAST=24,{sin,cos,floor,round,min,max,abs,hypot,exp,atan2,PI}=Math,TAU=PI*2;
const TEAL=ramp('#081f30 #0b3048 #104860 #14637e #1a809b #279eb8 #3bbcd4 #5bd4e6 #88e6f0 #b4f2f6 #d8faf9 #eefdfc #ffffff'),teal=v=>TEAL[clamp(round(v),0,12)];
const HOT=ramp('#4a1408 #8a2a0c #c8440f #f2561d #ff8a2a #ffb43c #ffe26b #fff3a6 #fffbe0'),hot=v=>HOT[clamp(round(v),0,8)];

// the ring: radius, how flat it lies, how much its inner side is raised, where it begins. The edge goes round in 5.1
// frames, fast at first; `turned` is the way made, in radians, `passed` the moment when it came by
const R=92,FLAT=.27,LIFT=.19,SLANT=-.1,BEGIN=.5,SW=5.1;
const turned=t=>TAU*(1-(1-clamp(t/SW))**1.6),passed=u=>SW*(1-(1-clamp(u/TAU))**.625);
// the recoil after the ring has closed: out, down and askew, and back again
const recoil=t=>{const a=t-5.6;return a<0?[0,0,0]:[12*(1-exp(-.55*a)),4.5*exp(-.42*a)*sin(1.25*a),.045*exp(-.4*a)*sin(1.1*a+.5)];};
// a point of it, `u` along the way and `r` from the middle; the last number is how near it is, from -1 to 1
const place=(u,r,rim,[,dip,askew])=>{
  const a=BEGIN-u,near=sin(a),p=1+.1*near*r/R,x=cos(a)*r*p,y=(near*r*FLAT-LIFT*(rim-r))*p,c=cos(SLANT+askew),s=sin(SLANT+askew);
  return [OX+x*c-y*s,OY-34+dip+x*s+y*c,near];
};
// a spot on the rim, which way the blade goes there, and to which side something thrown off it flies free of the ring
const along=(u,rim=R,jolt=[0,0,0])=>{const [x,y]=place(u,rim,rim,jolt),[x2,y2]=place(u+.03,rim,rim,jolt);const way=atan2(y2-y,x2-x),near=sin(BEGIN-u);return {x,y,way,near,off:near>.3||cos(way)*(y-OY+34)-sin(way)*(x-OX)<0?-1:1};};

const plan=keep(seed=>{
  const q=dice(seed,6),end=along(0);
  return {u:q()*256,v:q()*256,end,
    // the bows the ring falls apart into: where, how long, how far from it, how fast they still are
    bows:Array.from({length:9},(_,i)=>{const at=(i+q.in(.1,.9))/9*TAU;return {at,long:q.in(.5,1.25),off:q.in(-17,5),wide:q.in(3,8.5),go:q.in(.05,.13),t0:q.in(6.4,7.4),life:q.in(6,12.5),tilt:q.in(-.03,.03)};}),
    chips:Array.from({length:15},(_,i)=>{const u=TAU*(i+q.in(.1,.9))/15,p=along(u);return {...p,a:p.way+p.off*q.in(.1,.6)*(p.near<0?1:.6),far:q.in(12,42)*(p.near<0?.7:1),hold:q.in(.18,.34),t0:passed(u)+q.in(.2,1),life:q.in(5,11),long:q.in(4,11)*(p.near<0?.7:1),beat:q.in(.45,.95),turn:q()*6.28};}),
    sparks:[...Array.from({length:12},()=>({...end,a:end.way+q.in(-.5,.32),far:q.in(40,112),hold:q.in(.26,.4),t0:q.in(5,5.8),life:q.in(4.5,10.5),long:q.in(9,21),fat:q()<.55})),
      ...Array.from({length:9},(_,i)=>{const p=along(.2+4.3*(i+q())/9);return {...p,a:p.way+p.off*q.in(.15,.6),far:q.in(18,58)*(p.near<0?.7:1),hold:q.in(.3,.48),t0:q.in(5.2,6.6),life:q.in(4,8.5),long:q.in(6,15)*(p.near<0?.7:1),fat:p.near>0&&q()<.4};})],
    glints:Array.from({length:4},(_,i)=>{const p=along(TAU*(i*.61+q()*.2),R+q.in(0,8));return {...p,t0:8.4+i*2.5+q.in(0,1.2),life:q.in(3,5),size:q.in(5,8.5)-i*.7};})};
});

const layer=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H),white:new Uint8Array(W*H),glow:new Float32Array(W*H)});
export function halves(n,seed=3){
  const back=layer(),front=layer(),t=floor(n),out={back:{w:W,h:H,color:back.color,light:back.light},front:{w:W,h:H,color:front.color,light:front.light}};
  if(t<0||t>=LAST)return out;
  const P=plan(seed),heat=new Float32Array(W*H),side=new Uint8Array(W*H),still=[0,0,0],jolt=recoil(t);
  const put=(f,x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&a>.02)over(f.color,y*W+x,c,min(1,a));};
  // one band of the ring from u0 to u1. `shade` says how bright a spot is, `d` counting inward from the rim; where
  // many spots fall on one cell the brightest wins. The far side is further down the ramp
  const band=(u0,u1,rim,deep,j,shade,a=()=>1,razor=99)=>{
    if(u1<=u0)return;
    heat.fill(-1);
    for(let u=u0;u<=u1;u+=.0052){
      const m=deep(u);if(m<=0)continue;
      for(let d=0;d<=max(m,.01);d+=.42){
        const v=shade(u,d,m);if(v<0)continue;
        const [x,y,near]=place(u,rim-d,rim,j),i=floor(x),k=floor(y);if(i<2||k<2||i>W-3||k>H-3)continue;
        const o=k*W+i,b=v-2.7*smooth(.25,-.55,near);if(b>heat[o]){heat[o]=max(0,b);side[o]=near<0?1:0;}
      }
    }
    for(let o=0;o<W*H;o++)if(heat[o]>=0){const f=side[o]?back:front;over(f.color,o,teal(heat[o]),a(heat[o]));if(heat[o]>razor)f.white[o]=1;}
  };

  // an afterimage further in, that comes late and lets go last
  const head=t<1?TAU*.13:turned(t),late=turned(t-1.1),young=min(1,head/2)**.8;
  if(t<14)band(0,late,R*.77,u=>{const age=t-1.1-passed(u);return 9*smooth(0,.5,u)*clamp((late-u)/.8+(t>6?1:0))**.6*(1-smooth(3,8.5,age)*.7);},jolt,(u,d,m)=>{
    const age=t-1.1-passed(u),thread=grain(d*5+P.u+50,u*14+P.v);
    return thread<.14+.8*smooth(1.5,7.5,age)+.24*d/m?-1:6.8-.5*age-2*d/m+(thread-.5)*3.4;
  },()=>.8);

  // the smear: streaks behind the edge that thin and cool with the time since the blade came by, from the inside first
  const lead=u=>clamp((head-u)/.75+(t>5?1:0));
  if(t<13)band(0,head,R,u=>{const age=t-passed(u);return age>7.5?0:34*young*lead(u)**.55*smooth(-.05,.9,u)*(.34+.66*exp(-age/2.4));},jolt[0]?[0,jolt[1],jolt[2]]:still,(u,d,m)=>{
    const age=t-passed(u),thread=grain(d*4.4+P.u,u*15+P.v),q=d/m;
    return thread<mix(.12,.82,smooth(.6,6.5,age))*q**.6+.42*smooth(3.5,7.5,age)?-1:10.2-6*q**.8+(thread-.5)*4.6-.95*age;
  },()=>1);

  // the edge itself, thin and white, going out behind the blade
  if(t<9)band(max(0,head-TAU*.62*(1-.12*max(0,t-5))),head,R,u=>{const age=t-passed(u);return max(.5,mix(2.4,5.2,smooth(-.6,.5,sin(BEGIN-u)))*young*clamp((head-u)/.3+(t>5?1:0))**.7*min(1,u/.2+.1)*exp(-age/3.2));},jolt[0]?[0,jolt[1],jolt[2]]:still,(u,d)=>{const age=t-passed(u);return age>5.2?-1:12.9-1.5*max(0,age-.7)-d*.35;},()=>1,9.2);

  // closed: a white ring that is thick only in front, jumps outward and is torn by the two waves that run back round it
  if(t>5&&t<10){
    const k=t-6,wave=[.5,1.45,2.35,3.05][k],rim=R+jolt[0],far=u=>{const d=u%TAU;return min(d,TAU-d);};
    const hit=u=>exp(-(((far(u)-wave)/.55)**2)),left=u=>smooth(wave-.9,wave+.25,far(u));
    band(0,TAU,rim,u=>{const s=sin(BEGIN-u),l=k?left(u):1;return ([12.5,8,5,3][k]*mix(.45,1,smooth(-.5,.8,s))*(.35+.65*l)+[3,6,4,2][k]*hit(u))*(l>.02?1:0);},jolt,(u,d,m)=>{
      const q=d/m,thread=grain(d*4+P.u+120,u*17+P.v);
      return thread<(k?.72*(1-left(u))+.16*k*q:.5*max(0,q-.45))?-1:13.2-1.5*k+2.6*hit(u)*(k?1:.4)-(k?3.8*q**1.4:6.4*q**.9)+(thread-.5)*3;
    },()=>1,9.2);
  }

  // what is left of it: bows, tapered at both ends, that slide on more and more slowly and sink into the dark
  for(const b of P.bows){
    const age=t-b.t0,k=age/b.life;if(age<0||k>=1)continue;
    const mid=b.at+b.go*(1-exp(-.22*age))/.22,l=b.long*(1-.55*k),lo=mid-l*(1-.75*k),hi=mid+l*.55,rim=R+jolt[0]+b.off*(.4+.6*smooth(0,3,age))+.5*age;
    band(lo,hi,rim,u=>{const v=(u-lo)/(hi-lo),s=sin(BEGIN-u);return max(.5,b.wide*(sin(PI*v**1.35)**.9)*(1-.75*k)*mix(.6,1.25,smooth(-.6,.8,s)));},[0,jolt[1],jolt[2]+b.tilt],(u,d,m)=>{
      const v=(u-lo)/(hi-lo),thread=grain(d*6+P.u+b.at*40,u*16+P.v);
      return thread<.75*k**1.4+.22*d/m?-1:10.4-6.4*k-2.4*d/m+(thread-.5)*3.4-(1-v)*2;
    },()=>k>.6?.8:1);
  }

  // needles of light: a star where the blade sets off and where the ring closes, only a point ahead of it on its way
  const needle=(f,x,y,a,L,fat,v,fall)=>{
    const c=cos(a),d=sin(a);
    for(let j=floor(-L-2);j<=L+2;j++)for(let i=floor(-L-2);i<=L+2;i++){
      const e=i*c+j*d,q=abs(j*c-i*d);if(e<-.5||e>L)continue;const k=max(0,e)/L,h=max(.55,fat*(1-k)**1.7);
      if(q>h)continue;put(f,x+i,y+j,teal(v-fall*k-(q>h*.6?1.2:0)));if(k<.7)f.white[clamp(floor(y+j),2,H-3)*W+clamp(floor(x+i),2,W-3)]=1;
    }
  };
  const star=(p,size,fat,v,arms=4)=>{const f=p.near<0?back:front;for(const [a,L,w] of [[p.way,30,1],[p.way+PI,20,1],[p.way+PI/2,15,.7],[p.way-PI/2,17,.7]].slice(0,arms))needle(f,p.x,p.y,a,L*size,fat*w,v,5);};
  if(t<2)star(P.end,[.7,.3][t],[2,1.2][t],13);
  if(t>0&&t<5)star(along(head),[0,.5,.24,.8,1][t],[0,.9,1.2,1.9,2][t],13,1);
  const shut=[.95,1.35,1,.66,.36,.18][t-5];
  if(shut)star(along(t===5?0:.06*(t<9?1:0),R+jolt[0]*.6,jolt),shut,[2.6,3.2,2.2,1.5,1.1,.9][t-5],13.4-(t>8?1.8:0));

  // sparks: needles of gold flung the way the blade was going, spent in the air
  for(const s of P.sparks){
    const age=t+.6-s.t0;if(age<=0||age>=s.life)continue;
    const k=age/s.life,d=s.far*(1-exp(-s.hold*age)),d0=s.far*(1-exp(-s.hold*max(0,age-.9))),c=cos(s.a),e=sin(s.a),L=max(1.5,min(d,s.long*(1-k)**.8+(d-d0)*.4)),steep=abs(e)>abs(c),low=max(8,OY+14-s.y),f=s.near<0?back:front;
    for(let i=0;i<=L;i++){const m=i/L,g=e*(d-i),x=s.x+c*(d-i),y=s.y+(g>0?low*(1-exp(-g/low)):g)-k*3,v=8.4-5.4*k-3.6*m-(s.near<0?1.4:0);put(f,x,y,hot(v));if(s.fat&&k<.5&&m>.1&&m<.6)put(f,x+(steep?1:0),y+(steep?0:1),hot(v-2));}
  }
  // slivers that peel off the edge as it goes round, each on a straight way of its own
  for(const s of P.chips){
    const age=t-s.t0;if(age<0||age>=s.life)continue;
    const k=age/s.life,d=s.far*(1-exp(-s.hold*age)),c=cos(s.a),e=sin(s.a),face=abs(cos(s.turn+age*s.beat)),L=s.long*(1-k)**.7*(.4+.6*face);
    if(face<.24)continue;
    for(let i=0;i<=L;i++)put(s.near<0?back:front,s.x+c*(d-i),s.y+e*(d-i)-.12*age,teal(mix(11.4,5.6,k)*(.6+.4*face)-i/L*3.4-(s.near<0?1.6:0)));
  }
  // a few glints left in the air, one after the other
  for(const g of P.glints){
    const k=(t-g.t0)/g.life;if(k<0||k>=1)continue;const L=g.size*sin(PI*min(1,k*1.15+.12));if(L<1)continue;
    for(const [a,b,m] of [[.35,-.94,1],[-.35,.94,.8],[.94,.35,.55],[-.94,-.35,.5]])for(let i=0;i<=L*m;i++)put(g.near<0?back:front,g.x+a*i,g.y+b*i,teal(12.4-6.4*i/L/m-2.5*k));
  }

  // on empty cells beside a white edge a dark line, so that it stands on a pale ground as well
  const full=back.color.map((v,o)=>v>>>24||front.color[o]>>>24);
  for(const f of [back,front])for(let j=2;j<H-2;j++)for(let i=2;i<W-2;i++){const o=j*W+i,w=f.white;if(!full[o]&&(w[o-1]||w[o+1]||w[o-W]||w[o+W])){f.color[o]=((t<9?190:140)<<24|TEAL[2]&0xffffff)>>>0;}}

  // the light: a narrow teal along the ring, strongest where the blade is, laid out from spots on the ring itself
  const shine=(p,reach,power)=>{
    const f=p.near<0?back:front;
    for(let j=max(1,floor(p.y-reach));j<=min(H-2,p.y+reach);j++)for(let i=max(1,floor(p.x-reach));i<=min(W-2,p.x+reach);i++){const k=1-hypot(i+.5-p.x,j+.5-p.y)/reach;if(k>0){const v=k*k*power;if(v>f.glow[j*W+i])f.glow[j*W+i]=v;}}
  };
  const ring=[.9,.72,.52,.36,.25,.17,.11,.07,.04][t-6]??0;
  if(t<15)for(let i=0;i<64;i++){const u=i/64*TAU,near=sin(BEGIN-u),age=t-passed(u),v=max(u<=head?.62*exp(-age/2.6):0,ring*mix(.5,1,smooth(-.6,.7,near)));if(v>.02)shine(along(u,R+jolt[0]*.7-4,jolt),mix(17,30,smooth(-1,1,near)),v*mix(.65,1,smooth(-1,.4,near)));}
  if(t<6)shine(along(head),sin(BEGIN-head)<0?30:46,sin(BEGIN-head)<0?.55:.95);
  if(ring)shine(along(0,R+jolt[0]*.6,jolt),54,ring);
  for(let j=1,o=W;j<H-1;j++,o+=0)for(let i=0;i<W;i++,o++){
    const b=back.glow[o],g=front.glow[o];if(b+g<.012)continue;
    const v=min(1,max(b,g))*smooth(0,12,min(i,W-1-i,j,H-1-j)),kb=v*b/(b+g),kg=v*g/(b+g);
    for(const [f,k] of [[back,kb],[front,kg]])if(k>.004)f.light[o]=round(3*k)|round(30*k)<<8|round(60*k)<<16;
  }
  return out;
}
export function render(n,seed=3){
  const {back,front}=halves(n,seed),color=back.color.slice(),light=back.light.slice();
  for(let o=0;o<W*H;o++){const a=front.color[o]>>>24;if(a)over(color,o,(front.color[o]|0xff000000)>>>0,a/255);light[o]+=front.light[o];}
  return {w:W,h:H,color,light};
}
