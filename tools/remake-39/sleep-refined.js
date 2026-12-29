// The second version of remake-38/sleep.js (status/sleep): the same three breaths, the same eyelids, the same soft Z; the
// letters no longer touch.
// Kept from it: one breath for each letter, all three rising while it goes out and hanging while it is drawn in; the lids
// to the cell; the breathing light at the head; the size, the blue; seventy-two frames.
// New: clear ground between the letters, two cells or more between their dark lines in every frame. They are a seventh
// smaller, and the higher a letter is the further it has drawn away from the next, as each is larger than the one below.
// The motes go up beside the letters, not between them.
import {clamp,dice,keep,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=120,H=164,LOOP=72,BREATH=24,{sin,cos,floor,ceil,round,min,max,abs,sqrt,PI}=Math,TAU=PI*2;
const DREAM=ramp('#1a1636 #2b2858 #3c3a7a #55599f #6f78c8 #8c98dc #a9b8f0 #c4cff8 #dfe6ff #f0f4ff #ffffff'),dream=v=>DREAM[clamp(round(v),0,10)];
// the letter on a field 20 by 20, its corners taken off
const Z=(p=>p.flatMap((_,i)=>i%2?[]:[[p[i]-10,p[i+1]-10,p[(i+2)%p.length]-10,p[(i+3)%p.length]-10]]))('1.6 0 18.4 0 20 1.6 20 5.8 9.4 14.4 18.4 14.4 20 16 20 18.4 18.4 20 1.6 20 0 18.4 0 14.2 10.6 5.6 1.6 5.6 0 4 0 1.6'.split(' ').map(Number));

const plan=keep(seed=>{
  const q=dice(seed,53),lean=q.in(-.2,.2);
  return {lean,motes:Array.from({length:12},(_,i)=>({z:i%3,late:.1+.055*floor(i/3)+q.in(-.012,.012),side:i%3===1?-1:floor(i/3)%2?1:-1,dx:q.in(0,3),dy:q.in(-3,3),size:q.in(1.6,2.5),beat:q()*TAU}))};
});
// the way a letter goes, by its age 0..1: quick while the breath goes out, almost still while it comes in
const path=(i,u,lean)=>{const s=u-.041*(cos(TAU*3*u)-1);return [69+[17,25,13][i]*s+4.6*smooth(0,.34,u)*sin(TAU*1.1*u+i*2.1+lean),87-46.5*s-25.5*s*s];};
const grow=u=>.44+.455*smooth(0,.86,u),END=.92;

export function render(n,seed=3){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=((floor(n)%LOOP)+LOOP)%LOOP,P=plan(seed),glow=new Float32Array(W*H);
  const put=(x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2)over(f.color,y*W+x,c,a);};
  const shine=(x,y,r,power)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r));i<=min(W-2,ceil(x+r));i++){const d=(i+.5-x)**2+(j+.5-y)**2;if(d<r*r){const k=1-sqrt(d)/r,o=j*W+i;glow[o]=max(glow[o],k*k*power);}}
  };

  // the eyes, as the original paints them shut: the skin put back over each, and the lid as a small hanging line
  const block=(x,y,c)=>{for(const j of [0,1])for(const i of [0,1])put(52+2*x+i,148+2*y+j,c);};
  block(1,-34,0xff332b2a);block(3,-34,0xff140c0e);for(const [x,y] of [[1,-35],[3,-35],[0,-36],[2,-36],[4,-36]])block(x,y,0xff1f1726);

  const age=i=>(((t-i*BREATH)%LOOP)+LOOP)%LOOP/LOOP,out=.5-.5*cos(TAU*t/BREATH);
  shine(52,92,46,.3+.3*out);

  // the motes, each on the way its letter went, some time after it. One that comes too near a letter wanes and lets it by
  const now=[0,1,2].map(i=>[age(i),...path(i,age(i),P.lean)]).filter(([u])=>u<=END),room=(X,Y)=>now.reduce((k,[u,x,y])=>min(k,smooth(3,9,max(abs(X-x),abs(Y-y))-10*grow(u)-2)),1);
  for(const m of P.motes){
    const u=((age(m.z)-m.late)%1+1)%1,k=(m.side<0?smooth(.3,.4,u):smooth(.03,.12,u))*(1-smooth(.8,.95,u));if(k<.08)continue;
    const [x,y]=path(m.z,min(u,END),P.lean),X=round(x+m.side*(10*grow(u)+8+m.dx)+1.5*u*sin(TAU*u+m.beat)),Y=round(y+m.dy),s=m.size*(.62+.38*sin(TAU*3*u+m.beat))*k*room(X,Y);if(s<.75)continue;
    const r=ceil(s)+1;
    for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const d=abs(i)+abs(j)*.8;if(d<=s+1)put(X+i,Y+j,d<=s-1?DREAM[10]:d<=s?DREAM[8]:DREAM[4],min(1,.35+k));}
  }

  // the letters, the oldest and largest first
  [0,1,2].map(i=>({i,u:age(i)})).sort((a,b)=>b.u-a.u).forEach(({i,u})=>{
    if(u>END)return;
    const [x,y]=path(i,u,P.lean),big=grow(u)*(1+.03*cos(TAU*t/BREATH-.6))*(u<.03?.7:1),old=smooth(.6,END,u),alpha=1-.86*smooth(.7,END+.01,u),rot=.07*sin(TAU*1.1*u+i*2.1+1.2)-.05,c=cos(rot),e=sin(rot);
    const N=36,M=N/2,kind=new Uint8Array(N*N),x0=round(x)-M,y0=round(y)-M,edges=Z.map(([a,b,p,q])=>{const g=(v,w)=>[(v*c-w*e)*big+M,(v*e+w*c)*big+M];return [...g(a,b),...g(p,q)];});
    for(let j=2;j<N-5;j++){const v=j+.5,cut=[];for(const [a,b,p,q] of edges)if(b<=v!==q<=v)cut.push(a+(p-a)*(v-b)/(q-b));cut.sort((a,b)=>a-b);for(let k=0;k<cut.length;k+=2)for(let h=ceil(cut[k]-.5);h<cut[k+1]-.5;h++)kind[j*N+h]=1;}
    const deep=big>.62?2:1,rim=big>.62?4:2;
    for(let o=N*N-1;o>=0;o--)if(kind[o]===1)for(let k=1;k<=deep;k++)if(!kind[o+k*N])kind[o+k*N]=2;
    for(let j=2;j<N-2;j++)for(let h=2;h<N-2;h++){const o=j*N+h;if(kind[o]===1||kind[o]===2)for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++)if(a*a+b*b<=rim&&!kind[o+b*N+a])kind[o+b*N+a]=3;}
    for(let o=0;o<N*N;o++){
      const k=kind[o];if(!k)continue;
      const m=clamp((floor(o/N)+.5-M)/(20*big)+.5,0,1);let v=k===3?1.2:3.4;
      if(k===1)v=9-2.6*m+(kind[o-N]!==1?1.2:kind[o+N]!==1?-1.6:0)+(kind[o-1]!==1?.6:kind[o+1]!==1?-.8:0)-3.4*old-(u<.03?1.6:0);
      put(x0+o%N,y0+floor(o/N),dream(v),alpha);
    }
    shine(x,y,14+12*big,.5*(1-old));
  });

  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
    const o=j*W+i,v=glow[o]&&!f.color[o]&&min(1,glow[o])*smooth(0,12,min(i,W-1-i,j,H-1-j));if(v>.012)f.light[o]=round(12*v)|round(20*v)<<8|round(66*v)<<16;
  }
  return f;
}
