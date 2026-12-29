// A second drawing of status/stunned, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: three gold stars and two little blue birds that go round the head on a tilted ring, star, bird,
// star, bird, star, twice in sixty frames, behind it and then in front; the place over the head, the size, the colours.
// New: the stars are cut in ten facets and turn, so each facet flashes as it comes to the light, and they bounce along the
// ring as if on elastic; the birds have a head, a beak, a tail and two wings that really beat, rise on every stroke and
// turn round at the ends of the ring. Each star draws one short curved trail in place of the scattered dots.
// `halves` gives what is behind the head and what is in front of it apart; `render` puts the one over the other.
import {clamp,dice,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {ramp} from '../remake-2/quiet-ink.js';

const W=120,H=128,LOOP=60,CX=60,CY=40,RX=31,RY=10,LEAN=-.1,{sin,cos,floor,ceil,round,min,max,abs,hypot,exp,atan2,sqrt,PI}=Math,TAU=PI*2;
const GOLD=ramp('#2a1405 #432207 #5c3008 #7b450b #9a5a0e #b77413 #d48e18 #e5a422 #f5b92c #facc45 #ffde5e #ffe98d #fff4bc #fffade #ffffff');
const BLUE=ramp('#1a1422 #2f3556 #4c5a88 #6a7fae #90a4cc #b8c8e8 #d6e2f6 #f4f8ff'),BEAK=ramp('#a8560e #e08420 #ffae35 #ffd27a');
// the further round behind, the more the same colours sink into the dark, a step at a time
const sunk=(list,k)=>list.map(c=>[0,8,16].reduce((o,s)=>o|round(mix(c>>>s&255,0x22141a>>>s&255,k))<<s,0xff000000)>>>0),INK=Array.from({length:6},(_,i)=>({gold:sunk(GOLD,i*.045),blue:sunk(BLUE,i*.055),beak:sunk(BEAK,i*.05)})),inkAt=s=>INK[round(5*smooth(.45,-.7,s))];
const pick=(list,v)=>list[clamp(round(v),0,list.length-1)];

const plan=keep(seed=>{
  const q=dice(seed,51);
  return {glints:Array.from({length:5},(_,i)=>({t0:i*12+q.in(0,6),life:q.in(9,14),a:q()*TAU,far:q.in(.75,1.25),up:q.in(2,17),size:q.in(4,6.5)})),flap:q()*TAU,turn:q()*TAU};
});
const place=th=>{const x=cos(th)*RX;return [CX+x,CY+sin(th)*RY+x*LEAN];};

export function halves(n,seed=2){
  const t=((floor(n)%LOOP)+LOOP)%LOOP,P=plan(seed),make=()=>({color:new Uint32Array(W*H),glow:new Float32Array(W*H)}),far=make(),near=make();
  const put=(f,x,y,c)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2)f.color[y*W+x]=c;};
  const shine=(f,x,y,r,power)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r));i<=min(W-2,ceil(x+r));i++){const d=(i+.5-x)**2+(j+.5-y)**2;if(d<r*r){const k=1-sqrt(d)/r,o=j*W+i;f.glow[o]=max(f.glow[o],k*k*power);}}
  };
  // a small picture: cells filled by `face`, a side two deep below them, then a dark line round everything
  const stamp=(f,x,y,face,side,line)=>{
    const N=44,M=N/2,map=new Uint32Array(N*N),x0=round(x)-M,y0=round(y)-M,full=new Uint8Array(N*N);
    for(let j=4;j<N-6;j++)for(let i=4;i<N-4;i++){const c=face(i-M+.5,j-M+.5);if(c){map[j*N+i]=c;full[j*N+i]=1;}}
    if(side)for(let o=N*N-1;o>=0;o--)if(full[o]===1&&full[o+N]!==1){for(const k of [1,2])if(!full[o+k*N]){map[o+k*N]=side;full[o+k*N]=2;}}
    for(let j=2;j<N-2;j++)for(let i=2;i<N-2;i++){
      const o=j*N+i;if(full[o])put(f,x0+i,y0+j,map[o]);
      else{let touch=0;for(let b=-2;b<=2&&!touch;b++)for(let a=-2;a<=2;a++)if(a*a+b*b<=4&&full[o+b*N+a]){touch=1;break;}if(touch)put(f,x0+i,y0+j,line);}
    }
  };

  const star=(f,ink,x,y,R,turn,sx,sy,hot)=>stamp(f,x,y,(i,j)=>{
    const u=i/sx,v=j/sy,d=hypot(u,v)/R,a=atan2(v,u)-turn,k=round(a/(TAU/5)),q=a-k*TAU/5,m=abs(q)/(PI/5);
    // the edge runs straight from a point at 1 to a notch at .5
    if(d>.5*sin(PI/5)/(.5*sin(PI/5*(1-m))+sin(PI/5*m)))return 0;
    const way=k*TAU/5+turn+(q<0?-1:1)*1.05,l=-.55*cos(way)-.83*sin(way);
    return pick(ink.gold,8.8+3.6*l+(m<.12&&d>.2?1.4:0)+hot);
  },pick(ink.gold,3.4),ink.gold[0]);

  const bird=(f,ink,x,y,s,way,beat)=>{
    const tip=[-3.5-3*cos(beat),-1-11*max(-.62,sin(beat))],inside=(p,u,v)=>{let c=0;for(let i=0;i<p.length;i++){const [a,b]=p[i],[d,e]=p[(i+1)%p.length];if(b<=v!==e<=v&&u<a+(d-a)*(v-b)/(e-b))c^=1;}return c;};
    const wing=(dx,dy)=>[[3.2+dx,-.6+dy],[tip[0]+dx+1.5,tip[1]+dy],[tip[0]+dx-1.6,tip[1]+dy+.8],[mix(tip[0],-5.5,.5)-2.2+dx,mix(tip[1],.8,.5)+dy+.6],[-5.2+dx,1.4+dy]],one=wing(0,0),two=wing(2.6,-1.2);
    const tail=[[-5,-1],[-12.4,-4.2],[-11,-1.4],[-12.6,.6],[-5,3.6]],bill=[[8.6,-4],[13.4,-1.8],[8.6,-.4]];
    stamp(f,x,y,(i,j)=>{
      const u=i/(way*s),v=j/s;
      if(inside(one,u,v)){const lead=(u-one[0][0])*(tip[1]+.6)-(v+.6)*(tip[0]+1.5-3.2),feather=((u*1.1-v*.35)%3+3)%3<.9;return pick(ink.blue,abs(lead)<13?4.6:feather?2:3);}
      if(u>7.2&&inside(bill,u,v))return pick(ink.beak,v<-2.2?3:v<-1.2?2:1);
      const h=hypot(u-5.4,v+2.4),b=hypot((u+.4)/7,(v-1.5)/4.4);
      if(h<4.1){if(u>5.9&&u<8&&v>-4.4&&v<-2)return u>7&&v<-3.4?ink.blue[7]:ink.blue[0];return pick(ink.blue,6-.5*(v+2.4)-.25*(u-5.4)*0+(v>-.8?.6:0));}
      if(b<1)return pick(ink.blue,v>2.6?6.6-.7*(v-2.6):5.6-.3*v);
      if(inside(tail,u,v))return pick(ink.blue,v<-1?3.6:2.6);
      if(tip[1]<-3&&inside(two,u,v))return pick(ink.blue,2);
      return 0;
    },0,ink.blue[0]);
  };

  // where everything is: the five run a little ahead and fall a little back, as if joined by elastic
  const list=Array.from({length:5},(_,i)=>{
    const th=TAU*(2*t/LOOP+i/5)+.13*sin(TAU*2*t/LOOP+i*2.4+P.turn),s=sin(th),[x,y]=place(th);return {i,th,s,x,y,deep:.5+.5*s,wing:i%2===1};
  }).sort((a,b)=>a.s-b.s);

  // the trails, under everything: one arc behind each star, thick at the star and pointed at its end
  for(const rim of [1,0])for(const it of list)if(!it.wing)for(let k=.22;k<1.02;k+=.012){
    const th=it.th-k,f=sin(th)<0?far:near,ink=inkAt(sin(th)),q=(k-.22)/.8,w=(.7+.9*(.5+.5*sin(th)))*(1-q)+rim,[x,y]=place(th);
    for(let z=-w;z<=w;z+=.5)put(f,x,y-3+z,rim?ink.gold[2]:pick(ink.gold,12.4-5*q-(z>w*.3?2:0)));
  }
  for(const it of list){
    const back=it.s<0,f=back?far:near,ink=inkAt(it.s);
    if(it.wing){
      const beat=TAU*8*t/LOOP+P.flap+it.i*1.3,face=-it.s;
      bird(f,ink,it.x,it.y-6-2.4*sin(beat-1.1),.8+.2*it.deep,(face<0?-1:1)*max(.56,abs(face)**.45),beat);
    }else{
      const p=((t/15+it.i*.31+P.turn)%1+1)%1,land=exp(-((min(p,1-p)/.11)**2)),R=7.6+2.7*it.deep,pass=back?0:exp(-(((it.deep-1)/.06)**2));
      const y=it.y-2-18*p*(1-p);star(f,ink,it.x,y,R,TAU*3*t/LOOP+it.i*1.1+P.turn,1+.15*land,1-.17*land,pass*1.6);
      shine(f,it.x,y,20,.34+.3*it.deep);
      if(pass>.2){const L=8*pass;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])for(let i=0;i<L*(b?1:.7);i++)put(f,it.x-3+a*i,y-3+b*i,GOLD[round(14-3*i/L)]);}
    }
  }
  // a glint here and there round the ring
  for(const g of P.glints){
    const k=(((t-g.t0)%LOOP)+LOOP)%LOOP/g.life;if(k>=1)continue;
    const L=g.size*sin(PI*k),x=CX+cos(g.a)*RX*g.far,y=CY-6+sin(g.a)*RY-g.up*.8,f=sin(g.a)<0?far:near;if(L<1)continue;
    for(const [a,b,m] of [[1,0,.6],[-1,0,.6],[0,1,1],[0,-1,1]])for(let i=0;i<=L*m;i++)put(f,x+a*i,y+b*i,GOLD[round(13.4-5*i/L/m)]);
  }

  const out=f=>{
    const light=new Uint32Array(W*H);
    for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
      const o=j*W+i,v=f.glow[o]&&!f.color[o]&&!near.color[o]&&min(1,f.glow[o])*smooth(0,12,min(i,W-1-i,j,H-1-j));if(v>.012)light[o]=round(54*v)|round(18*v)<<8|round(v)<<16;
    }
    return {w:W,h:H,color:f.color,light};
  };
  return {back:out(far),front:out(near)};
}
export function render(n,seed=2){
  const {back,front}=halves(n,seed),color=back.color.slice(),light=back.light.slice();
  for(let o=0;o<W*H;o++){if(front.color[o])color[o]=front.color[o];light[o]+=front.light[o];}
  return {w:W,h:H,color,light};
}
