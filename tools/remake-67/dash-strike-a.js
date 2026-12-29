// moves/dash-strike in style A. The confirmed drawing (../remake-59/dash-strike.js) stays as it is; its way across the floor, the low
// blade that rules a line, the crescent, the slit through the target and the frame of the blow (F7) are kept.
import {clamp,dice,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {easel,piece,slow,soft,toss,whole,FIRE,SMOKE} from '../remake-64/style-a.js';
import {edges,swing,STEEL} from './edge.js';

const W=744,H=312,LAST=69,OX=132,OY=272,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,PI}=Math,TAU=PI*2;
const LAMP=[255,116,20],COOL=[30,96,200];
// frames: the dash ends, the cut, the blow, and the way back
const RUN=4.2,HIT=6.6,LEAP=39.6,HOME=52.2,HX=OX+332,HY=OY-56,WAY=.5;
const runs=g=>OX+2*mix(8,110,clamp(g/RUN));
// fist and angle of the sword, behind the head, over it, and down
const blade=swing([[0,OX+210,OY-70,-2.65],[.42,OX+264,OY-74,-1.45],[1,OX+276,OY-42,.62]],20,u=>mix(38,58,smooth(0,.6,u)));

const plan=keep(seed=>{
  const q=dice(seed,671);
  return {
    air:Array.from({length:14},()=>({y:q.in(-70,-6),from:q.in(-30,46),lag:q.in(6,34),long:q.in(54,150),life:q.in(4.5,10),fat:q()<.3?2:1,sag:q.in(-3,4),far:q()<.6,ink:q()})),
    // what he pulls after him: it stands up late, one patch after another, and runs on in the direction he went
    wake:Array.from({length:22},(_,i)=>{const x=mix(2,214,(i+q())/22),big=(i%4===1?.5+.35*q():.42*q())*(.72+.4*x/214);return {x,at:(x-16)/204*RUN+q.in(1,2.8)+big*1.6,v:q.in(2.4,5.4)+big*4,up:q.in(.12,.36)+big*.62,r:mix(6,23,big),life:q.in(14,22)+big*15,key:q()*40,spin:q()<.35?1:-1,turn:q()*TAU,flat:q.in(.66,.9)};}),
    kick:Array.from({length:10},(_,i)=>({v:.8+i*.85,up:(.3+i*.2)*q.in(.5,1),r:q.in(7,11)+i*.7,life:q.in(16,28),at:q.in(0,1),key:q()*40,spin:1,turn:q()*TAU,flat:.86})),
    brake:Array.from({length:15},()=>{const b=q();return {v:q.in(.5,9.5),up:q.in(.15,1.3)*(.5+b),r:mix(5,13,b*b),life:q.in(12,19)+b*12,at:q.in(.3,2.6),key:q()*40,spin:q()<.7?-1:1,turn:q()*TAU,flat:q.in(.74,.95)};}),
    shove:Array.from({length:8},()=>{const b=q();return {v:q.in(1.4,6),up:q.in(.1,.7),r:mix(5,13,b*b),life:q.in(14,20)+b*9,at:q.in(1,2.6),key:q()*40,spin:-1,turn:q()*TAU,flat:q.in(.7,.92)};}),
    home:Array.from({length:10},(_,i)=>{const b=q();return {s:i%3?-1:1,v:q.in(.9,5),up:q.in(.1,.6),r:mix(5,12,b),life:q.in(8,14.5),at:q.in(0,.8),key:q()*40,spin:i%3?1:-1,turn:q()*TAU,flat:.8};}),
    arcs:Array.from({length:6},(_,i)=>{const a=WAY+(i-2.6)*.36+q.in(-.12,.12),f=max(0,cos(a-WAY));return {a,half:q.in(.2,.36),v:q.in(.62,.95)+.6*f,turn:q.in(-.03,.03),fat:1.8+3*f,life:q.in(7,11)+2*f};}),
    sparks:Array.from({length:52},(_,i)=>{const b=i%7===0,a=(b?WAY+PI:WAY-.2)+q.in(-1,1)*(b?.5:.8)*(.25+.75*q()),v=q.in(9,31)*(b?.55:1-.25*abs(a-WAY+.2));return {vx:cos(a)*v,vy:-sin(a)*v+1.5,life:q.in(6,17),at:2+q.in(-1.4,.9),ink:q(),fat:q()<.3?3:2};}),
    shards:Array.from({length:11},()=>{const a=WAY-.75+q.in(-1,1)*.95,v=q.in(6,13.5),big=q();return {...piece(q,1.35,.7),vx:cos(a)*v*(1.1-.3*big),vy:-sin(a)*v+1.5,r:mix(2.2,6,big*big),turn:q.in(-.55,.55),life:q.in(20,33),hot:q.in(-.3,1)};}),
    motes:Array.from({length:13},()=>({a:q()*TAU,v:q.in(.6,3.4),life:q.in(11,24),at:q.in(0,5),u:q()*9})),
  };
});

export function halves(n,seed=1){
  const t=floor(n),E=easel(W,H),{back,front,put,halo,trail,chunk,poly}=E;
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),g=t+.35,h=g-HIT,{sweep,gash,puffs}=edges(E,W,H);

  // ---- the dash. Threads of air hang behind him, are pulled along and thin from the tail; the last ones are the longest
  const head=runs(g),stop=max(0,g-RUN);
  for(const p of P.air){
    const u=clamp((g-1)/p.life);if(u>=1||g<.6)continue;
    const X=head-p.lag+stop*5*(1-u),x=max(OX+p.from+(X-OX-p.from)*smooth(.25,1,u),X-p.long*(1+.4*u));if(X-x<6)continue;
    const f=p.far?back:front,tip=1-u*1.1;for(let i=0;i<=X-x;i++){const v=i/(X-x);if(v<u*.5)continue;const c=v>.86&&p.ink>.55&&tip>.5?5:v>.6?3:v>.3?2:1;for(let d=0;d<(v>.4?p.fat:1);d++)put(f,x+i,OY+p.y+p.sag*(1-v)**2+d,STEEL[c],smooth(0,.3,v)*min(1,tip*1.5));}
  }
  // the line that the low blade rules along the floor: white only next to the blade, and it goes out from where it began
  if(g<15){
    const u=clamp((g-RUN)/10),x0=mix(OX-46,OX+176,smooth(0,1,u)),x1=min(head-62,OX+158)+stop*2,y=OY-29;
    for(let x=x0;x<x1;x++){const v=(x-x0)/max(40,x1-x0),r=soft(x/7,g*.5),h=(1-u)**1.3*3.2*min(1,v*2)*(1-smooth(.95,1,v)*.6)*(.75+.35*r);if(r<u*2.1-1.2)continue;
      for(let d=-floor(h);d<=h;d++)put(back,x,y+d-3*(1-v)**2,STEEL[clamp(round((d===0?6.4:abs(d)<h*.55?4.4:2.6)-u*3.4-(1-v)*3.4),1,6)],min(1,.4+v));}
    if(g<HIT)for(let x=x0+40;x<x1;x+=22)halo(COOL,x,y,20,.24*(1-u)*(x-x0)/max(40,x1-x0));
  }

  // ---- dust. It is late: he is already cutting when it stands up, and it runs after him as far as the target
  const L=[],lump=(x,y,p,a,grow=.7,far=0)=>{const u=a/p.life;if(a<=0||u>=1)return;const r=p.r*(.42+grow*(1-exp(-a*.24))+.16*u);L.push({x,y:min(OY+1-r*p.flat*.5,y),r,flat:p.flat,spin:p.spin,turn:p.turn+a*.07*p.spin,key:p.key,gone:smooth(.32,1,u),a:1,shade:.05-far-.12*u});};
  for(const p of P.kick){const a=g-p.at;lump(OX-4-p.v*slow(a,.17),OY-3-p.up*slow(a,.07),p,a);}
  for(const p of P.wake){const a=g-p.at;lump(OX+p.x+p.v*slow(a,.13),OY-2-p.up*a,p,a,.75,.04);}
  for(const p of P.brake){const a=g-RUN-p.at;lump(OX+236+p.v*slow(a,.13),OY-3-p.up*slow(a,.07),p,a);}
  for(const p of P.shove){const a=h-p.at;lump(HX-4+p.v*slow(a,.14),OY-2-p.up*slow(a,.06),p,a);}
  for(const p of P.home){const a=g-HOME-p.at;lump(OX+(p.s>0?14:-10)+p.s*p.v*slow(a,.18),OY-2-p.up*a,p,a);}
  for(const p of P.brake.slice(0,4)){const a=g-LEAP-p.at;lump(OX+230-p.v*.5*slow(a,.2),OY-2-p.up*.5*a,{...p,life:12,r:p.r*.8},a);}
  puffs(L.sort((p,q)=>q.y+q.r-p.y-p.r),{f:back,low:OY+2});

  // ---- the cut: the blade is flung over in three frames. Its edge is white while it moves; then the blue way is left, and goes from its tail
  const c=t-5;
  if(c>=0&&c<12){
    const u1=[.5,.86,1][c]??1,tail=c<3?0:smooth(2,11,c)*.98,age=max(0,c-2);
    sweep(blade,max(0,tail-.02),u1,(x,y,u,v)=>{
      const w=(u-tail)/max(.05,u1-tail),inner=1-.95*sin(PI*min(1,.06+w*.9))**.7*(1-smooth(2,11,c)*.55),edge=(v-inner)/(1-inner);if(edge<0)return;
      const hair=soft(v*19,u*3.2+4),rag=soft(v*46+9,u*7);
      if(hair*.6+rag*.4<(1-w)*1.5-1.05+age*.13-(edge>.8?.22:0))return;
      const lit=edge>.9?6.2-age*1.5:edge>.76?5-age*.9:edge>.42?3+hair*.9-age*.3:edge>.16?2+hair*.7-age*.18:1;
      put(front,x,y,STEEL[clamp(round(lit-(1-w)*1.9),0,6)],min(1,.35+w*1.6));
    });
    if(c<4){for(let i=0;i<4;i++){const [,,x,y]=blade(max(0,u1-i*.13));halo(COOL,x,y,36-i*5,(c<3?.5:.28)-i*.1);}}
  }

  // ---- the blow
  if(h>0){
    const cx=cos(WAY),sy=sin(WAY);
    // the slit. It is whole for two frames, as if the blade stood still in the target; then the blow is let go along the cut
    if(h<9){
      const f=floor(h),go=max(0,h-2),L0=[86,98,104,110,114,118,120,120,120][f],wd=[15,19,15,10.5,7.5,5.5,4,3,2.4][f];
      gash(front,HX+cx*(4+go*5),HY+sy*(4+go*5),WAY,{long:L0*1.12,back:L0*.82-go*6,wide:wd,key:seed%97*.37+2,flow:h*3,torn:clamp(go*.13),cool:max(0,h-1)*.62,tones:FIRE,low:OY-1});
    }
    // the air that is pushed off it: a heavy bow ahead of the cut, light shreds at its sides
    for(const p of P.arcs){
      const u=(h-1.1)/p.life;if(u<=0||u>=1)continue;
      const r=22+58*p.v*(1-(1-u)**2.6),half=mix(.4,p.half*.55,smooth(.05,.6,u)),w=p.fat*(1-u)**.7,a0=p.a+p.turn*h*2;
      for(let a=-half;a<=half;a+=.55/r){const e=w*(1-(a/half)**2);if(HY+sin(a0+a)*r<OY-1&&soft(a*30,p.a*9)>u*1.7-1)for(let d=0;d<=e;d+=.7)put(front,HX+cos(a0+a)*(r-d),HY+sin(a0+a)*(r-d),FIRE[clamp(round(6.6-u*5.4-d/max(1,e)*1.6),1,7)]);}
    }
    for(const p of P.sparks){
      const a=h-p.at;if(a<=0||a>=p.life)continue;
      const S=slow(a,.11),B=slow(max(0,a-1.5),.11),at=s=>[HX+p.vx*s,min(OY-1,HY-p.vy*s+.16*s*s)],[x,y]=at(S),[X,Y]=at(B),u=a/p.life;
      trail(front,x,y,X,Y,1,v=>FIRE[clamp(round(7-u*4.2-v*2.6-p.ink*.8),1,7)],u<.4?p.fat:1);
    }
    // shards: heavy ones drop, strike the floor, turn over once more and go out where they lie
    for(const p of P.shards){
      const e=h-1.9;if(e<=0||e>=p.life)continue;const [dx,up,b]=toss(p.vx,p.vy,OY-HY,.9,.34,e),u=e/p.life,heat=clamp(6.4-u*7+p.hot,0,6);
      const T=[0,1,2,3].map(i=>FIRE[clamp(round(heat-2.4+i*1.15),0,7)]);
      chunk(front,p,HX+dx,OY-up-p.r*.5,p.r*(u>.8?(1-u)*5:1),p.turn*(b>1?min(e,17):e),T,{land:OY-1});
    }
    for(const p of P.motes){const a=h-p.at;if(a<=0||a>=p.life)continue;const u=a/p.life,s=slow(a,.14),x=HX+cos(p.a)*p.v*s*1.6,y=HY+sin(p.a)*p.v*s-a*.5;if(sin(a*1.1+p.u)>-.2){put(front,x,y,FIRE[u<.4?6:u<.7?4:2]);if(u<.5){put(front,x+1,y,FIRE[4]);put(front,x,y+1,FIRE[3]);}}}
    halo(LAMP,HX+8,HY,h<2?84:76,h<2?.6:.52*exp(-(h-2)/3.4));halo(LAMP,HX+16,OY-3,50,.34*exp(-h/4),1.7);
  }
  E.develop(40);
  return {back,front};
}
export const render=(n,seed=1)=>whole(halves(n,seed));
