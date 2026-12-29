// moves/sword-combo in style A. The confirmed drawing (../remake-59/sword-combo.js) stays as it is; its three strokes, the ways they
// take, the cracked floor and the frames of the hits (F2, F17, F20, F42) are kept.
import {clamp,dice,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {ramp} from '../remake-2/quiet-ink.js';
import {easel,piece,slow,soft,toss,whole,FIRE,SMOKE} from '../remake-64/style-a.js';
import {block,strokes} from '../remake-65/strike.js';
import {edges,swing,STEEL} from './edge.js';

const W=528,H=300,LAST=90,OX=144,OY=260,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,PI}=Math,TAU=PI*2;
const ROSE=ramp('#2a0c36 #5c1450 #a81f58 #e83d6e #ff83a0 #ffcdd9 #ffffff');
const STONE=ramp('#201e32 #302c45 #4a4163 #6e6681 #9a90ab');
const BLUE=[30,96,200],PINK=[190,30,84],LAMP=[255,112,16];
// frames: the two cuts of the cross and the moment it closes, the raised blade, the swing and the floor
const B=15,B2=19.2,CLOSE=19.56,C=31.2,OVER=37.2,FLOOR=41.25,XX=OX+88,XY=OY-46,FX=OX+116,TX=OX+236,EDGE=OX+205;
const whip=swing([[0,OX-30,OY-70,-2.65],[.42,OX+32,OY-74,-1.45],[1,OX+44,OY-42,.62]],20,57);
const heave=swing([[0,OX+34,OY-84,-2.45],[.4,OX+60,OY-88,-1.45],[.72,OX+76,OY-68,-.45],[1,OX+74,OY-42,.72]],14,57);
// one cut of the cross: an arc of a wide circle through its middle
const cut=(th,way)=>{const a=th-way*PI/2,cx=XX-cos(a)*124,cy=XY-sin(a)*124;return (s,d)=>{const b=a+way*(s-.55)*.88;return [cx+cos(b)*(124-d),cy+sin(b)*(124-d)];};};
const CUTS=[[cut(.72,1),B,19,.72],[cut(-.66,-1),B2,23,-.66]];
// the three strokes that end in the air: the frame of the hit, its height, where its wave sets out, its colours, the way of the wound
// it leaves in the target, and its weight
const WAVES=[[2,-52,OX+118,STEEL,.62,.78],[17,-50,OX+124,ROSE,.72,1],[20,-56,OX+134,ROSE,-.66,1.3]];

const plan=keep(seed=>{
  const q=dice(seed,672),crack=(way,long,fork)=>{
    const L=[];let x=0,y=0;while(x<long){const s=q.in(8,19),X=x+s,Y=clamp(y+q.in(-5.5,6.5),-3,12);L.push([way*x,y,way*X,Y,x,X,1]);
      if(x>8&&q()<fork){const a=q.in(8,22),b=q.in(5,13)*(q()<.75?1:-.7);L.push([way*X,Y,way*(X+a),Y+b,X,X+a,.5]);}x=X;y=Y;}
    return {L,long:x};
  };
  return {
    gust:Array.from({length:15},(_,i)=>({hit:i%3,y:q.in(-19,19),long:q.in(26,92),late:q.in(0,16)})),
    chips:Array.from({length:14},()=>{const u=q.in(.3,1),[x,y,X,Y]=whip(u),l=hypot(X-x,Y-y),v=q.in(2.4,8);return {x:X,y:Y,vx:(X-x)/l*v+q.in(-1,1),vy:(Y-y)/l*v-1,life:q.in(7,14),at:1+u*.8};}),
    // what flies out of the target on its far side, along the cut
    spray:Array.from({length:30},(_,i)=>{const hit=i<7?0:i<16?1:2,a=WAVES[hit][4]+q.in(-.6,.6)*q()-.1,v=q.in(6,17)*WAVES[hit][5];return {hit,vx:cos(a)*v,vy:-sin(a)*v+1.4,life:q.in(5,12),at:q.in(0,1)};}),
    scuff:[1.8,16.8,20.1].flatMap((at,j)=>Array.from({length:[4,5,6][j]},(_,i)=>{const b=q();return {at:at+q.in(0,1),s:i%3?1:-1,x:[4,34,30][j]+(i%3?22:-22),v:q.in(1,4.6),up:q.in(.1,.5),r:mix(5,11,b)*[.8,1,1.15][j],life:q.in(10,17)+b*5,key:q()*40,spin:i%3?-1:1,turn:q()*TAU,flat:q.in(.72,.92)};})),
    sparks:Array.from({length:30},(_,i)=>{const a=[.72,-.66,.72+PI,-.66+PI][i&3]+q.in(-.42,.42),v=q.in(8,23);return {vx:cos(a)*v,vy:-sin(a)*v+2,life:q.in(5,13),at:q.in(0,.8)};}),
    draw:Array.from({length:20},()=>({a:q()*TAU,d:q.in(26,64),at:q.in(0,3.4),life:q.in(4,6)})),
    lick:Array.from({length:9},(_,i)=>({u:.12+(i+q.in(0,.8))/9*.8,long:q.in(22,64)*(i%3===1?1:.62),w:q.in(5,10),life:q.in(5,9),key:q()*30,bend:q.in(-.9,-.1)})),
    cracks:[crack(1,124,.55),crack(-1,60,.5),crack(1,44,.4),crack(-1,30,.3)],
    // the lips of the long crack, thrown up one after another as it runs
    lips:Array.from({length:11},(_,i)=>{const d=10+(i+q.in(0,.8))/11*108;return {...piece(q,1.5,.62),d,side:i&1?1:-1,vy:q.in(3.4,7)*(1-d/300),vx:q.in(-.4,1),r:q.in(3.4,7)*(1-d/260),turn:q.in(-.24,.24),life:q.in(26,40)};}),
    roll:Array.from({length:22},(_,i)=>{const s=i%2?-1:1,b=q();return {s,x:q.in(2,24),v:q.in(1.6,9)*(s<0?.8:1)*(1.15-.4*b),up:q.in(.05,.5)+.3*b,r:mix(9,23,b*b),life:q.in(20,31)+b*13,at:q.in(.8,4.2),key:q()*40,spin:-s,turn:q()*TAU,flat:q.in(.7,.92)};}),
    plume:Array.from({length:7},(_,i)=>({x:q.in(-8,14),v:q.in(-.7,.9),up:q.in(1.7,4.3),r:q.in(10,18),life:q.in(22,38),at:1.4+i*.55,key:q()*40,spin:q()<.5?1:-1,turn:q()*TAU,flat:.94})),
    foot:Array.from({length:7},()=>{const b=q();return {s:q()<.35?-1:1,x:q.in(-4,8),v:q.in(.6,4.2),up:q.in(.15,1),r:mix(5,12,b),life:q.in(17,30),at:q.in(1,3.4),key:q()*40,spin:-1,turn:q()*TAU,flat:.86};}),
    grit:Array.from({length:44},()=>{const a=-PI/2+q.in(-.7,1),v=q.in(3.6,13);return {vx:cos(a)*v,vy:-sin(a)*v,life:q.in(24,43),c:floor(q.in(1,5)),at:q.in(0,1.6)};}),
    stones:Array.from({length:10},(_,i)=>{const r=i<3?q.in(6,8.5):q.in(2.4,5);return {...(i<3?block(q):piece(q,1.2,.9)),vx:q.in(-3,7),vy:q.in(8,16)*(1.16-r*.06),r,turn:q.in(-.4,.4)*(i<3?.5:1),life:q.in(36,46),at:i<3?1.4:q.in(0,1)};}),
    fan:Array.from({length:44},(_,i)=>{const far=i>=32,a=-PI/2+q.in(-1.2,1.35)*(far?.8:1)+(far?.35:0),v=q.in(9,24)*(far?.7:1);return {x:far?TX-10:FX,vx:cos(a)*v,vy:-sin(a)*v,life:q.in(5,14)*(far?.8:1),at:far?q.in(.2,1.1):q.in(.6,1.7)};}),
    embers:Array.from({length:26},(_,i)=>({x:q.in(-26,i<12?120:36),vx:q.in(-1.4,1.8),up:q.in(.9,3.2),at:i<14?q.in(0,3):q.in(3,17),life:q.in(16,32),ph:q()*9})),
  };
});

export function halves(n,seed=1){
  const t=floor(n),E=easel(W,H),{back,front,put,halo,trail,chunk,seam}=E;
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),g=t+.2,h=g-FLOOR,own=seed%97*.37,{sweep,gash,puffs}=edges(E,W,H),{lick,pour}=strokes(E,W,H),FY=OY-1;

  // ---- dust under the feet at every stroke, and the bank that rolls away from the last one
  const L=[],lump=(x,y,p,a,shade=0)=>{const u=a/p.life;if(a<=0||u>=1)return;const r=p.r*(.4+.72*(1-exp(-a*.22))+.2*u);L.push({x,y:min(OY+1-r*p.flat*.5,y),r,flat:p.flat,spin:p.spin,turn:p.turn+a*.06*p.spin,key:p.key,gone:smooth(.36,1,u),a:1,shade:shade-.1*u});};
  for(const p of P.scuff){const a=g-p.at;lump(OX+p.x+p.s*p.v*slow(a,.18),OY-2-p.up*a,p,a);}
  if(h>0){
    for(const p of P.roll){const a=h-p.at;lump(FX+p.s*(p.x+p.v*slow(a,.085)),OY-3-p.up*a,p,a,.02);}
    for(const p of P.plume){const a=h-p.at;lump(FX+p.x+p.v*a,OY-8-p.up*slow(a,.06),p,a,.05);}
    for(const p of P.foot){const a=h-p.at;lump(TX-6+p.s*(p.x+p.v*slow(a,.12)),OY-3-p.up*slow(a,.05),p,a);}
  }
  const heat=h>0?exp(-h/6.5):0;
  puffs(L.sort((p,q)=>q.y+q.r-p.y-p.r),{f:back,low:OY+2,warm:heat>.05?(x,y)=>1.15*heat*clamp(1.1-hypot(x-FX,(y-OY)*1.4)/84):null});

  // ---- one: the whip of the blade. It is thin, it is over in two frames, its wind goes on to the target
  if(t<9){
    const u1=[.52,.88,1][t]??1,tail=t<2?0:smooth(1,8,t)*.98,age=max(0,t-2);
    sweep(whip,max(0,tail-.02),u1,(x,y,u,v)=>{
      const w=(u-tail)/max(.05,u1-tail),inner=1-.66*sin(PI*min(1,.06+w*.9))**.8*(1-smooth(1,8,t)*.6),edge=(v-inner)/(1-inner);if(edge<0)return;
      const hair=soft(v*24,u*3+40),rag=soft(v*58+9,u*7);
      if(hair*.6+rag*.4<(1-w)*1.6-1.05+age*.2-(edge>.8?.2:0))return;
      const lit=edge>.88?6.2-age*1.7:edge>.68?4.6-age:edge>.34?3+hair*.9-age*.35:edge>.12?1.8+hair*.6:1;
      put(front,x,y,STEEL[clamp(round(lit-(1-w)*2),0,6)],min(1,.3+w*1.6));
    });
    if(t<3){const [,,x,y]=whip(u1);halo(BLUE,x,y,42,.46);halo(BLUE,x-20,y-10,34,.3);}
  }
  for(const p of P.chips){const a=g-p.at;if(a<=0||a>=p.life)continue;const u=a/p.life,s=slow(a,.12),x=p.x+p.vx*s,y=min(OY-2,p.y+p.vy*s+.09*a*a);put(front,x,y,STEEL[u<.3?6:u<.6?4:2]);if(u<.5)put(front,x-(p.vx<0?-1:1),y,STEEL[3]);}

  // the edge of each stroke runs on through the air: one frame on its way, and at the target on the very frame of the hit
  for(const [i,[at,y,x0,ink,way,mass]] of WAVES.entries()){
    const k=t-at;if(k<-1||k>7)continue;
    if(k<5){
      const X=k<0?mix(x0,EDGE,.56):EDGE-k*1.5,u=max(0,k)/5,tall=(k<0?17:20+k*2)*(.7+.3*mass);
      for(let j=-tall;j<=tall;j+=.5){const v=j/tall,w=3.6*mass*(1-v*v)*(1-u);if(u>0&&soft(j/3.5+i*9,k*2)<u*2.3-1.2)continue;for(let d=0;d<max(1,w);d+=.7)put(front,X-v*v*(13-k*2)-d,OY+y+j,ink[d<1?(u<.2?6:u<.5?4:3):d<2?3:2],u<.7?1:.8);}
      for(const p of P.gust)if(p.hit===i){const x1=X-p.late-4,x=max(x0-12,x1-p.long*(1-u*.7)+k*3);for(let q=x;q<x1;q++){const v=(q-x)/(x1-x);put(front,q,OY+y+p.y,ink[v>.8&&u<.3?4:v>.4?3:2],v*(1-u));}}
    }
    // where it touches: the wound in the target. The first is a scratch; the second and the third cross each other
    if(k>=0&&k<4+2*mass){const go=max(0,k-1),cx=EDGE+17,cy=OY+y;gash(front,cx+cos(way)*go*2,cy+sin(way)*go*2,way,{long:[25,32,34,35,35,35,35][k]*mass,back:[22,24,22,18,13,8,4][k]*mass,wide:[7,8,5.4,3.6,2.4,1.8,1.4][k]*mass,key:own+i*5,flow:k*2,torn:clamp(go*.17),cool:max(0,k-.5)*.72,tones:ink});
      halo(i?PINK:BLUE,cx,cy,30+14*mass,(.2+.24*mass)*(1-k/6));}
    for(const p of P.spray)if(p.hit===i){const a=g-at-p.at;if(a<=0||a>=p.life)continue;const s=z=>[EDGE+20+p.vx*z,min(OY-1,OY+y-p.vy*z+.16*z*z)],[x,Y]=s(slow(a,.12)),[X,Z]=s(slow(max(0,a-1.3),.12)),u=a/p.life;trail(front,x,Y,X,Z,1,v=>ink[clamp(round(6-u*3.6-v*2.4),1,6)],u<.3?2:1);}
  }

  // ---- two: a cut down and a cut up. Each is a blade of light with a hard edge and a deep back; closed, they part into threads
  const z=g-CLOSE;
  for(const [arc,at,fat] of CUTS){
    const a=g-at;if(a<=0||a>14)continue;
    const s1=1-2**(-9*min(1,a/1.9)),u=clamp((a-3.4)/10),age=max(0,a-2.2),part=smooth(.05,1,u);
    for(let s=.004;s<s1;s+=.0046){
      const v=s/s1,w=fat*sin(PI*v**1.25)**.85*(1-u*.4);if(w<.5)continue;
      for(let d=0;d<=w;d+=.6){
        const q=d/w,hair=soft(d/2.6+at,s*7),lane=min(2,floor(q*3)),ends=abs(v-.5)*2;
        if(hair<u*2.6-1.15+(ends-.5)*u*1.2||hair<ends*1.7-1.25)continue;
        const [x,y]=arc(s,d+(lane-1)*part*13);if(y>OY-1)continue;
        const lit=q<.13?6.3-age*.75:q<.3?5-age*.55:q<.62?3.3+hair*.9-age*.22:q<.86?2.2+hair*.6-age*.12:1;
        put(front,x,y,ROSE[clamp(round(lit-(v<.2?(.2-v)*8:0)-(ends>.8?1:0)),0,6)]);
      }
    }
    if(a<5)for(let s=.2;s<s1;s+=.2){const [x,y]=arc(s,6);halo(PINK,x,y,30,.26*(1-a/6));}
  }
  if(z>0&&z<13){
    // where they cross both are open for two frames, along their own ways: no star, two wounds
    const k=floor(z);
    if(k<6)for(const [,,fat,way] of CUTS)gash(front,XX,XY,way,{long:[44,52,50,46,40,32][k],back:[40,46,42,36,28,20][k],wide:[11,12,7,4.4,3,2][k]*fat/21,key:own+fat,flow:z*2,torn:clamp((z-1.2)*.16),cool:max(0,z-1)*.75,tones:ROSE,low:OY-1});
    halo(PINK,XX,XY,72,.56*(1-z/7));
    for(const p of P.sparks){const a=z-p.at;if(a<=0||a>=p.life)continue;const at=s=>[XX+p.vx*s,min(OY-1,XY-p.vy*s+.15*s*s)],[x,y]=at(slow(a,.11)),[X,Y]=at(slow(max(0,a-1.4),.11)),u=a/p.life;trail(front,x,y,X,Y,1,v=>ROSE[clamp(round(6-u*3.8-v*2.2),1,6)],u<.4?2:1);}
  }

  // ---- three: heat runs together on the raised blade
  const r=g-C;
  if(r>-1&&h<=0){
    const [bx,by,ex,ey]=heave(0),k=clamp(r/5),mx=mix(bx,ex,.7),my=mix(by,ey,.7),up=g<OVER+.6;
    for(const p of P.draw){const a=r-p.at;if(a<=0||a>=p.life||!up)continue;const u=a/p.life,d=p.d*(1-u*u),D=p.d*(1-max(0,u-.2)**2),w=p.a+u*.7;trail(front,mx+cos(w)*d,my+sin(w)*d,mx+cos(w-.16)*D,my+sin(w-.16)*D,1,v=>FIRE[clamp(round(3+u*3-v*2.2),1,6)]);}
    if(up){
      for(let i=0;i<4;i++)lick(mix(bx,ex,.35+i*.2),mix(by,ey,.35+i*.2),-1.9+.2*sin(t*1.7+i),(8+15*k)*(1+.3*soft(t*.9,i*5)),3+3*k,{heat:.62+.3*k,bend:-.5,key:i*7+own,flow:t*.9});
      pour(front,{cap:6});
      for(let i=0;i<=40;i++){const v=i/40,x=mix(bx,ex,v),y=mix(by,ey,v);if(v<k*1.25){put(front,x,y,FIRE[soft(i/5,t)>-.2?8:7]);put(front,x+1,y-1,FIRE[7]);put(front,x,y-2,FIRE[5]);}}
      halo(LAMP,mx,my,24+34*k,.3+.26*k);
    }
  }
  // the arc: slow over the top, then all at once. What burns on its back stays behind and is drawn after it
  const w0=g-OVER;
  if(w0>0&&h<12){
    const K=k=>clamp(k/(FLOOR-OVER))**2,u1=h>-.35?1:K(w0),fall=max(0,h-1),tail=smooth(1.2,9,fall)*.97,when=u=>OVER+(FLOOR-OVER)*sqrt(u);
    for(const p of P.lick){
      if(p.u>u1)continue;const a=g-when(p.u),u=a/p.life;if(u<=0||u>=1)continue;
      const [x,y,X,Y]=heave(p.u),[,,A,Z]=heave(max(0,p.u-.05)),way=Math.atan2(Z-Y,A-X);
      lick(mix(x,X,.86),mix(y,Y,.86)-u*7,way+.34,p.long*(.45+.75*sin(PI*min(1,u*.9+.12))),p.w*(1-u*.45),{heat:1.02-u*.62,bend:p.bend,key:p.key,flow:a*1.2,root:clamp(u*1.5-.6),rags:u*.8});
    }
    pour(front,{cap:6});
    if(u1>.015)sweep(heave,max(0,tail-.02),u1,(x,y,u,v)=>{
      const w=(u-tail)/max(.04,u1-tail),age=max(0,g-when(u)-1.4),inner=1-.98*sin(PI*min(1,.1+w*.86))**.55*(1-smooth(1,9,fall)*.5),edge=(v-inner)/(1-inner);if(edge<0)return;
      const hair=soft(v*17-age*.3,u*3.4+70),rag=soft(v*40+3,u*8+20);
      if(hair*.6+rag*.4<(1-w)*1.45-1.05+fall*.13-(edge>.82?.2:0))return;
      const lit=edge>.9?8.2-age*.5:edge>.76?6.7-age*.42:edge>.44?5+hair*1.1-age*.38:edge>.16?3.4+hair-age*.3:1.8;
      put(front,x,y,FIRE[clamp(round(lit-(1-w)*1.6),0,8)],min(1,.4+w*1.8));
    });
    if(h<3)for(let i=0;i<4;i++){const u=max(0,u1-i*.13),[,,x,y]=heave(u);halo(LAMP,x,y,48-i*6,(.5-i*.1)*(h>0?1-h/3:1));}
  }

  // ---- the floor: it splits white hot, one crack goes on to the target, and all of it cools to a dark seam
  if(h>0){
    const fade=1-smooth(34,46,h);
    for(const [i,c] of P.cracks.entries())seam(back,c,FX,OY+1,1,i?16:138,h,i?22:27,FIRE.slice(0,8),STONE[0],STONE[4],fade,(x,y,e)=>halo(LAMP,x,y,15,.3*e));
    // the lips of the crack go up where it has just passed, and fall back
    for(const p of P.lips){
      const a=h-p.d/138-.5;if(a<=0||a>=p.life)continue;const [x,y,b]=toss(p.vx,p.vy,0,.62,.2,a),T=a<4?[FIRE[1],FIRE[2],FIRE[4],FIRE[5]]:STONE;
      chunk(p.side>0?front:back,p,FX+p.d+x,OY+(p.side>0?4:0)-y-1,p.r*min(1,(p.life-a)/7),p.turn*(b>1?14:min(a,14)),T,{land:OY+(p.side>0?5:1)});
    }
    // the blow: flat along the floor and one tear upwards. It stands for two frames before anything is let go
    if(h<8){
      const k=floor(h),go=max(0,h-2);
      gash(front,FX+go*3,FY-3,-.04,{long:[78,88,88,84,78,68,56,44][k],back:[58,64,62,56,48,38,26,16][k],wide:[13,15,11,7.4,5,3.6,2.6,2][k],key:own+3,flow:h*2,torn:clamp(go*.13),cool:max(0,h-1.6)*.6,tones:FIRE,low:OY+2});
      if(k<5)gash(front,FX-2,FY-2,-1.16,{long:[50,66,68,60,48][k],back:3,wide:[13,15,10,6.4,4][k],key:own+11,flow:h*3,torn:clamp(go*.2),cool:max(0,h-1.2)*.8,tones:FIRE,low:OY+1});
      // under the target, on the frame of the hit
      if(k<6)for(const [way,l,w] of [[-.07,1,1],[-.82,.72,.8]])gash(front,TX-10,FY-2,way,{long:[34,46,46,40,30,20][k]*l,back:way<-.5?3:[16,20,18,14,9,5][k],wide:[6,7.5,5.4,3.8,2.6,2][k]*w,key:own+17+way,flow:h*3,torn:.12+clamp(go*.18),cool:max(0,h-1)*.7,tones:FIRE,low:OY+1});
    }
    halo(LAMP,FX,OY-10,86,h<2?.62:.56*exp(-(h-2)/6));halo(LAMP,FX+6,OY-2,56,.36*exp(-h/11),1.6);halo(LAMP,TX-8,OY-10,40,.46*exp(-h/4.5));
    for(const p of P.fan){const a=h-p.at;if(a<=0||a>=p.life)continue;const at=s=>[p.x+p.vx*s,min(OY-1,FY-p.vy*s+.42*s*s)],[x,y]=at(slow(a,.07)),[X,Y]=at(slow(max(0,a-1.4),.07)),u=a/p.life;trail(front,x,y,X,Y,1,v=>FIRE[clamp(round(7-u*4-v*2),1,7)],u<.35?2:1);}
    for(const p of P.grit){const a=h-p.at;if(a<=0||a>=p.life)continue;const [x,y]=toss(p.vx,p.vy,0,.72,.3,a),k=min(1,(p.life-a)/6),q=a<5&&y>2;put(front,FX+x,OY-1-y,q?FIRE[5]:STONE[p.c],k);if(p.c>2)put(front,FX+x+1,OY-1-y,q?FIRE[3]:STONE[p.c-1],k);}
    for(const p of P.stones){const a=h-p.at;if(a<=0||a>=p.life)continue;const [x,y,b]=toss(p.vx,p.vy,0,.78,.3,a),T=a<3.4?[FIRE[1],FIRE[2],FIRE[4],FIRE[6]]:a<7?[STONE[0],STONE[1],FIRE[2],STONE[4]]:STONE;chunk(front,p,FX+x,OY-y-p.r*.5,p.r*min(1,(p.life-a)/7),p.turn*(b>2?20:min(a,20)),T,{land:OY});}
    for(const p of P.embers){const a=h-p.at;if(a<=0||a>=p.life)continue;const u=a/p.life,x=FX+p.x+p.vx*slow(a,.05)+sin(a*.24+p.ph)*4,y=OY-3-p.up*slow(a,.03);if(sin(a*.9+p.ph)>-.5){put(front,x,y,FIRE[u<.3?6:u<.65?4:2]);if(u<.45)put(front,x,y+1,FIRE[2]);}}
  }
  E.develop(40);
  return {back,front};
}
export const render=(n,seed=1)=>whole(halves(n,seed));
