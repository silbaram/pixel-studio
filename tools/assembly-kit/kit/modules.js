// The modules of the kit. A material says what a thing looks like; a module gives it a way to move and a moment, and hangs it on an
// event of the stage. The sums are those of the three confirmed drawings, so that the usual assembly is that drawing to the cell.
// What is written once as a function here (`sparks`, `embers`, `crumbs`, `stone`, `hollow`, `smallFire`, the smoke) serves several effects;
// what moves as one body and has no counterpart (the hand that gathers fire, the plates of the floor) stays one module of its own.
//
// {id, name, note, role, from, on, home, needs, materials, knobs, since, until, gather(x), draw:[[depth, x=>{}]]}
//   from   whose cards it takes        on/home  the event it hangs on, and the frame that event has where it comes from ('path': the way)
//   materials  what it can be painted with, its own first; which modules share a function is written down in roles.js
//   until  the last frame after its event on which it may still show something     since      the first one, if it begins before its event
//   depth  what is drawn earlier lies underneath
// `x` is one picture as this module sees it: x.t the frame on its own clock, x.X and x.F the place of its event and the floor, x.P its
// cards, x.k its knobs, x.keep(i) whether piece i is there, x.back and x.front the planes, x.a and x.h the clock of the way.
import {clamp,dice,grain,mix,smooth} from '../../remake-1/relief-forge.js';
import {ramp} from '../../remake-2/quiet-ink.js';
import {FIRE,SMOKE,SOOT,piece,slow,soft,toss} from '../../remake-64/style-a.js';

const {sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,PI}=Math,TAU=PI*2;
const LAMP={fireball:[255,122,4],rocket:[255,118,16],ground:[255,118,18]};
// what the fireball leaves behind: its smoke, its char, its dust
const HAZE=ramp('#302c45 #413c56 #554f6a #6e6681 #8b8198 #aaa1b3'),CHAR=ramp('#1c1628 #302838 #4b4155 #6e6276'),DUST=ramp('#554f6a #6e6681 #8b8198 #aaa1b3');
const STEEL=ramp('#14121e #2c2b40 #4c4f69 #7b829d #b4bdd2 #eef2fb'),PAINT=ramp('#3a0d14 #7c1a22 #c4322c #f0614a #ffa386');
const SLATE=ramp('#1f1a2c #332b48 #4e4370 #74679a #a093be'),HULL=ramp('#191722 #33324a #5b5f7b #9099b3 #dbe2ef');
const GLOW=ramp('#4a1626 #8f2320 #d0421a #f2781c #ffb23a'),dull=v=>GLOW.map((c,i)=>GLOW[max(0,i-v)]),blend=(A,B,k)=>k<=0?A:k>=1?B:A.map((a,i)=>{const b=B[i];let o=0xff000000;for(const s of [0,8,16])o|=round(mix(a>>>s&255,b>>>s&255,k))<<s;return o>>>0;});
const STONE=ramp('#201e32 #302c45 #4a4163 #6e6681 #9a90ab'),VIOLET=ramp('#4a4160 #6a5e85 #8b80a2 #b0a6c0'),EMBER=ramp('#e8893a #ffc764');
const hot=(v,lo=0)=>FIRE[clamp(round(v),lo,8)];
// How hot the torn mass is on each frame after the touch, and the hottest it may be anywhere: white, pale yellow, yellow, gold, orange, red.
const COOL=[1.04,1.02,.96,.86,.76,.68,.61,.55,.51,.48,.45,.42,.39,.36,.33],CAP=[.84,.84,.74,.63,.56,.5,.44,.38,.34,.31,.28,.25,.22,.19,.16];

// The clocks of the three drawings: how long ago it was thrown or fired (a) and since it struck (h).
const fireClock=t=>({g:t+.1,c0:t+.1-2.4,a:t+.1-28.5,h:t+.1-42.3}),rocketClock=t=>({g:t+.1,a:t-18,h:t-35}),groundClock=t=>({g:t+.2,h:t+.2-18.6});
// the toss of the fireball slides a little farther than that of style A
const tossFar=(vx,vy,h,G,b,g)=>{
  let x=0;for(let i=0;i<4;i++){const v=sqrt(vy*vy+2*G*h),T=(vy+v)/G;if(g<T)return [x+vx*g,h+vy*g-G*g*g/2,i];x+=vx*T;g-=T;vy=v*b;h=0;vx*=.55;if(vy<.35)break;}
  return [x,0,9];
};
const impactLight=x=>{const {h}=fireClock(x.t);x.b.lit(x.X-8+8,x.F-46-6,146,h<1?.54:.56*exp(-h/9));return h;};

// ==== written once, used by several effects ====================================================================================
// ---- sparks: thrown out, slowed by the air, drawn as a line back to where they were a moment ago
const sparks=(cards,{age,from,fall,drag,back,ink,wide,...line})=>x=>{
  const {b,k,F}=x;
  for(const [i,p] of x.P[cards].entries()){
    if(!x.keep(i))continue;const s=age(x.t,p),life=p.life*k.life;if(s<=0||s>=life)continue;
    const [X0,Y0]=from(x,p),at=s=>[X0+p.vx*s*k.spread,min(F-1,Y0-p.vy*s*k.spread+fall*s*s)],[px,py]=at(slow(s,drag)),[qx,qy]=at(slow(max(0,s-back),drag)),u=s/life;
    b.streak(x.front,px,py,qx,qy,v=>ink(u,v),(u<wide?2:1)*k.size,line);
  }
};
// ---- embers: small coals that rise, sway and blink
const embers=({drag,sway,dark,steps,side})=>x=>{
  const h=x.h1,{k,F}=x;
  for(const [i,p] of x.P.embers.entries()){
    if(!x.keep(i))continue;const s=h-p.at,u=s/(p.life*k.life);if(s<=0||u>=1||sin(s*.8+p.ph)<dark)continue;
    const px=x.X+p.x*k.spread+p.vx*s+sin(s*sway+p.ph)*6,py=F-p.y*k.spread-p.up*slow(s,drag);
    x.b.put(x.front,px,py,FIRE[u<.35?steps[0]:u<.65?steps[1]:steps[2]]);if(u<side[0])x.b.put(x.front,px+1,py,FIRE[u<side[1]?side[2]:side[3]]);
    if(k.size>1.4)x.b.put(x.front,px,py-1,FIRE[u<.35?steps[1]:steps[2]]);
  }
};
// ---- crumbs: earth thrown up in single cells
const crumbs=(cards,{high,G,bounce,tones,drift,wide,gone})=>x=>{
  const h=x.h1,{k,F}=x;
  for(const [i,p] of x.P[cards].entries()){
    if(!x.keep(i))continue;const s=h-(p.late??p.at),life=p.life*k.life;if(s<=0||s>=life)continue;
    const [tx,y]=toss(p.vx*k.spread,p.vy*k.spread,high,G,bounce,s),q=min(1,(life-s)/9)*gone(h,k.life),X=x.X+p.x+drift(p,s,tx,k.spread);
    x.b.put(x.front,X,F-1-y,s<4?FIRE[5]:tones[p.c],q);if(wide(p)||k.size>1.4)x.b.put(x.front,X+1,F-1-y,s<4?FIRE[3]:tones[max(0,p.c-1)],q);
  }
};
// ---- one piece of stone, facetted or chipped, whichever the module is painted with
const shapes=new Map(),facets=s=>{let P=shapes.get(s);if(!P)shapes.set(s,P=piece(dice(s+7,41),1.15,.85));return P;};
const stone=(x,own,P,chip,px,py,r,turn,tones,o={})=>(x.material??own)==='stone.facet'?x.b.chunk(x.front,P??facets(chip),px,py,r,turn,own==='stone.facet'?tones:tones.slice(0,4),o):
  x.b.rock(x.front,px,min(py,(o.land??1e9)-r*.6),r,(P?.ph??0)+turn,chip,own==='stone.chip'?tones:tones.slice(-4),o.k??1);
// ---- a hollow in the floor that glows from its middle and cools; the last thing to go
const hollow=(x,[x0,x1,y0,y1],at,ink)=>{
  const z=x.k.size;for(let j=ceil(y0*z);j<=y1*z;j++)for(let i=ceil(x0*z);i<=x1*z;i++){const [d,w,out]=at(i/z,j/z);if(out)continue;const [dy,c,q]=ink(d,w,j/z);x.b.put(x.back,x.X+i,x.F+dy+j,c,q);}
};
// ---- cracks that open from the middle, glow and cool from their far ends
const wider=(c,z)=>z===1?c:{long:c.long*z,L:c.L.map(l=>l.map((v,i)=>i<6?v*z:v))};
// ---- smoke that is carried along or rises: one puff of the grain sort, or of the curled sort
const puff=(L,x,p,px,py,r,thin,spin=0,ink=0)=>{if(thin<1)L.push([px,py,r*x.k.size,thin,p.u+spin,p.v2,ink]);};
const curl=(L,p,px,py,r,gone,o)=>L.push({x:px,y:py,r,spin:p.spin,turn:p.turn,key:p.key,gone,...o});
// ---- small fires where burning bits land: a grain tongue, or the plain flame of style A
const smallFire=(x,own,px,py,h,w,ph,{k=1,heat=1,front=true}={})=>{const f=front?x.front:x.back;(x.material??own)==='flame.grain'?x.b.tongue(f,x.t,px,py,h,w,ph,k):x.b.flame(f,px,py,h,w,ph,heat,k);};

// ---- what warms a cloud of the rocket: the blast for a while, before that the jet and the muzzle
const rocketWarm=x=>{
  const {a,h}=x.stage.path?x.stage.path.clock(x.T):{a:-1,...x.stage.clock(x.T)},{path,events:{launch,hit}}=x.stage,OY=x.F,TX=hit.x,q=x.k.warm;if(!q)return null;
  const near=h>=0&&h<24?1-smooth(8,24,h):0,flying=path&&a>=0&&h<0,nx=flying?path.nose(a):0,ny=flying?path.y(a):0,RX=launch?launch.x-34:0,RY=OY-42;
  return near?(x,y)=>q*near*clamp(1.1-hypot((x-TX-16)*.8,(y-OY+42)*.95)/96):flying?(x,y)=>q*max(clamp(1.06-hypot(x-nx+76,(y-ny)*1.5)/64),a<5?clamp(1.15-hypot(x-RX+34,(y-RY)*1.4)/110)*(1-a/5):0):null;
};
// The looks of smoke. Puffs of the grain sort make one cloud, whatever look they have; the curled sort makes one cloud for each look.
// `ink` paints a grain cell, `curl` says how the rolls are toned. Each look has both, so that a module can be given the other smoke.
const step=(tones,l)=>tones[clamp(floor((.1+l*.74)*tones.length),0,tones.length-1)];
const plainInk=(tones,low,warm)=>x=>{const heat=warm(x);return (f,k)=>(X,Y,l,m)=>{if(Y>x.F+low)return;const e=heat?heat(X,Y)-abs(l-.45)*.3:0;x.b.put(f,X,Y,e>.36?FIRE[e>.74?3:e>.54?2:1]:step(tones,l),m*k);};};
const LOOK={
  kicked:{id:'kicked',kind:'grain',depth:24,ink:x=>(f,k)=>(X,Y,l,m)=>{if(Y>x.F+5)return;x.b.put(f,X,Y,DUST[l>.72?3:l>.46?2:l>.2?1:0],m*k);},curl:x=>({tones:DUST,low:x.F+4})},
  haze:{id:'haze',kind:'grain',depth:24,ink:x=>(f,k)=>(X,Y,l,m)=>{if(Y>x.F+5)return;x.b.put(f,X,Y,HAZE[l>.9?5:l>.62?4:l>.3?3:l>.06?2:1],m*k);},curl:x=>({tones:HAZE,low:x.F+4})},
  // the smoke after the splash is lit from below for as long as the fire lasts
  after:{id:'after',kind:'grain',depth:24,ink:x=>{const h=x.t+.1-42.3,TX=x.X,OY=x.F,w=x.k.warm;return h<34&&w?(f,k)=>(X,Y,l,m)=>{if(Y>OY+5)return;const e=w*clamp(1.15-hypot((X-TX)*1.1,Y-OY+40)/92)*(1-h/34)+(grain(X*2.4,Y*2.4)-.5)*.4-abs(l-.4)*.3;x.b.put(f,X,Y,e>.34?FIRE[e>.7?3:e>.5?2:1]:HAZE[l>.9?5:l>.62?4:l>.3?3:l>.06?2:1],m*k);}:LOOK.haze.ink(x);},curl:x=>({tones:HAZE,low:x.F+4,warm:rocketWarm(x)})},
  bank:{id:'bank',kind:'grain',depth:24,ink:x=>{const h=x.t+.2-18.6,warm=h>0?exp(-h/6)*x.k.warm:0,OX=x.X,OY=x.F;return (f,k)=>(X,Y,l,m)=>{if(Y>OY+38)return;const e=warm*clamp(1.15-hypot(X-OX,(Y-OY)*1.3)/130)-(l>.6?.18:0);x.b.put(f,X,Y,e>.3?EMBER[e>.62?1:0]:VIOLET[l>.76?3:l>.5?2:l>.16?1:0],m*k);};},curl:x=>({tones:VIOLET,low:x.F+9,warm:rocketWarm(x)})},
  shot:{id:'shot',kind:'curl',depth:20,ink:plainInk(SMOKE,5,rocketWarm),curl:x=>({tones:SMOKE,low:x.F+4,warm:rocketWarm(x)})},
  swept:{id:'swept',kind:'curl',depth:22,ink:plainInk(SLATE,9,rocketWarm),curl:x=>({tones:SLATE,low:x.F+9,warm:rocketWarm(x)})},
  wisp:{id:'wisp',kind:'curl',depth:23,ink:plainInk(SOOT,3,()=>null),curl:x=>({tones:SOOT,low:x.F+2,thick:2,asLaid:true})},
  soot:{id:'soot',kind:'curl',depth:25,ink:plainInk(SOOT,3,rocketWarm),curl:x=>({tones:SOOT,low:x.F+2,warm:rocketWarm(x)})}
};
const SMOKES=['smoke.grain','smoke.curl'],CURLS=['smoke.curl','smoke.grain'],TORN=['fire.torn','fire.grain'],GRAIN=['fire.grain','fire.torn'];

// ---- the fire of a blow, painted as grain fire or as one torn mass. Both take the same lumps
// {x,y,r,heat,thin,u,v} for the grain, {ux,uy,long,key,hole} for the torn one
const splash=(x,L,h,{rough,flat,bump,X,Y,small=0})=>{
  const {b,F}=x,core=3.1*exp(-h/3.4),reach=34+6*h;
  if(L.length)b.grainFire(L,(px,py,l,q,p,r,fold)=>{if(py>F+5)return;const e=q/255+(l-.45)*.46,far=hypot(px-X+2,(py-Y)*.9)/reach,face=(.45*p+.72*r+.55*3)/sqrt(p*p+r*r+9);
    b.put(x.front,px,py,b.tone(px,py,min(8,q/255*(6.3+.6*exp(-h/3))+(.58*face+.42*l-.5)*4.6-max(0,fold)*2.8-min(0,fold)*.5+core*max(-.35,.8-far*1.5)),h<12?1:small),e<.15?.7:1);},rough,flat,bump);
};
const torn=(x,L,h,low)=>x.b.blaze(L,{f:x.front,low,flow:x.t*2.4,cap:CAP[clamp(floor(h),0,CAP.length-1)]});

const once=[];const add=m=>{m.since??=0;once.push(m);return m;};
const until=(own,life=1)=>({own,life});

// ==== before the flight =======================================================================================================
add({id:'cast.fireball',name:'손에 모이는 불',note:'사방의 불길이 손으로 말려 들고 고리 셋이 조이며 불덩이가 커집니다. 던지는 순간 고리 하나가 터집니다.',role:'cast',from:'fireball',on:'launch',home:29,materials:['fire.ball'],knobs:['size','spread','amount'],since:-26,until:until(5),
  draw:[[14,x=>{
    const {b,t,P,F:OY,k:{size,spread}}=x,{c0,a,g}=fireClock(t),HX=x.X+30,HY=OY-44;if(!(c0>0&&a<.5))return;
    const k=clamp(c0/22),pulse=P.hoops.reduce((m,p)=>{const b=c0-p.at-7;return b>0?max(m,exp(-b/2.2)):m;},0),r=((4+10.5*k**.8)*(1+.16*pulse)+sin(t*1.7)*.4)*size,back_=smooth(24.2,28,g),px=HX-back_*3,py=HY-2;
    b.lit(px,py,50+34*k+18*pulse,.34+.2*k+.12*pulse);
    for(const [n,p] of P.draw.entries()){if(!x.keep(n))continue;const s=c0-p.at,u=s/p.life;if(u<=0||u>=1.2)continue;
      const at=q=>{const A=p.a+p.spin*q*q,D=p.d*spread*(1-q*q)+r*.8;return [px+cos(A)*D,py+sin(A)*D*p.flat];},N=ceil(p.d*spread*.9)+8,tail=.3;
      for(let i=0;i<=N;i++){const v=i/N,q=u-v*tail;if(q<0||q>1)continue;const [X,Y]=at(q),w=p.w*sin(PI*min(1,v*1.3+.12))*(.35+.65*q);if(Y>OY-2)continue;for(let d=-w;d<=w;d+=.8)b.put(cos(p.a*3)>0?x.front:x.back,X+d*.3,Y+d,b.tone(X+d*.3,Y+d,2.4+q*4.6-abs(d)/max(1,w)*2-v*2.4,1),min(1,q*5));}}
    for(const p of P.hoops){const u=(c0-p.at)/7;if(u<=0||u>=1)continue;const D=r+2+42*(1-u*u)*spread,C=cos(p.tilt),S=sin(p.tilt),N=ceil(D*8);
      for(let i=0;i<N;i++){const A=i/N*TAU,m=grain(A*30+p.k+t*3,p.k);if(m<.3-u*.2)continue;const w=1+3.4*u*(m-.2);for(let d=0;d<w;d++){const X=cos(A)*(D+d),Y=sin(A)*(D+d)*p.flat,qy=py+X*S+Y*C;if(qy<OY-2)b.put(sin(A)<0?x.back:x.front,px+X*C-Y*S,qy,b.tone(px+X*C-Y*S,qy,3.2+u*4.2-d*1.4,1),min(1,u*3));}}}
    b.ball(x.front,t,px,py,r,r*(2.3+.5*sin(t*1.1)),.08,-1,0,t*11);
    x.shine('soft',LAMP.fireball,px,py,50+34*k+18*pulse,.34+.2*k+.12*pulse);x.shine('soft',LAMP.fireball,px,OY-3,54,.14*k,1.8);
  }],[36,x=>{
    const {b,t}=x,{a}=fireClock(t),SX=x.X+56,HY=x.F-44;if(!(a>0&&a<4.5))return;
    b.lit(SX+a*22.67-8,HY-2-3*sin(PI*a/13.8),86,.56,1.35);
    const u=a/4.5,D=(10+24*(1-(1-u)**2))*x.k.size;for(let i=0;i<150;i++){const A=i/150*TAU;if(grain(A*26,4)<u*1.15-.15)continue;for(let d=0;d<3.4*(1-u);d++)b.put(cos(A)<0?x.back:x.front,SX+6+u*12+cos(A)*(D*.32-d),HY+sin(A)*(D-d),b.tone(SX+6+u*12+cos(A)*(D*.32-d),HY+sin(A)*(D-d),7-u*4-d),1-u*.5);}
  }]]});
add({id:'cast.rocket',name:'발사 화염과 불티',note:'포신 뒤로 길고 앞으로 짧은 불길이 두 장 머물다 뿌리부터 떨어집니다.',role:'cast',from:'rocket',on:'launch',home:18,materials:['fire.jet'],knobs:['size','spread','amount'],until:until(14),
  draw:[[30,x=>{
    const {b,t,P,F:OY,k:{size,spread}}=x,{a}=rocketClock(t),MX=x.X+42,MY=OY-50,RX=x.X-34,RY=OY-42;
    if(a>=0&&a<6){
      const go=[.86,1.1,1.02,.86,.66,.5][a];
      for(const [px,py,d,l,w] of [[RX,RY,PI,128,17],[MX,MY,0,66,14]])for(const [s,m,v,key] of [[0,1,1,1],[.13,.74,.7,2],[-.15,.66,.7,3],[.3,.4,.5,4],[-.32,.36,.5,5]])b.lick(px,py,d+s+.03*sin(P.own+key),l*m*go*size,w*v*(1-a*.1)*size,{heat:1.03-.12*a,bend:s*.6,key:key*7+P.own+(d?0:30),flow:t*1.3,root:smooth(1.6,6,a)*.9,rags:smooth(1,5,a)*.8,low:OY-2});
      b.pour(x.front,{cap:a<2?7:6});
      x.shine('rings',LAMP.rocket,RX-30,RY,74,.5-.08*a,1.5);x.shine('rings',LAMP.rocket,MX+18,MY,50,.46-.08*a);
    }
    if(a>=0)spit(x);
  }]]});
const spit=sparks('spit',{age:(t,p)=>t-18+.4-p.at,from:(x,p)=>p.b?[x.X-34-10,x.F-42]:[x.X+42+8,x.F-50],fall:.3,drag:.09,back:1.2,wide:.4,ink:(u,v)=>6.6-u*3.6-v*2.4});

// ---- the steel body of the rocket: head, bands, nozzle and fins, turned by `lean`
const hullOf=(b,f,px,py,lean,size=1)=>{
  const c=cos(lean),s=sin(lean);
  for(let j=-ceil(18*size);j<=18*size;j++)for(let i=-ceil(31*size);i<=30*size;i++){
    const u=(i*c+j*s)/size,d=(j*c-i*s)/size,tip=clamp((u-11)/18),B=tip>0?6.8*sqrt(max(0,1-tip*tip)):6.8;let p=0;
    const e=d/max(1,B),lv=e<-.72?3:e<-.3?5:e<.1?4:e<.5?3:e<.82?2:1;
    if(u>=-24&&u<=29&&abs(d)<=B){p=u>11||u>-19&&u<-14?PAINT[clamp(lv-1,0,4)]:STEEL[lv];if(abs(u+4)<.6||abs(u-10.6)<.6)p=STEEL[max(0,lv-3)];}
    else if(u>=-28&&u<-24&&abs(d)<=4.6+(-24-u)*.5)p=u<-27?hot(abs(d)<3?7:5):STEEL[d<-1?2:1];
    else{const o=abs(d)-6.4;if(o>=0&&o<9&&u>-29&&u<-15-o*.62){const edge=u>-16.6-o*.62;p=STEEL[d<0?(edge?5:o>6?4:3):(edge?3:1)];}}
    if(abs(d)<1.1&&u<-15&&u>-27)p=STEEL[u>-17?4:1];
    if(p)b.put(f,px+i,py+j,p);
  }
};

// ==== on the way ==============================================================================================================
add({id:'body.fireball',name:'끓는 불덩이',note:'겉면이 끓는 불덩이와 갈라지는 앞바람입니다.',role:'body',from:'fireball',on:'path',home:0,materials:['fire.ball'],knobs:['size','spread'],until:until(0),
  draw:[[34,x=>{
    const {b,a,h,path,t,F:OY,k:{size,spread}}=x;if(!(a>0&&h<0))return;
    const px=path.mid(a),py=path.y(a),k=clamp(a/3.4),r=14.5*size;
    b.lit(path.mid(a)-8,py,86,.56,1.35);
    b.ball(x.front,t,px,py,r,mix(22,74,k)*spread,-1,-.02,.16,t*26);
    // the air it parts: a thin bow ahead of it
    for(let i=-16;i<=16;i++){const v=i/16;if(grain(i*5+t*31,8)<.3+.5*abs(v))continue;b.put(x.front,px+r+5-v*v*13,py+v*(r+6),FIRE[5],.8*k);}
    x.shine('soft',LAMP.fireball,px-8,py,86,.56,1.35);x.shine('soft',LAMP.fireball,px-20,OY-3,66,.2,1.9);
  }]]});
add({id:'body.rocket',name:'로켓과 분사 불꽃',note:'처졌다가 속도를 얻는 로켓입니다. 빠를수록 분사 불꽃이 길어집니다.',role:'body',from:'rocket',on:'path',home:0,materials:['steel.hull'],knobs:['size','spread'],until:until(0),
  draw:[[34,x=>{
    const {b,a,h,path,P,F:OY,t,k:{size,spread}}=x;if(!(a>=0&&h<0))return;
    const nx=path.nose(a),ny=path.y(a),v0=path.nose(a+.5)-path.nose(a-.5),lean=clamp(.06*cos(PI*a/9)*(1-a/20),-.06,.08),c=cos(lean),s=sin(lean),px=nx-29*size*c,py=ny,J=(34+v0*1.9)*spread;
    // its jet: short while it crawls, long and torn when it has gathered speed; the white heart is only at the nozzle
    for(const [q,m,w,key] of [[0,1,6.4,1],[.07,.66,4.6,2],[-.08,.6,4.6,3]])b.lick(px-27*c*size,py-27*s*size,PI+q+lean,J*m*size,w*(1+min(.35,v0/60))*size,{heat:1.02,key:key*9+P.own,flow:t*2.1,rags:.32});b.pour(x.front,{cap:7});
    hullOf(b,x.front,px,py,lean,size);
    // the air that is pushed together in front of it when it is fast
    if(v0>14)for(let i=-13;i<=13;i++){const v=i/13;if(soft(i/4+t*2,3)<-.3+.5*abs(v))continue;b.put(x.front,min(x.stage.events.hit.x-20-3,nx+5-v*v*13),py+i,SMOKE[6],.8*(1-abs(v)*.6));}
    x.shine('rings',LAMP.rocket,px-40,py,58,.42,1.3);x.shine('rings',LAMP.rocket,px-30,OY-3,46,.15,2);
  }]]});
add({id:'wake.fireball',name:'떨어져 나가는 꼬리 불길',note:'불덩이가 지나간 자리에 불길 덩어리가 남아 식습니다.',role:'wake',from:'fireball',on:'path',home:13.8,materials:GRAIN,knobs:['size','spread','amount','life'],until:until(17,12),
  draw:[[33,x=>{
    const {b,a,h,path,F:OY,k}=x;if(!(a>0))return;
    const hit=x.stage.events.hit;if(h>0)b.lit(hit.x-8+8,OY-46-6,146,h<1?.54:.56*exp(-h/9));else b.lit(path.mid(a)-8,path.y(a),86,.56,1.35);
    const L=[],own=(x.material??'fire.grain')==='fire.grain';
    for(const [i,p] of x.P.shed.entries()){if(!x.keep(i))continue;const B=p.b*x.ratio,s=a-B,u=s/(p.life*k.life);if(s<=0||u>=1||p.b>13.6)continue;
      const X=path.behind(B,'fireball')-10+p.v*slow(s,.16)*k.spread,Y=min(OY-6,path.lane(B)-2+p.y*(.5+u)*k.spread+p.vy*slow(s,.1)-s*s*.05),r=p.r*(1.05-.35*u)*k.size,thin=max(0,u*1.25-.3),e=p.heat-u*.92;
      L.push(own?[X,Y,r,thin,p.u+s*2,p.v2,round(255*clamp(e))]:{x:X,y:Y,r:r*.9,heat:clamp(e)*.86,ux:-.95,uy:-.2,long:.8,key:p.u*.3,hole:thin});}
    if(!L.length)return;
    if(!own){b.blaze(L,{f:x.front,low:OY-2,flow:x.t*2.4,cap:.74});return;}
    b.grainFire(L,(X,Y,l,q,p,r,fold)=>{const e=q/255+(l-.45)*.4,face=(.45*p+.72*r+.55*3)/sqrt(p*p+r*r+9);b.put(x.front,X,Y,b.tone(X,Y,min(7,q/255*6.9+(.6*face+.4*l-.45)*3.8-max(0,fold)*1.6)),e<.16?.7:1);},.6,3,.34);
  }]]});
add({id:'trail.fireball',name:'옅은 꼬리 아지랑이',note:'불덩이가 지나간 길에 늦게 피는 옅은 연기입니다.',role:'trail',from:'fireball',on:'path',home:13.8,materials:SMOKES,knobs:['size','spread','amount','life','warm'],until:until(43,34),
  gather:x=>{
    const {a,path,k}=x;if(!(a>0))return;const L=[];
    for(const [i,p] of x.P.haze.entries()){if(!x.keep(i))continue;const B=p.b*x.ratio,s=a-B-p.at,u=s/(p.life*k.life);if(s<=0||u>=1||p.b>13.2)continue;puff(L,x,p,path.behind(B,'fireball')+p.v*slow(s+4,.12)*k.spread,path.lane(B)-6+p.y*k.spread-p.up*s,p.r*(.6+.6*sqrt(u)),.24+u*.8,s*.4);}
    x.smoke(LOOK.haze,L);
  }});
add({id:'trail.rocket',name:'말리는 꼬리 연기',note:'로켓이 지나간 길에 크고 작은 연기가 말리며 남습니다.',role:'trail',from:'rocket',on:'path',home:17,materials:CURLS,knobs:['size','spread','amount','life','warm'],until:until(86,86),
  gather:x=>{
    const {a,path,F:OY,k}=x;if(!(a>=0))return;const L=[];
    for(const [i,p] of x.P.trail.entries()){if(!x.keep(i))continue;const B=p.b*x.ratio,s=a-B-1.2;if(!(s>0))continue;rolled(L,x,p,path.behind(B,'rocket')+p.v*slow(s,.09)*k.spread,path.lane(B)+p.off-p.up*s+sin(s*.11+p.key)*2.4*min(1,s/12)+s*s*.0012,s,OY);}
    x.smoke(LOOK.shot,L);
  }});
const rolled=(L,x,p,px,py,s,OY)=>{const u=s/(p.life*x.k.life);if(s>0&&u<1)L.push({x:px,y:min(OY-2,py),r:p.r*(.62+.5*sqrt(min(1,s/20)))*x.k.size,flat:.9,spin:p.spin,turn:p.turn+p.spin*s*.045,key:p.key,gone:smooth(.34,1,u),a:.95-.15*u});};
add({id:'kick.fireball',name:'발밑 먼지',note:'던지며 디딘 발에서 낮게 밀려나는 먼지입니다.',role:'kick',from:'fireball',on:'launch',home:29,materials:SMOKES,knobs:['size','spread','amount','life'],until:until(26,25),
  gather:x=>{
    const {a}=fireClock(x.t),{k,F:OY}=x;if(!(a>0))return;const L=[];
    for(const [i,p] of x.P.push.entries()){if(!x.keep(i))continue;const s=a-p.at,u=s/(p.life*k.life);if(s>0&&u<1)puff(L,x,p,x.X+24+p.vx*slow(s,.13)*k.spread,OY-3-p.up*s,p.r*(.4+.75*sqrt(u)),u*1.14-.08,s*.4);}
    x.smoke(LOOK.kicked,L);
  }});
add({id:'kick.rocket',name:'발사 연기',note:'포신 뒤로 크게, 앞으로 조금 뿜어 나오는 연기입니다.',role:'kick',from:'rocket',on:'launch',home:18,materials:CURLS,knobs:['size','spread','amount','life','warm'],until:until(56,54),
  gather:x=>{
    const {a}=rocketClock(x.t),{k,F:OY}=x,MX=x.X+42,MY=OY-50,RX=x.X-34,RY=OY-42;if(!(a>=0))return;const L=[];
    for(const [i,p] of x.P.rear.entries()){if(!x.keep(i))continue;const s=a+.6-p.at,e=slow(s,.16)*k.spread;rolled(L,x,p,RX-8-p.v*e,RY+p.y*e*.7-p.up*s,s,OY);}
    for(const [i,p] of x.P.kick.entries()){if(!x.keep(i))continue;const s=a+.6-p.at,e=slow(s,.16)*k.spread;rolled(L,x,p,MX+6+p.v*e,MY+p.y*e-p.up*s,s,OY);}
    x.smoke(LOOK.shot,L);
  }});

// ==== the blow ================================================================================================================
add({id:'blast.fireball',name:'퍼지는 불길 덩어리',note:'부딪힌 불덩이가 여러 덩이로 갈라져 표적 뒤로 퍼지고 바닥을 훑습니다. 알갱이 결이 보이는 불입니다.',role:'blast',from:'fireball',on:'hit',home:43,materials:GRAIN,knobs:['size','spread','amount','life'],until:until(35,31),
  draw:[[50,x=>{
    const {k,F:OY,P}=x,h=impactLight(x),TX=x.X,BX=TX-8,BY=OY-46;if(!(h>0))return;
    const own=(x.material??'fire.grain')==='fire.grain',L=[],put=(px,py,r,thin,u,v,e,ux,uy)=>L.push(own?[px,py,r,thin,u,v,round(255*clamp(e))]:{x:px,y:py,r:r*.86,heat:clamp(e,0,1.1)*COOL[min(COOL.length-1,floor(h))]+.08,ux,uy,long:.74,key:u*.2,hole:thin});
    // a skirt of flame that runs out over the floor, and lumps of it thrown on past the target and stopped by the air
    for(const [i,p] of P.floor.entries()){if(!x.keep(i))continue;const s=h-p.at,u=s/(p.life*k.life);if(s<=0||u>=1)continue;const r=p.r*(.6+.5*sqrt(u))*(u>.6?1.5-u*.85:1)*k.size;put(TX-4+p.s*(8+p.v*slow(s,.15))*k.spread,OY-r*.42,r,max(0,u*1.2-.3),p.u+s*1.4,p.v2,p.heat*(1-u*.9),p.s*.9,-.3);}
    for(const [i,p] of P.fire.entries()){if(!x.keep(i))continue;const s=h-p.at,u=s/(p.life*k.life);if(s<=0||u>=1)continue;const e=slow(s,.21),r=p.r*(.55+.62*(1-(1-min(1,s/5))**2))*(u>.6?1-(u-.6)*1.35:1)*k.size,l=hypot(p.vx,p.vy)||1;put(BX+4+p.vx*e*k.spread+p.spin*s*.3,min(OY-r*.3,BY+p.vy*e*k.spread-s*s*.062-s*.55),r,max(0,u*1.5-.36),p.u+s*1.2,p.v2+s*.5,p.heat*(1.02-u*1.02),p.vx/l,p.vy/l-.2);}
    if(own)splash(x,L,h,{rough:.58,flat:3,bump:.36,X:BX,Y:BY});else torn(x,L,h,OY+5);
    x.shine('soft',LAMP.fireball,BX+8,BY-6,146,h<1?.54:.56*exp(-h/9));
  }]]});
add({id:'blast.rocket',name:'찢겨 식는 폭발',note:'한 덩어리로 찢긴 불이 날아온 방향으로 실려 가며 노랑 · 주황 · 진홍으로 식습니다.',role:'blast',from:'rocket',on:'hit',home:35,materials:TORN,knobs:['size','spread','amount','life'],until:until(23,23),
  draw:[[50,x=>{
    const {h}=rocketClock(x.t),{b,k,F:OY}=x,TX=x.X,BY=OY-42;if(!(h>=0))return;
    const own=(x.material??'fire.torn')==='fire.torn';
    if(h<23*k.life){
      const L=[];for(const [i,p] of x.P.petals.entries()){if(!x.keep(i))continue;const s=h+.5-p.late;if(s<=0)continue;const on=cos(p.a),e=slow(s,.26)*k.spread,u=s/((16+4*on+p.r*.1)*k.life),r=p.r*(.5+.74*(1-(1-min(1,s/3.6))**2))*(u>.5?max(0,1-(u-.5)*1.7):1)*k.size;if(u>=1.08)continue;
        const X=TX-4+on*p.v*e+s*(1.3+.5*on),Y=min(OY-r*.34,BY+sin(p.a)*p.v*e*.92-s*s*.06-s*.6);
        L.push(own?{x:X,y:Y,r,heat:p.heat*COOL[min(COOL.length-1,h)],ux:on*.9+.2,uy:sin(p.a)*.9-.28,long:min(1,.74+.03*s),key:p.key,hole:.8*smooth(4,17,s)}:[X,Y,r*1.08,max(0,u*1.3-.4),p.key*4+s*1.2,p.key*2.3+s*.5,round(255*clamp(p.heat*(1.02-u)))]);}
      if(own)b.blaze(L,{f:x.front,low:OY+5,flow:x.t*2.4,cap:CAP[min(CAP.length-1,h)]});
      else{b.lit(TX,BY-6,146,h<1?.54:.56*exp(-h/9));splash(x,L,h+.8,{rough:.58,flat:3,bump:.36,X:TX-8,Y:BY});}
    }
    x.shine('rings',LAMP.rocket,TX+6,BY,136,h<2?.66:.56*exp(-(h-1)/3.4));x.shine('rings',LAMP.rocket,TX+40,BY,96,h<2?.44:.36*exp(-(h-1)/2.8));
  }]]});
// the touch itself: a hard flat disc across the flight, white for as many frames as `rows` says
add({id:'strike.fireball',name:'벌어지는 불 고리와 흰 접점',note:'불덩이가 표적 앞면에서 고리로 벌어지고, 부딪힌 자리만 두 장 희게 빛납니다.',role:'strike',from:'fireball',on:'hit',home:43,materials:['fire.grain'],knobs:['size','spread'],until:until(9),
  draw:[[48,x=>{
    const h=impactLight(x),{b,F:OY,k}=x,BX=x.X-8,BY=OY-46;if(!(h>0&&h<9))return;
    const u=h/9,D=(20+62*(1-(1-u)**2.3))*k.spread,flat=.34,cx=BX-10-u*14;
    for(let i=0;i<D*9;i++){const A=i/(D*9)*TAU,m=grain(A*34+3,h*2.6),X=cos(A),Y=sin(A),w=(17*(1-u)**1.2+1.5)*(.4+m)*k.size,z=smooth(.42,.8,grain(A*13+40,A*A*3+7)),G=(3+30*z*min(1,h/3))*(1-u*.55)*k.size;if(m<u*1.05-.3||BY+Y*D>OY-1)continue;for(let d=-G;d<w;d++){const o=d<0?-d/G:0;if(o>0&&m*.5+z*.6<o*.75)continue;const px=cx+X*(D-d)*flat-d*.5-o*o*G*.45,py=min(OY-1,BY+Y*(D-d));b.put(X>0?x.back:x.front,px,py,b.tone(px,py,7.6-u*3.6-(max(0,d)/w)**1.4*4.4+(m-.5)*1.5-o*3.4,1));}}
  }],[56,x=>{
    const h=impactLight(x),{b,F:OY,k,t}=x,BX=x.X-8,BY=OY-46,f=t-43;if(!(h>0&&h<2.2))return;
    const r=(h<1?20:15)*k.size;for(let j=ceil(-r*2);j<=r*2;j++)for(let i=ceil(-r);i<=r;i++){const d=hypot(i/r,j/r/1.7)+(grain(i*3+f*50,j*3)-.5)*.3;if(d<1&&BY+j<OY)b.put(x.front,BX-8+i,BY+j,b.tone(BX-8+i,BY+j,d<.5?8:d<.66?7.2:d<.84?6:4.6));}
  }]]});
add({id:'strike.rocket',name:'꿰뚫는 불줄기와 흰 접점',note:'표적 뒤로 길게 뚫고 나가는 불줄기, 뒤로 튀는 짧은 줄기, 두 장의 흰 접점과 바닥을 쓰는 압력입니다.',role:'strike',from:'rocket',on:'hit',home:35,materials:['fire.jet'],knobs:['size','spread'],until:until(7),
  draw:[[54,x=>{
    const {h}=rocketClock(x.t),{b,t,P,F:OY,k:{size,spread}}=x,TX=x.X,SKIN=TX-20,BY=OY-42;if(!(h>=0&&h<7))return;
    // through the target and out of its back; and back along the way it came
    const k=[.62,1.06,1.16,1.12,1,.84,.66][h],off=[0,0,.12,.34,.55,.72,.86][h];
    for(const p of P.cone)b.lick(TX+8,BY,p.a,146*p.l*k*spread,27*p.w*(1-.09*h)*size,{heat:1.08-(h<2?.04:.125)*h,bend:p.a*.4-.06*h,key:p.key,flow:t*1.7,root:off,rags:smooth(1,6,h)*.85,low:OY+3});
    for(const p of P.recoil)b.lick(SKIN+4,BY,p.a,118*p.l*k*spread,15*p.w*(1-.1*h)*size,{heat:1.02-(h<2?.05:.13)*h,bend:(p.a-PI)*.5,key:p.key,flow:t*1.7,root:off,rags:smooth(1,5,h)*.9,low:OY+3});
    b.pour(x.front,{cap:[8,8,6,5,4,4,3][h]});
    if(h<4){const w=[13,13,8,5][h]*size,l=[30,31,24,17][h]*size;for(let j=ceil(-l);j<=l;j++)for(let i=ceil(-w);i<=w*1.7;i++){const e=hypot(i<0?i/w:i/(w*1.7),j/l)+.14*soft(j/4+P.own,i/5+h);if(e<.86&&BY+j<OY)b.put(x.front,SKIN+2+i+h*3,BY+j,hot((e<[.62,.5,.3,.3][h]?[8,8,6,5][h]:e<.7?[7,7,5,4][h]:[6,6,4,3][h])));}}
    // the floor is swept: two low sheets of pressed air, longer ahead
    for(const [s,l,w] of [[0,1,1],[PI,.56,.8]])b.spike(x.front,TX,OY-1,s,[12,32,62,92,116,132,142][h]*spread,l*[70,98,108,96,76,56,36][h]*spread,w*[7,7.4,5.8,4.2,3,2,1.2][h]*size,{cool:[0,.6,1.4,2.2,3,3.6,4.2][h],heart:6,low:OY+5});
  }]]});
add({id:'strike.ground',name:'옆으로 눕는 착지 충격',note:'발이 닿은 자리에서 빛이 양옆으로 눕고 짧은 갈래 둘이 위로 섭니다.',role:'strike',from:'ground',on:'hit',home:19,materials:['light.gash'],knobs:['size','spread'],until:until(30),
  draw:[[54,x=>{
    const {h}=groundClock(x.t),{b,F:OY,k:{size,spread}}=x,OX=x.X,own=x.seed%97*.37;if(!(h>0))return;
    // it goes flat, both ways along the floor, and stands for two frames while the floor is pressed down
    if(h<6){
      const k=floor(h),go=max(0,h-1.8);
      b.gash(x.front,OX,OY+1,0,{long:[84,112,104,92,76,56][k]*spread,back:[84,112,104,92,76,56][k]*spread,wide:[12,15,9,5.6,3.6,2.4][k]*size,key:own+3,flow:h*2,torn:clamp(go*.15),cool:max(0,h-1)*.7,tones:FIRE,low:OY+9});
      if(k<5)for(const [a,l,w] of [[-1.34,1,1],[-1.86,.72,.8]])b.gash(x.front,OX+cos(a)*8,OY-1,a,{long:[30,62,66,60,46][k]*l*spread,back:4,wide:[10,13,8,5,3.2][k]*w*size,key:own+7+a,flow:h*3,torn:.1+clamp(go*.2),cool:max(0,h-1)*.8,tones:FIRE,low:OY+3});
    }
    x.shine('rings',LAMP.ground,OX,OY-20,120,h<2?.54:.5*exp(-(h-2)/5));
  }]]});
add({id:'contact.ground',name:'표적 밑동의 타격',note:'밀려온 힘이 표적에서 부서지며 빛이 눕고 돌이 튑니다.',role:'contact',from:'ground',on:'contact',home:23,materials:['light.gash'],knobs:['size','spread','amount','life'],until:until(35,34),
  draw:[[58,x=>{
    const {h}=groundClock(x.t),{b,F:OY,k:{size,spread,life}}=x,px=x.X-8,own=x.seed%97*.37,e=h-4.2,fade=1-smooth(84,95,h/life);if(!(e>0))return;
    const k=floor(e);
    if(k<6)b.gash(x.front,px-6,OY-4,-.2,{long:[46,60,58,48,36,22][k]*spread,back:[20,22,18,12,8,4][k]*spread,wide:[10,13,9,5.6,3.6,2.4][k]*size,key:own+21,flow:e*3,torn:.36+clamp((e-1)*.15),cool:.4+max(0,e-1)*.75,tones:FIRE,low:OY+4});
    for(const [i,p] of x.P.dash.entries()){if(!x.keep(i))continue;const s=e-p.at,l=p.life*life;if(s<=0||s>=l)continue;const [X,Y,c]=toss(p.vx*spread,p.vy*spread,0,.8,.28,s),r=p.r*size;b.chunk(x.front,p,px+X,OY-Y-r*.5,r*min(1,(l-s)/6),p.turn*(c>1?12:min(s,12)),s<3?[FIRE[1],FIRE[2],FIRE[4],FIRE[6]]:STONE,{land:OY+1,k:fade});}
    x.shine('rings',LAMP.ground,px+6,OY-14,46,.46*exp(-e/3.4));
  }]]});
add({id:'cling.fireball',name:'표적에 옮겨붙은 불',note:'표적의 몸을 타고 오르다 하나씩 꺼지는 불혀입니다.',role:'cling',from:'fireball',on:'hit',home:43,materials:['flame.grain','flame.clean'],knobs:['size','amount','life'],until:until(65,60),
  draw:[[60,x=>{
    const h=impactLight(x),{t,F:OY,k:{size,life}}=x,TX=x.X;if(!(h>0))return;
    for(const [i,p] of x.P.cling.entries()){if(!x.keep(i))continue;const s=h-p.at,u=s/(p.life*life);if(s<=0||u>=1)continue;const k=min(1,s/4)*(1-u)**.7;smallFire(x,'flame.grain',TX+p.x+(h<14?3*sin(h*.9)*exp(-h/7)*p.y/60:0),OY-p.y-1,p.h*k*(.7+.6*grain(t*25+p.ph*40,5))*size,p.w*(.4+.6*k)*size,p.ph+t*.66,{front:p.x*7%2>0});}
  }]]});

// ==== what flies off ==========================================================================================================
const flies={role:'sparks',materials:['spark.streak'],knobs:['size','spread','amount','life']};
const flash=sparks('sparks',{age:(t,p)=>t+.1-42.3-p.at,from:x=>[x.X-8,x.F-46],fall:.42,drag:.085,back:1.3,wide:.35,ink:(u,v)=>8-u*4.8-v*2.6,thin:.7,fade:.6,follow:true});
add({id:'sparks.fireball',name:'둥글게 튀는 불티',note:'부딪힌 자리에서 사방으로 튀는 가는 불티 예순넷입니다.',from:'fireball',on:'hit',home:43,until:until(24,22),...flies,
  draw:[[70,x=>{impactLight(x);flash(x);}]]});
add({id:'sparks.rocket',name:'앞으로 뻗는 불티',note:'날아온 방향으로 더 많이 뻗는 굵은 불티 서른입니다.',from:'rocket',on:'hit',home:35,until:until(21,20),...flies,
  draw:[[70,sparks('sparks',{age:(t,p)=>t-35+.5-p.late,from:x=>[x.X+10,x.F-42],fall:.42,drag:.075,back:1.5,wide:.4,ink:(u,v)=>7-u*4.6-v*2.4})]]});
add({id:'sparks.ground',name:'바닥을 스치는 불티',note:'셋 가운데 하나는 바닥에 낮게 깔리고 나머지는 위로 튑니다.',from:'ground',on:'hit',home:19,until:until(22,19),...flies,
  draw:[[70,sparks('sparks',{age:(t,p)=>t+.2-18.6-p.at,from:x=>[x.X,x.F-3],fall:.44,drag:.06,back:1.5,wide:.4,ink:(u,v)=>7-u*4-v*2,top:7})]]});
const thrown={role:'stones',knobs:['size','spread','amount','life']};
add({id:'stones.fireball',name:'그을린 돌 부스러기',note:'불에 달궈졌다가 검게 식어 구르는 작은 돌 스물둘입니다.',from:'fireball',on:'hit',home:43,materials:['stone.chip','stone.facet'],until:until(105,104),...thrown,
  draw:[[72,x=>{
    const {h}=fireClock(x.t),{F:OY,k}=x;if(!(h>4))return;
    for(const [i,p] of x.P.chips.entries()){const life=p.life*k.life;if(!x.keep(i)||h>=life)continue;const [px,y,m]=tossFar(p.vx*k.spread,p.vy*k.spread,30,.86,.28,h),r=p.r*k.size;stone(x,'stone.chip',null,p.s,x.X+p.x+px,OY-y-r*.6,r,p.ph+p.turn*(m>2?22:h),h<5?FIRE.slice(1):CHAR,{k:min(1,(life-h)/9),land:OY+1});}
  }]]});
add({id:'stones.rocket',name:'날리는 흙과 각진 돌',note:'흙 알갱이 쉰넷과 각진 돌 열여섯이 앞쪽으로 더 멀리 납니다.',from:'rocket',on:'hit',home:35,materials:['stone.facet','stone.chip'],until:until(120,118),...thrown,
  draw:[[72,x=>{dirt(x);
    const {h}=rocketClock(x.t),{F:OY,k}=x;
    for(const [i,p] of x.P.stones.entries()){if(!x.keep(i))continue;const s=h-p.late,life=p.life*k.life;if(s<=0||s>=life)continue;const [,y,m]=toss(p.vx,p.vy*k.spread,3,.92,.28,s),px=p.vx*slow(s,.078)*k.spread,r=p.s*k.size;stone(x,'stone.facet',p.P,i*7,x.X+p.x+px,OY-y-r*.55,r*min(1,(life-s)/9),p.turn*(m>1?22:min(s,24)),s<3?[FIRE[4],FIRE[2],SLATE[1],SLATE[3],SLATE[4]]:SLATE,{land:OY+3});}
  }]]});
const dirt=x=>dirtOf({...x,h1:rocketClock(x.t).h}),dirtOf=crumbs('dirt',{high:2,G:.88,bounce:.3,tones:SLATE,drift:(p,s,tx,w)=>p.vx*slow(s,.09)*w,wide:p=>p.wide,gone:()=>1});
add({id:'stones.ground',name:'곧게 솟는 돌과 모래',note:'큰 돌 다섯과 잔돌 열넷, 모래 예순넷이 위로 곧게 솟았다 제자리에 떨어집니다.',from:'ground',on:'hit',home:19,materials:['stone.facet','stone.chip'],until:until(91,88),...thrown,
  draw:[[47,x=>{grit(x);
    const {h}=groundClock(x.t),{F:OY,k}=x,fade=1-smooth(84,95,h/k.life);
    for(const [i,p] of x.P.rocks.entries()){if(!x.keep(i))continue;const s=h-p.at,life=p.life*k.life;if(s<=0||s>=life)continue;const [px,y,m]=toss(p.vx*k.spread,p.vy*k.spread,2,.95,.28,s),q=min(1,(life-s)/9)*fade,T=s<2.6?[FIRE[1],FIRE[2],FIRE[4],FIRE[6]]:s<3.6?[FIRE[1],FIRE[2],STONE[2],STONE[4]]:s<5.5?[FIRE[1],STONE[1],STONE[2],STONE[4]]:STONE,r=p.r*k.size;stone(x,'stone.facet',p,i*7,x.X+p.x+px,OY-y-r*.6,r,p.turn*(m>2?26:min(s,26)),T,{k:q,land:OY+(p.r>6?3:1)});}
  }]]});
const grit=x=>gritOf({...x,h1:groundClock(x.t).h}),gritOf=crumbs('grit',{high:0,G:.9,bounce:.32,tones:STONE,drift:(p,s,tx)=>tx,wide:p=>p.c>2,gone:(h,life)=>1-smooth(84,95,h/life)});
add({id:'hull.rocket',name:'찢긴 동체와 무거운 조각',note:'얇은 동체 판은 펄럭이고 무거운 조각은 늦게 떠서 돌며 떨어집니다. 달궈졌다가 불이 꺼진 뒤 쇠 색으로 돌아옵니다.',role:'hull',from:'rocket',on:'hit',home:35,materials:['stone.facet'],knobs:['size','spread','amount','life'],until:until(141,136),
  gather:x=>{
    // where a heavy one lands, dust is pushed aside; it joins the bank that lies there
    const {h}=rocketClock(x.t),{F:OY,k}=x,L=[];
    for(const [i,p] of x.P.heavy.entries()){if(!x.keep(i))continue;const T=(p.vy*k.spread+sqrt(p.vy*k.spread*p.vy*k.spread+12*.95))/.95+p.late,s=h-T,z=p.s*k.size;for(const w of [-1,1])swept(L,x,x.X+p.x+p.vx*k.spread*(T-p.late)+w*(4+9*slow(s,.16)),OY+3-z*.6,z*(.55+.75*sqrt(clamp(s/20))),s,20,{turn:p.roll,key:p.key+w},w);}
    x.smoke(LOOK.swept,L);
  },
  draw:[[74,x=>{
    const {h}=rocketClock(x.t),{b,F:OY,k}=x,TX=x.X;
    // plates of the hull: thin and bright, they flutter and lie flat
    for(const [i,p] of x.P.plates.entries()){if(!x.keep(i))continue;const s=h-p.late,life=p.life*k.life;if(s<=0||s>=life)continue;const [,y,m]=toss(p.vx,p.vy*k.spread,38,.72,.18,s),px=p.vx*slow(s,.078)*k.spread,cold=smooth(7,17,s),A=blend(dull(floor(3*smooth(4,14,s))),p.red?PAINT:HULL,cold);b.chunk(x.front,p.P,TX+4+px,OY-y-3,p.s*min(1,(life-s)/9)*k.size,p.turn*(m>0?34:min(s,34)),s<3?[FIRE[3],FIRE[4],FIRE[5],FIRE[5]]:A,{rim:s<3?FIRE[6]:A[4],land:OY+3});}
    // the heavy ones leave late, hardly turn and stay where they fall
    for(const [n,p] of x.P.heavy.entries()){if(!x.keep(n))continue;const s=h-p.late,life=p.life*k.life,vx=p.vx*k.spread,vy=p.vy*k.spread,z=p.s*k.size;if(s<=0||s>=life)continue;const T=(vy+sqrt(vy*vy+12*.95))/.95,[px,y]=toss(vx,vy,6,.95,.16,s);
      if(s<T)for(let i=1;i<6;i++){const [X,Y]=toss(vx,vy,6,.95,.16,max(0,s-i*1.1));if(s>i*1.1&&s<16)for(let d=0;d<3-(i>>1);d++)b.put(x.back,TX+p.x+X,OY-Y-z*.5+d,s<7?hot(4.4-i*.7):SMOKE[4-(i>>1)],1-i/7);}
      b.chunk(x.front,p.P,TX+p.x+px,OY-y-z*.55,z*min(1,(life-s)/12),p.turn*min(s,T+3),s<3.4?[FIRE[4],FIRE[2],GLOW[1],GLOW[2],GLOW[3]]:blend(dull(1+floor(2.4*smooth(3,10,s))),SLATE,smooth(5,14,s)),{rim:blend([GLOW[s<7?3:2]],[SLATE[4]],smooth(6,14,s))[0],land:OY+4});}
  }]]});

// ---- the dent: hot in its middle; when it is cold its far rim takes the light
const dent=(x,heat,fade,own)=>hollow(x,[-39,39,-9,11],(i,j)=>{const d=(i/36)**2+(j/8.8)**2,w=.22*soft(i/6+own,j/3);return [d,w,d+w>1.1];},(d,w,j)=>{const e=heat*(1.3-d)-.1*w;return [1,e>.14?FIRE[clamp(round(e*7.2-(d>.7?1:0)),0,7)]:STONE[d<.55?0:d<.86?1:j<0?2:4],fade];});

// ==== the floor ===============================================================================================================
const floorKnobs={role:'scorch',materials:['floor.scorch'],knobs:['size','life']};
add({id:'scorch.fireball',name:'그을린 자국',note:'달아올랐다가 검게 식는 납작한 자국입니다.',from:'fireball',on:'hit',home:43,until:until(146,146),...floorKnobs,
  draw:[[40,x=>{
    const {h}=fireClock(x.t),{k:{life},F:OY}=x;if(!(h>0))return;const heat=clamp(1-h/74/life),fade=1-smooth(112,146,h/life);
    hollow(x,[-46,64,-7,8],(i,j)=>{const d=((i-8)/54)**2+(j/7.6)**2,w=grain(i*2.4+60,j*6+9);return [d,w,d+w*.5>1.1];},(d,w)=>{const e=heat**1.4*(1.05-d)-w*.5;return [1,e>.08?FIRE[clamp(round(e*7),1,6)]:CHAR[d<.5?0:1],smooth(0,5,h)*fade*(d>.7?.6:.88)];});
    if(heat>0)x.shine('soft',LAMP.fireball,x.X,OY-30,86,.32*heat*(.9+.1*sin(x.t*2.1)),1.2);
  }]]});
add({id:'scorch.rocket',name:'넓게 파인 그을음',note:'가운데부터 달아오르는 넓은 자국입니다. 가장 늦게 사라집니다.',from:'rocket',on:'hit',home:35,until:until(151,151),...floorKnobs,
  draw:[[10,x=>{
    const {h}=rocketClock(x.t),{k:{life},F:OY,P}=x;if(!(h>=0))return;const last=1-smooth(152,186,h/life+35),heat=clamp(1-h/64/life)*(h<4?1:mix(1,.86,smooth(4,12,h))),open=min(1,(h+.7)/2.4);
    hollow(x,[-66,78,-10,12],(i,j)=>{const d=((i-6)/(66*open))**2+(j/(10.4*sqrt(open)))**2,w=soft(i/13+P.own,j/4)*.5+.5;return [d,w,d+w*.34>1.08];},(d,w,j)=>{const e=heat**1.4*(1.15-d)-w*.36;return [2,e>.05?FIRE[clamp(floor(e*6.6),0,5)]:d>.74?SLATE[j<0?1:3]:SLATE[w>.62?1:0],last*(d>.86?.75:.95)];});
    x.shine('rings',LAMP.rocket,x.X+4,OY,78,.26*heat,1.5);
  }]]});
add({id:'scorch.ground',name:'눌린 바닥',note:'착지한 자리가 눌려 패이고 먼 쪽 턱이 빛을 받습니다.',from:'ground',on:'hit',home:19,until:until(95,95),...floorKnobs,
  draw:[[10,x=>{
    const {h}=groundClock(x.t),{k:{life},F:OY}=x,own=x.seed%97*.37;if(!(h>0))return;const heat=clamp(1-h/22/life)**1.4,fade=1-smooth(84,95,h/life);
    dent(x,heat,fade,own);
    x.shine('rings',LAMP.ground,x.X,OY,66,.42*clamp(1-h/22/life)**1.4,1.7);
  }]]});
const open={role:'cracks',materials:['floor.crack'],knobs:['size','amount','life']};
add({id:'cracks.rocket',name:'오래 식는 균열',note:'여덟 갈래로 벌어져 오래 달아 있다가 끝에서 가운데로 식습니다.',from:'rocket',on:'hit',home:35,until:until(151,151),...open,
  draw:[[12,x=>{const {h}=rocketClock(x.t),{b,k}=x;if(!(h>=0))return;const last=1-smooth(152,186,h/k.life+35);for(const [i,c] of x.P.cracks.entries())if(x.keep(i))b.seam(x.back,wider(c,k.size),x.X+4,x.F+2,.22,28,h+.4,52*k.life,FIRE.slice(0,7),SLATE[0],SLATE[3],last);}]]});
add({id:'cracks.ground',name:'빠르게 식는 균열과 불씨',note:'열 갈래로 벌어져 빠르게 식고 바닥에 불씨가 깜박입니다.',from:'ground',on:'hit',home:19,until:until(95,95),...open,
  draw:[[12,x=>{
    const {h}=groundClock(x.t),{b,k,F:OY}=x,OX=x.X,shine=(px,py,r,e)=>x.shine('rings',LAMP.ground,px,py,r,e);if(!(h>0))return;const fade=1-smooth(84,95,h/k.life);
    for(const [i,c] of x.P.cracks.entries())if(x.keep(i))b.seam(x.back,wider(c,k.size),OX,OY+1,.2,26,h,24*k.life,FIRE.slice(0,8),STONE[0],STONE[3],fade,(px,py,e)=>shine(px,py,14,.26*e));
    for(const [i,p] of x.P.glows.entries()){if(!x.keep(i))continue;const u=(h-3)/(p.life*k.life);if(u<0||u>=1)continue;const f=(1-u)*(.6+.4*sin(h*.77+p.ph)),px=OX+cos(p.a)*p.d*k.size,py=OY+2+sin(p.a)*p.d*k.size*.2;if(f>.12){b.put(x.back,px,py,FIRE[f>.55?6:f>.3?4:2]);if(f>.4){b.put(x.back,px+1,py,FIRE[3]);shine(px,py,8,.24*f);}}}
  }]]});
// ---- a plate that stands on edge, hot from below; its broken edge on top takes the light. And a slab that tips up out of the floor
const standing=(b,f,Q,{base,up,h,heat,late,lit,own})=>{
  b.poly(f,Q,(px,py)=>{const z=(base-py)/up,e=heat*1.2-z*(.86+.9*clamp(h/4))-.05*late+.2*soft(px/5,py/4+h);if(e>.12)return FIRE[clamp(floor(e*7.6),1,7)];return STONE[clamp((z>.74?3:z>.4?2:1)+lit+(soft(px/4+own,py/6)>.45?-1:0),0,4)];});
  for(let i=1;i<Q.length-2;i++){const [px,py]=Q[i],[X,Y]=Q[i+1],m=ceil(max(abs(X-px),abs(Y-py),1));for(let j=0;j<=m;j++)if(X-px>-.5&&(py>=Y||j%5))b.put(f,mix(px,X,j/m),mix(py,Y,j/m),heat>.85?FIRE[4]:heat>.62?FIRE[2]:STONE[4]);}
};
const lying=(b,f,px,py,X,Y,l,h)=>b.poly(f,[[px-X,py-Y],[px+X,py+Y],[px+X*.8,py+Y+6+4*l],[px-X*.7,py-Y+5+4*l]],(i,j)=>{const v=j-py-(i-px)*Y/X;return v<2?(h<5?FIRE[5]:STONE[4]):v<4?STONE[2]:h<8?FIRE[1]:STONE[1];});
// The floor is pressed down for a moment before it goes: the ring hardly moves in the first frame and then runs.
const ring=(h,z)=>{const e=max(0,h-.5);return (18+(160*z-18)*(1-exp(-e/2.4))/(1-exp(-(4.2-.5)/2.4))*(h>4.2?1+.16*(1-exp(-(h-4.2)/7)):1));};
add({id:'plates.ground',name:'들려 번지는 돌판',note:'둥글게 놓인 돌판이 바깥으로 기울며 차례로 들리고, 가운데 판은 섰다가 되돌아 눕습니다. 앞에는 잔돌이 구릅니다.',role:'plates',from:'ground',on:'hit',home:19,materials:['stone.slab'],knobs:['size','spread','amount'],until:until(35),
  draw:[[14,x=>{
    const {h}=groundClock(x.t),{b,P,F:OY,k:{size,spread}}=x,OX=x.X,fr=ring(h,spread),fade=1-smooth(84,95,h),u=clamp((h-.3)/17);if(!(h>0&&u<1&&h>.3))return;
    const tall=h<1.4?16+26*(h-.3):82*(1-u)**1.5+2,heat=clamp(1.14-h/8.4);
    const draw=(p,f)=>{
      const c=cos(p.a),s=sin(p.a),v=clamp((h-p.late*.6)/(15*p.fall)),r=fr*(1+p.out)-4*max(0,p.late),up=tall*p.tall*(s>0?.72:.66+.34*abs(c))*smooth(-.2,1.5,h-.5-p.late*.5)*(1-smooth(.62,1,v))*size;if(up<2)return;
      const at=(a,o,z)=>[OX+cos(a)*(r+o),OY+1+sin(a)*(r+o)*.17-z],Q=[at(p.a-p.half,0,-p.foot)],n=p.top.length;
      for(let i=0;i<n;i++){const [px,py]=at(p.a-p.half+2*p.half*i/(n-1),up*p.lean*.55,up*p.top[i]);Q.push([px+p.skew*up/40,py]);}Q.push(at(p.a+p.half,0,p.foot));
      const lit=c<-.25?1:c>.5?-1:0,base=OY+1+s*r*.17;
      standing(b,f,Q,{base,up,h,heat,late:p.late,lit,own:p.a*9});
    };
    for(const [,p] of [...P.plates.entries()].filter(([i])=>x.keep(i)).sort(([,a],[,b])=>sin(a.a)-sin(b.a)))draw(p,sin(p.a)<0?x.back:x.front);
    for(const [i,p] of P.spill.entries()){if(!x.keep(i))continue;const a=h-.8;if(a<=0||a>=p.life)continue;const s=sin(p.a),w=min(a,15),y=abs(p.hop*sin(PI*min(1,w/5)))*(1-w/22);b.chunk(s<0?x.back:x.front,p,OX+cos(p.a)*ring(h,spread)*p.k,OY+2+s*ring(h,spread)*p.k*.17-y,p.r*min(1,(p.life-a)/7)*size,p.turn*w,a<2.6?[FIRE[1],FIRE[2],FIRE[4],FIRE[5]]:STONE,{k:fade});}
    for(const s of [-1,1])x.shine('rings',LAMP.ground,OX+s*fr,OY-8,40,.5*(1-u)**2.4);
    x.shine('rings',LAMP.ground,OX,OY+fr*.17,30,.3*(1-u)**2,2.4);
  }],[46,x=>{
    // slabs of the floor tip up round the dent and fall back into it
    const {h}=groundClock(x.t),{b,F:OY,k:{size}}=x;if(!(h>0))return;
    for(const [n,p] of x.P.slabs.entries()){if(!x.keep(n))continue;const w=(h-p.at)/p.life;if(w<=0||w>=1)continue;const l=sin(PI*w**.6),px=x.X+cos(p.a)*p.d*(1+.3*w)*size,py=OY+2+sin(p.a)*p.d*.3*size-p.lift*l*size,q=p.tip*l*(cos(p.a)<0?-1:1),X=cos(q)*p.w*size,Y=sin(q)*p.w*size;lying(b,sin(p.a)<0?x.back:x.front,px,py,X,Y,l,h);}
  }]]});
add({id:'fall.ground',name:'도약과 낙하의 예고',note:'뛰어오를 때 딸려 오르는 바람, 내려올 때의 궤적과 발밑에 눌린 공기입니다.',role:'fall',from:'ground',on:'hit',home:19,needs:'jump',materials:['spark.streak'],knobs:['amount'],since:-17,until:until(3),
  draw:[[8,x=>{
    const {g,h}=groundClock(x.t),{b,F:OY,P}=x,OX=x.X;
    for(const [n,p] of P.pull.entries()){if(!x.keep(n))continue;const a=g-p.at;if(a<=0||a>=p.life)continue;const u=a/p.life,y=OY-high(g)*p.k*(1-.12*u),px=OX+p.x*(1-.35*u);for(let i=0;i<p.long*(1-u*.5);i++)b.put(x.back,px+sin((i+a*3)*.12+p.x)*1.6,min(OY-1,y+i),SMOKE[i<4?6:i<p.long*.4?4:3],(1-u)*(1-i/p.long));}
    // lines hang above him, a bow of pressed air runs before his feet, and the floor feels it before he is there
    if(h<2.4)for(const [n,p] of P.dive.entries()){if(!x.keep(n))continue;const a=g-p.at;if(a<=0)continue;const y=OY-high(min(g,18.6))-p.lag,l=p.long*min(1,a/3),k=h>0?1-h/2.4:1;for(let i=0;i<l;i++)for(let d=0;d<p.fat;d++)b.put(x.back,OX+p.x*(1-.2*i/l)+d,y-i,a>2.4?FIRE[i<l*.22?6:i<l*.45?5:i<l*.7?3:2]:SMOKE[4],k*(1-i/l));}
    if(g>14.5&&h<0){const k=smooth(14.5,18,g),y=OY-high(g)+9;for(let i=-30;i<=30;i+=.6){const e=1-(i/30)**2,c=y-(i*i)/30*(.9+.5*k);for(let d=0;d<3.6*e*k;d++)b.put(x.front,OX+i,c-d,FIRE[d<1?7:d<2?5:3],k*(.3+e));}x.shine('rings',LAMP.ground,OX,y-8,36,.42*k);}
  }]]});
// how high his feet are
const high=g=>g<.9?0:g<7.8?20+100*(1-(1-(g-.9)/6.9)**2):g<12.6?mix(120,124,smooth(7.8,12.6,g)):g<18.6?124-116*((g-12.6)/5.85)**2:0;
add({id:'wind.ground',name:'되돌아오는 바람',note:'밀려났던 공기가 낮은 줄기로 되돌아와 가운데로 모입니다.',role:'wind',from:'ground',on:'hit',home:19,materials:['spark.streak'],knobs:['spread','amount'],until:until(30),
  draw:[[18,x=>{
    const {h}=groundClock(x.t),{b,F:OY,k:{spread}}=x;if(!(h>0))return;
    for(const [n,p] of x.P.suck.entries()){if(!x.keep(n))continue;const a=h-p.at;if(a<=0||a>=p.life)continue;const w=a/p.life,px=p.x*spread-p.v*(a*a/(a+3)),l=p.long*sin(PI*w);if(px<24)continue;for(let i=0;i<l;i++)b.put(p.y<9?x.front:x.back,x.X+p.s*(px+i),OY-2-p.y*(1+.4*w)-(i/12)**2*.6,SMOKE[i<l*.25?7:i<l*.5?5:4],min(1,(1-w)*1.8*(1-i/l)));}
  }]]});

// ==== smoke ===================================================================================================================
const low=(L,x,px,py,r,p,a,thin=1.12)=>{const u=a/(p.life*x.k.life);if(a>=0&&u<1)L.push([px,py,r*(.58+.8*sqrt(u))*x.k.size,max(0,u*thin-.1),p.u+a*.35,p.v2,0]);};
const swept=(L,x,px,py,r,s,life,p,w)=>{const u=s/life;if(s>0&&u<1)L.push({x:px,y:py,r,flat:.74,spin:w,turn:p.turn+w*s*.06,key:p.key,gone:smooth(.3,1,u),a:.94,shade:-.02});};
add({id:'leap.ground',name:'도약과 착지 직전의 먼지',note:'뛰어오른 자리에서 갈라지고, 내려오기 직전 발밑에서 밀려나는 먼지입니다.',role:'kick',from:'ground',on:'hit',home:19,needs:'jump',materials:SMOKES,knobs:['size','spread','amount','life'],since:-18,until:until(14,20),
  gather:x=>{
    const {g}=groundClock(x.t),{P,F:OY,k}=x,OX=x.X,L=[];
    for(const [i,p] of P.leap.entries()){if(!x.keep(i))continue;const a=g-p.at;low(L,x,OX+p.s*(p.x+p.v*slow(a,.16)*k.spread),OY-4-p.up*slow(a,.1),p.r,p,a);}
    for(const [i,p] of P.flee.entries()){if(!x.keep(i))continue;const a=g-p.at;low(L,x,OX+p.s*(p.x+p.v*slow(a,.12)*k.spread),OY-3-p.up*a,p.r,p,a);}
    x.smoke(LOOK.bank,L);
  }});
add({id:'dust.ground',name:'낮게 깔리는 보랏빛 연기',note:'번지는 힘이 지나간 자리에 부드럽게 깔렸다가 가운데로 끌려옵니다.',role:'dust',from:'ground',on:'hit',home:19,materials:SMOKES,knobs:['size','spread','amount','life','warm'],until:until(73,70),
  gather:x=>{
    const {h}=groundClock(x.t),{F:OY,k}=x,rear=[],near=[];if(!(h>0))return;
    for(const [i,p] of x.P.bank.entries()){if(!x.keep(i))continue;const a=h-p.at;if(a<=0)continue;const r=ring(h-.6,k.spread)*p.k*(1-.3*smooth(8,22,a)),s=sin(p.a);low(s<.25?rear:near,x,x.X+cos(p.a)*r,OY+s*r*.17-p.r*.55-p.up*a,p.r*(s<.25?1:.72),p,a);}
    x.smoke(LOOK.bank,rear);x.smoke(LOOK.bank,near,'front',.8);
  }});
add({id:'dust.rocket',name:'폭압에 밀리는 바닥 먼지',note:'폭발한 순간 낮게 밀려나고 날아온 방향으로 더 멀리 갑니다.',role:'dust',from:'rocket',on:'hit',home:35,materials:CURLS,knobs:['size','spread','amount','life','warm'],until:until(66,62),
  gather:x=>{
    const {h}=rocketClock(x.t),{F:OY,k}=x,L=[];if(!(h>=0))return;
    for(const [i,p] of x.P.sheet.entries()){if(!x.keep(i))continue;const s=h-p.at,r=p.r*(.44+.62*(1-exp(-s/6)))*k.size;swept(L,x,x.X+p.s*(18+p.d*158*(1-exp(-s/7))*k.spread),OY+5-r*.6-p.up*s,r,s,p.life*k.life,p,p.s);}
    x.smoke(LOOK.swept,L);
  }});
add({id:'column.fireball',name:'피어오르는 잿빛 연기',note:'불길이 줄어드는 동안 아래가 달아오른 채 천천히 피어오릅니다. 알갱이 결이 보입니다.',role:'column',from:'fireball',on:'hit',home:43,materials:SMOKES,knobs:['size','spread','amount','life','warm'],until:until(151,66),
  gather:x=>{
    const {h}=fireClock(x.t),{F:OY,k}=x,TX=x.X,L=[];if(!(h>0))return;
    for(const [i,p] of x.P.smoke.entries()){if(!x.keep(i))continue;const s=h-p.at,u=s/(p.life*k.life);if(s<=0||u>=1)continue;puff(L,x,p,TX+p.x*k.spread+sin(s*.09+p.sway*4)*7*u+s*.42,OY-p.y*k.spread-p.up*slow(s,.012),p.r*(.45+.85*sqrt(u)),max(0,u*1.2-.2),s*.4);}
    x.smoke(LOOK.after,L);
  }});
add({id:'column.rocket',name:'기울며 솟는 검은 연기',note:'폭발보다 늦게 솟아 진행 방향으로 기웁니다. 표적 앞의 덩이가 먼저 열리고 끝에 가는 연기가 남습니다.',role:'column',from:'rocket',on:'hit',home:35,materials:CURLS,knobs:['size','spread','amount','life','warm'],until:until(146,122),
  gather:x=>{
    const {h}=rocketClock(x.t),{F:OY,k}=x,TX=x.X;if(!(h>5))return;
    const L=[],over=[],thin=[];
    for(const p of x.P.stem){if(!x.keep(p.i))continue;const s=h-p.at,end=(74+p.i*2.6)*k.life,u=s/(end-p.at);if(s<=0||u>=1)continue;const grow=1-exp(-s/9),veil=p.i%6===1||p.i===16;(veil?over:L).push({x:TX+8+p.x*(.7+.42*grow)*k.spread+p.lean*s,y:OY-p.y*(.5+.5*grow)*k.spread-p.up*s*.8,r:p.r*(.4+.72*grow)*k.size,spin:p.spin,turn:p.turn+p.spin*s*.04,key:p.key,gone:veil?smooth(17,40,h):smooth(.38,1,u),a:min(1,s/2.4)*mix(.96,.72,smooth(.35,.95,u)),shade:.01+.05*(p.i%3)});}
    for(const [i,p] of x.P.wisps.entries()){if(!x.keep(i))continue;const s=h-p.at,u=s/(p.life*k.life);if(s>0&&u<1)thin.push({x:TX+p.x+sin(s*.08+p.key)*6*u+s*.4,y:OY-p.y-p.up*s,r:p.r*(.5+.7*sqrt(u))*k.size,flat:1.2,spin:p.spin,turn:p.turn+p.spin*s*.06,key:p.key,gone:smooth(.15,1,u),a:.5});}
    x.smoke(LOOK.wisp,thin);x.smoke(LOOK.soot,L);x.smoke(LOOK.soot,over,'front');
  }});
add({id:'column.ground',name:'가운데로 솟는 보랏빛 연기',note:'되돌아온 공기가 모이는 자리에서 부드러운 기둥으로 오릅니다.',role:'column',from:'ground',on:'hit',home:19,materials:SMOKES,knobs:['size','spread','amount','life','warm'],until:until(86,74),
  gather:x=>{
    const {h}=groundClock(x.t),{F:OY,k}=x,L=[];if(!(h>0))return;
    for(const [i,p] of x.P.stem.entries()){if(!x.keep(i))continue;const a=h-p.at;if(a<=0)continue;const e=slow(a,.062);low(L,x,x.X+p.x*(1+a*.012)*k.spread+p.v*e*(.4+a*.012),OY-14-p.up*e*k.spread,p.r*(1+a*.006),p,a,1.2);}
    x.smoke(LOOK.bank,L);
  }});

// ==== what is left ============================================================================================================
const burning={role:'fires',knobs:['size','spread','amount','life']};
add({id:'fires.fireball',name:'튀어 떨어진 불방울',note:'불방울 스물넷이 튀어 떨어진 자리마다 작은 불이 탑니다.',from:'fireball',on:'hit',home:43,materials:['flame.grain','flame.clean'],until:until(110,108),...burning,
  draw:[[68,x=>{
    const h=impactLight(x),{b,t,F:OY,k:{size,spread,life}}=x,BX=x.X-8,BY=OY-46,W=b.W;if(!(h>0))return;
    // stretched along their flight, and a small fire where each one lands
    for(const [n,p] of x.P.drops.entries()){if(!x.keep(n))continue;const s=h-p.at,l=p.life*life;if(s<=0||s>=l)continue;const hgt=OY-BY,[px,y,z]=tossFar(p.vx*spread,p.vy*spread,hgt,.8,0,s),u=s/l,X=BX+px,k=1-smooth(.66,1,u);if(X<16||X>W-16)continue;
      if(z<1&&y>1){const [x1,y1]=tossFar(p.vx*spread,p.vy*spread,hgt,.8,0,max(0,s-1.5)),R=p.r*size;b.streak(x.front,X,OY-y,BX+x1,OY-y1,v=>6.2-v*4.8,R*1.3+1,{thin:.7,fade:.6,follow:true});for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++)if(i*i+j*j<=R*R+.6)b.put(x.front,X+i,OY-y+j,b.chase(X+i,OY-y+j,8-hypot(i,j)/R*2.7-(i+j>R*.7?1.4:0)));}
      else{const w=p.w*(.4+.6*k)*size;for(let i=-w*1.5;i<=w*1.5;i++)b.put(x.front,X+i,OY-1,b.tone(X+i,OY-1,2.8+3*k-abs(i)/w*2.4,1),k*2);if(k>.05){smallFire(x,'flame.grain',X,OY-2,p.h*k*(.7+.6*grain(t*24+p.ph*30,9))*size,w,p.ph+t*.6,{k:min(1,k*2)});if(k>.25)x.shine('soft',LAMP.fireball,X,OY-6,26,.3*k);}}}
  }]]});
add({id:'fires.rocket',name:'멀리 날아가 타는 불',note:'불붙은 조각 일곱이 멀리 날아가 떨어진 자리에서 오래 탑니다.',from:'rocket',on:'hit',home:35,materials:['flame.clean','flame.grain'],until:until(170,118),...burning,
  draw:[[76,x=>{
    const {h}=rocketClock(x.t),{b,t,F:OY,k:{size,spread,life}}=x,TX=x.X;if(!(h>=0))return;
    for(const [n,p] of x.P.brands.entries()){if(!x.keep(n))continue;
      const T=(p.vy+sqrt(p.vy*p.vy+2*.72*34))/.72,s=h-T,far=p.far*spread,vx=far/T,l=p.life*life;
      if(s<0){if(h<1)continue;const at=v=>[TX+vx*v,OY-34-p.vy*v+.36*v*v],[px,py]=at(h),[X,Y]=at(max(0,h-2.4));b.streak(x.front,px,py,X,Y,v=>6.6-v*4,3*size);continue;}
      if(s>=l)continue;const u=s/l,k=(1-smooth(.62,1,u))*(s<3?.5+s/6:1),px=TX+far;for(let i=-4;i<=4;i++)b.put(x.front,px+i,OY-1+(abs(i)<3?1:0),SLATE[0],1-smooth(.9,1,u));
      if(k>.08){smallFire(x,'flame.clean',px,OY,p.h*k*size,p.w*(.5+.5*k)*size,p.ph+t*.42,{heat:.9});x.shine('rings',LAMP.rocket,px,OY-5,21,.24*k);}
    }
  }]]});
const coals={role:'embers',materials:['spark.ember'],knobs:['size','spread','amount','life']};
const coal=(clock,o)=>{const draw=embers(o);return x=>draw({...x,h1:clock(x.t).h});};
add({id:'embers.fireball',name:'많이 피어오르는 불씨',note:'불씨 예순둘이 흔들리며 높이 오릅니다.',from:'fireball',on:'hit',home:43,until:until(120,62),...coals,
  draw:[[78,coal(fireClock,{drag:.016,sway:.16,dark:-.4,steps:[6,4,2],side:[.45,.25,4,3]})]]});
add({id:'embers.rocket',name:'드문드문 오르는 불씨',note:'불씨 열여섯이 차례로 하나씩 오릅니다.',from:'rocket',on:'hit',home:35,until:until(109,52),...coals,
  draw:[[78,coal(rocketClock,{drag:.018,sway:.17,dark:-.45,steps:[5,3,1],side:[.5,.3,3,1]})]]});

export const MODULES=new Map(once.map(m=>[m.id,Object.freeze(m)]));
// what the samples of the materials draw with
export {LOOK,LAMP,HAZE,CHAR,SLATE,STONE,hullOf,standing,lying,dent,stone,smallFire};
