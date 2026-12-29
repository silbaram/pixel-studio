// A draft in style A of moves/ice-lance-throw. The confirmed drawing is tools/remake-63/ice-lance-throw-refined.js and stays as it is.
// Kept from it: the hand, the way and the speed of the lance, the wound, the crystals that stand back out of it towards the thrower, the
// snowflakes, the blow on frame 35, the thaw on frame 83 and the free rows under the floor; a hundred and thirty-one frames, once.
// Brought to the pieces of the design system (ice.flight, ice.trail, ice.hit, ice.spikes, ice.block): a crystal has a shaded side, a
// broad blue face and a narrow pale ridge, and white only where a reflection runs along it; no face ever moves over the ice. Behind the
// lance lie long blue streaks and dark cold air. Before it breaks it turns white for two frames, then it comes apart into pieces
// that keep their thickness, turn, land on their lowest corner and only then grow small. Eight flakes go out one after another.
// The floor: nothing stands before the foot of the target, and the frost thins out towards the front, so that on a bright ground
// the foot and not the ice is the nearest thing. `halves` gives what lies behind the figures and what lies before them.
import {clamp,dice,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {ramp} from '../remake-2/quiet-ink.js';
import {ICE,easel,piece,slow,soft,toss,whole} from './style-a.js';

const W=620,H=272,LAST=131,OX=172,OY=268,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,atan2,PI}=Math,TAU=PI*2;
const CHILL=ramp('#131a3c #1a2850 #23396a #2f5288 #4372a6 #5f95c4 #86b6da #aed2ea');
const LAMP=[18,112,214];
// frames: the hand opens, the throw, the strike, the thaw; the hand, the tip as it leaves, the wound; the front row of the floor
const OPEN=1.8,THROW=24,HIT=34.2,THAW=82.5,HX=OX+30,HY=OY-46,V=26.67,SX=OX+68,LY=OY-48,TX=OX+340,WX=TX-26,WY=OY-50,LONG=80,LAND=OY-5;

const plan=keep(seed=>{
  const q=dice(seed,4129),roll=o=>({key:q()*90,spin:q()<.5?-1:1,turn:q()*TAU,...o});
  return {
    sliver:Array.from({length:18},(_,i)=>{const at=1+i/18*16.5;return {at,life:q.in(6,9),a:q.in(2.5,6.2),d:q.in(44,96),spin:q.in(-1,1),l:q.in(9,17),end:q.in(-1,1),key:q()*30};}),
    hoops:[[0,.94,0],[8,.36,.5],[14.5,.42,-.6]].map(([at,flat,tilt])=>({at,flat,tilt,k:q()*60})),
    sink:Array.from({length:7},(_,i)=>roll({at:5+i*2.7,x:q.in(-18,20),vx:q.in(-.5,.5),r:q.in(9,14),life:q.in(20,28)})),
    push:Array.from({length:5},()=>roll({vx:q.in(-3,8),r:q.in(8,12),life:q.in(16,26),at:q.in(0,1.4)})),
    // the wake: streaks in lanes of their own that fall behind and thin out, and lumps of cold that stay where the lance has been
    streaks:Array.from({length:9},(_,i)=>({y:(i-4)*2.7+q.in(-.7,.7),l:q.in(60,142)*(1-.09*abs(i-4)),w:q.in(1.6,4.6),back:q.in(0,16),key:q()*50})),
    wake:Array.from({length:13},(_,i)=>roll({b:.3+i*.8,y:q.in(-5,7),r:q.in(9,15),life:q.in(15,24),down:q.in(.1,.5)})),
    shed:Array.from({length:8},(_,i)=>({b:.6+i*1.2,vx:V*q.in(.16,.42),vy:q.in(-1.4,1.8),y:q.in(-6,6),s:q.in(2.4,4),P:piece(q,1.5,.7),turn:q.in(.16,.4)*(q()<.5?-1:1),life:q.in(20,34)})),
    // three long crystals, four of middle length and five short ones, none of them beside one of its own size
    bloom:Array.from({length:12},(_,i)=>{const a=PI+(i-5.5)/5.5*1.5+q.in(-.07,.07),big=[0,1,0,2,1,0,2,0,1,2,0,1][i];return {a,l:[22,36,53][big]*q.in(.9,1.14),w:[4.4,6,8][big]*q.in(.92,1.1),at:q.in(0,.7)+(2-big)*.55,x:q.in(-2,4),y:(i-5.5)*-1.1,big,key:q()*40};}),
    burst:Array.from({length:16},(_,i)=>{const a=i<11?PI+q.in(-1.25,1):q.in(-1,1.1),v=q.in(5,14)*(i<6?.8:1.1);return {vx:cos(a)*v,vy:-sin(a)*v+4.2,s:i<6?q.in(5,7.4):q.in(2.4,4),P:piece(q,q.in(1.1,1.7),q.in(.6,.9)),turn:q.in(.14,.42)*(q()<.5?-1:1),lane:floor(q()*4)*3,life:q.in(44,72)};}),
    dust:Array.from({length:18},()=>{const a=q()*TAU,v=q.in(8,24);return {vx:cos(a)*v-1,vy:-sin(a)*v+2,life:q.in(8,20)};}),
    cloud:Array.from({length:8},(_,i)=>{const a=i/8*TAU+q.in(-.3,.3),v=q.in(3,8);return roll({vx:cos(a)*v-2,vy:sin(a)*v*.7,r:q.in(12,19),life:q.in(20,34),at:q.in(0,1.2)});}),
    flakes:Array.from({length:8},(_,i)=>{const z=[2,0,1,0,2,1,0,2][i],r=(z===2?q.in(17,21):z===1?q.in(11,14):q.in(6,8.5)),a=-PI/2+(i-3.5)/3.5*1.42+q.in(-.1,.1),v=q.in(15,20)*(1.42-r/30);
      return {r,z,vx:cos(a)*v*(a>-PI/2?.82:1.15),vy:sin(a)*v-1.4,rot:q()*TAU,w0:(q()<.5?-1:1)*q.in(.25,.42),w1:(q()<.5?-1:1)*q.in(.01,.03),fall:q.in(.42,.95),sway:q.in(4,9),ph:q()*TAU,rate:q.in(.05,.08),lean:q.in(.3,.9),at:q.in(.4,3),life:[86,62,80,56,73,77,68,88][i],arms:[[q.in(.42,.52),q.in(.3,.42)],[q.in(.7,.8),q.in(.2,.28)]].slice(0,z?2:1),hub:q.in(.16,.26)};}),
    snow:Array.from({length:14},()=>{const a=q.in(-2.9,.1),v=q.in(4,15);return {vx:cos(a)*v,vy:sin(a)*v,fall:q.in(.35,.9),sway:q.in(2,8),ph:q()*TAU,rate:q.in(.06,.14),at:q.in(0,6),life:q.in(34,82)};}),
    // two rows on the floor, and a gap in both where the post stands
    base:Array.from({length:14},(_,i)=>{const s=i&1?1:-1,j=i>>1,d=j/6;return {x:s*(15+j*7.6+q.in(-1.6,1.6)),l:[31,17,25,13,19,10,8][j]*q.in(.88,1.14),a:-PI/2+s*(.12+d*.62)+q.in(-.08,.08),w:[6.6,4.4,5.6,3.8,4.6,3.2,2.8][j],at:1.6+j*1.5+q.in(0,1),lane:j%2?9:j%4?5:2,key:q()*40};}),
    plates:Array.from({length:9},(_,i)=>({x:[-20,14,-6,24,-26,8,20,-14,2][i]+q.in(-3,3),y:[98,104,82,70,60,52,38,28,20][i],s:q.in(3.6,6.4),P:piece(q,q.in(1,1.4),q.in(.5,.75)),turn:q.in(.08,.2)*(q()<.5?-1:1),vx:q.in(-1.8,1.8),vy:q.in(-.4,1.2),at:i*.55,lane:floor(q()*4)*3,life:q.in(24,38)})),
    bits:Array.from({length:12*3},(_,i)=>({s:q.in(.75,1.1),P:piece(q,q.in(1,1.5),q.in(.6,.9)),vx:q.in(-1.8,1.4),vy:q.in(.4,3),turn:q.in(.08,.24)*(q()<.5?-1:1),lane:floor(q()*4)*3,life:q.in(30,44)})),
    crumbs:Array.from({length:10},()=>({x:q.in(-34,34),y:q.in(20,108),at:q.in(6,42),life:q.in(16,28),s:q.in(.5,1.3)})),
    ground:q()*90,
  };
});

export function halves(n,seed=1){
  const t=floor(n),{back,front,put:lay,halo,develop,trail,curls,crystal,chunk,glint:star}=easel(W,H);
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),g=t+.1,c0=g-OPEN,a=g-THROW,h=g-HIT,m=g-THAW,end=1-smooth(116,128,g);
  const put=(f,x,y,c,k)=>{if(y<=LAND+2)lay(f,x,y,c,k);},shine=(x,y,r,p,wide=1)=>halo(LAMP,x,y,r,p,wide),glint=(f,x,y,l)=>star(f,x,y,l,ICE[7],ICE[5]);
  const FACE=[ICE[1],ICE[2],ICE[3],ICE[4],ICE[5]];

  // the lance: a long six-sided bar. Its faces are cut once and for all; `gleam` is where a reflection stands on it, 0 at its root
  const lance=(x,y,r,from,to,grow,gleam=-1,flash=0)=>{
    const c=cos(r),s=sin(r);
    for(let j=-60;j<=60;j++)for(let i=-104;i<=16;i++){
      const u=i*c+j*s,v=j*c-i*s,q=(u+LONG)/LONG;if(q<from||q>to||u>0)continue;
      const e=(u>-34?8.4*(-u/34)**.86+.4:u<-LONG+9?8.4*(.42+.58*(u+LONG)/9):8.4-.9*((-u-34)/LONG))*grow;if(abs(v)>e+.3)continue;
      const z=v/max(.8,e),cut=floor((u+z*9)/19),flat=soft(cut*2.7,z>.42?7:z<-.3?3:5);
      let p=z<-.3?(flat>.1?5:4):z<.42?(flat>.25?4:3):flat>.2?2:1;
      if(abs((z+.3)*e)<.62||abs((z-.42)*e)<.55)p=6;if(u>-34&&abs(v)<.7)p=6;if(u>-7)p=7;
      if(gleam>=0){const d=abs(q-gleam-z*.05);if(d<.035)p=7;else if(d<.085)p=min(7,p+1);}
      if(z>.8&&e>4)p=min(p,1);if(flash)p=min(7,p+flash);
      put(front,x+i,y+j,ICE[p]);
    }
  };
  // ---- cold air. Dark blue, low, and never over the faces: it sinks out of the hand, stays along the way and rolls off the target
  {
    const L=[],add=(p,x,y,r,u,k=.5,flat=.7)=>{if(u>0&&u<1)L.push({x,y,r,flat,spin:p.spin,turn:p.turn+p.spin*u*1.6,key:p.key,gone:smooth(.2,1,u),a:k});};
    for(const p of P.sink){const b=c0-p.at,u=b/p.life;if(b<=0||p.at>THROW-OPEN)continue;const d=min(1,b/15)**2,e=max(0,b-13);add(p,HX+p.x+p.vx*b+(p.x>0?1:-1)*e,mix(HY+8,OY-11,d),p.r*(.45+.6*sqrt(u)),u,.42);}
    if(a>0){
      for(const p of P.push){const b=a-p.at,u=b/p.life;add(p,OX+24+p.vx*slow(max(0,b),.13),OY-11,p.r*(.5+.6*sqrt(max(0,u))),u,.46);}
      for(const p of P.wake){const b=a-p.b-1.4,u=b/p.life;add(p,SX+p.b*V-LONG+3*slow(max(0,b),.14),LY+p.y+p.down*slow(max(0,b),.04),p.r*(.5+.55*sqrt(max(0,u))),u,.5,.62);}
    }
    if(h>0)for(const p of P.cloud){const b=h-p.at,u=b/p.life;add(p,WX+p.vx*slow(max(0,b),.17),min(OY-12,WY+p.vy*slow(max(0,b),.17)+b*b*.04),p.r*(.5+.6*sqrt(max(0,u))),u,.52,.8);}
    if(m>0)for(const [i,p] of P.push.entries()){const b=m-i*2.4,u=b/30;add(p,TX+(i-2)*21+p.vx*.6*slow(max(0,b),.1),OY-12,p.r*(.6+.6*sqrt(max(0,u))),u,.4,.55);}
    curls(L,{tones:CHILL,low:LAND});
  }

  // ---- in the hand: slivers come in from all round and each sets where there is still something wanting
  if(c0>0&&a<0){
    const k=clamp(c0/19),pull=smooth(20,23.6,g),x=HX-pull*3,y=HY,tilt=-.1*k-.05*pull,c=cos(tilt),s=sin(tilt);
    for(const p of P.hoops){const u=(c0-p.at)/7;if(u<=0||u>=1)continue;const D=8+42*(1-u*u),C=cos(p.tilt),S=sin(p.tilt),N=ceil(D*7);for(let i=0;i<N;i++){const A=i/N*TAU,z=soft(cos(A)*2+p.k,sin(A)*2);if(z<-.36+(1-u)*.3)continue;for(let d=0;d<1+(1.2+z)*u;d++){const X=cos(A)*(D+d),Y=sin(A)*(D+d)*p.flat,py=y+X*S+Y*C;if(py<LAND-1)put(sin(A)<0?back:front,x+X*C-Y*S,py,ICE[clamp(round(2.4+u*3.4-d*1.3),1,6)]);}}}
    for(const p of P.sliver){const b=c0-p.at,u=b/p.life;if(u<=0||u>=1)continue;const e=u*u,L=p.end*k*38,gx=x+c*(L-5),gy=y+s*L,X=mix(gx+cos(p.a+p.spin*u)*p.d,gx,e),Y=mix(gy+sin(p.a+p.spin*u)*p.d*.9,gy,e);if(Y>LAND-4)continue;const w=mix(atan2(gy-Y,gx-X),tilt,smooth(.72,1,u));crystal(cos(p.a*5)>0?front:back,X-cos(w)*p.l/2,Y-sin(w)*p.l/2,w,p.l*(.55+.45*u),1.2+p.l*.13,{key:p.key,low:LAND});}
    if(k>.12){const L=.5*smooth(.08,1,k);lance(x+c*38,y+s*38,tilt,.5-L,.5+L,.5+.5*k,g>17?(g-17)/6.6*1.1:-1);}
    const r=9*sin(PI*clamp(c0/15)**.8);if(r>2)for(let j=-10;j<=10;j++)for(let i=-10;i<=10;i++){const d=(abs(i)+abs(j)*.8)/r+.16*soft(i/3+t*.4,j/3);if(d<1)put(front,x+i,y+j,ICE[d<.34?7:d<.58?6:d<.8?5:3]);}
    shine(x,y,34+24*k,.3+.14*k);
  }

  // ---- thrown
  if(a>0&&h<0){
    const x=SX+a*V,y=LY-1.5*sin(PI*a/10.2),s0=SX-LONG-14;
    for(const p of P.streaks){const X1=x-LONG+10-p.back*.4,l=min(p.l,X1-s0);for(let i=0;i<l;i++){const u=i/p.l,w=p.w*(1-u)**.8*(.82+.3*soft((X1-i)/17,p.key));if(w<.4)continue;const yy=y+p.y*(1+.35*u)+1.2*soft((X1-i)/36,p.key+4);for(let d=0;d<w;d++)put(p.w>3?front:back,X1-i,yy-w/2+d,ICE[clamp(round((p.w>3?5.4:3.6)-u*4.4-abs(d-w/2+.5)*.9),0,6)],u>.75?.7:1);}}
    lance(x,y,0,0,1,1,1.06-((a*.115)%1.3));
    for(const [b,l,w] of [[-2.78,25,4],[2.86,22,3.6]])crystal(front,x-LONG+8,y+sin(b)*3,b,l,w,{key:l,low:LAND});
    shine(x-8,y,40,.44);shine(x-52,y,38,.3,1.8);
  }
  if(a>0)for(const p of P.shed){const b=a-p.b,u=b/p.life;if(b<=0||u>=1)continue;const x=SX+p.b*V-46+p.vx*slow(b,.14),y=LY+p.y+p.vy*slow(b,.1)+.08*b*b;if(y>LAND-3)continue;chunk(front,p.P,x,y,p.s*(1-.5*smooth(.6,1,u)),p.turn*b,FACE,{rim:ICE[6],k:1-smooth(.75,1,u)});}

  // ---- it strikes; crystals stand up out of the wound and out of the floor
  if(h>0){
    // frost on the floor: thin, full of holes, thicker behind the target than before it
    const sp=smooth(1,14,h)*(1-smooth(16,40,m));
    if(sp>.02)for(let j=0;j<=15;j++)for(let i=-84;i<=84;i++){const y=LAND-15+j,q=hypot(i/80,(j-6)/9.5)/sp+.2*soft(i/7+P.ground,j/2.4);if(q>1)continue;const v=soft(i/4.6+P.ground,j/1.7+9)+(j>9?-.09*(j-9):0)-(abs(i)<13&&j>8?.5:0);if(v<(q>.84?-.1:.12))continue;put(back,TX+i,y,ICE[q>.84?3:v>.52?5:v>.3?4:2],q>.84?.6:.72);}
    const warn=m>-2&&m<0?1:0,sweep=(at,len)=>{const u=(h-at)/len;return u>0&&u<1?u:-1;};
    for(const p of P.base){const e=clamp((h-p.at)/3.6),k=e*(2-e)*(1+.12*sin(PI*e)),melt=smooth(4+p.at,26+p.at*1.4,m);if(k<=0||melt>=1)continue;const y=LAND-p.lane,l=p.l*k*(1-melt*.9),w=p.w*(.5+.5*k)*(1-melt*.6);
      for(let d=-ceil(w*.8);d<=ceil(w*.8);d++)put(back,TX+p.x+d,y+1,ICE[0],.7*(1-melt));
      crystal(p.lane<4?front:back,TX+p.x,y+1,p.a,l,w,{key:p.key,cold:p.lane>7?1:0,root:.5,gleam:sweep(16+abs(p.x)*.12,13),flash:warn,low:LAND+1});}
    if(m<0)for(const p of [...P.bloom].sort((p,q)=>p.big-q.big)){const e=clamp((h+.9-p.at)/1.7);if(e<=0)continue;const k=e<1?e*(2-e)*1.1:1+.1*exp(-(h-1)/2)*cos(h*1.3);crystal(front,WX+8+p.x,WY+p.y,p.a,p.l*k,p.w*(.6+.4*k),{key:p.key,root:.42,cold:p.big===1?1:0,gleam:sweep(9+(p.a-PI+1.5)*4,14),flash:h<1?.8:warn,low:LAND});}
    if(h<1)lance(TX+6,LY,0,.42,.84,1,-1,1);
    // two long rays and two short ones; white for two frames
    if(h<3.2)glint(front,WX,WY,[34,46,22,9][floor(h)]);
    if(h<2)for(let j=-9;j<=9;j++)for(let i=-9;i<=9;i++)if(abs(i)+abs(j)<9-h*2)put(front,WX+i,WY+j,ICE[7]);
    for(const p of P.dust){const u=h/p.life;if(u>=1)continue;const at=b=>{const s=slow(b,.13);return [WX+p.vx*s,min(LAND,WY-p.vy*s+.2*s*s)];},[x,y]=at(h),[X,Y]=at(max(0,h-1.3));trail(front,x,y,X,Y,1,v=>ICE[clamp(round(6.6-u*3-v*3),2,7)],u<.3?2:1);}
    // pieces of the shaft: thrown back, they turn, ring on the floor and lie there before they grow small
    for(const p of P.burst){if(h>=p.life)continue;const [x,y,z]=toss(p.vx,p.vy,LAND-p.lane-WY,.86,.3,h),X=WX+x;if(X<12||X>W-12)continue;const s=p.s*(z>1?1-smooth(.62,1,h/p.life):1),spin=p.turn*(z>1?min(h,26):h);if(s>.8)chunk(p.lane>5&&z?back:front,p.P,X,LAND-p.lane-y-s*.5,s,spin,FACE,{rim:ICE[6],land:LAND-p.lane+1});}
    shine(WX,WY,h<2?84:84-min(30,h*3),h<1?.5:h<2?.56:.5*exp(-(h-1)/6));if(m<16)shine(TX-10,OY-44,58,.22*(1-smooth(0,16,m)),1.3);

    // ---- the flakes: six thin arms, two pairs of side arms; they tip as they sink, and go out one after another
    const flake=(x,y,r,rot,lean,p,hot,k)=>{const L=cos(lean),dir=rot*.3,c=cos(dir),z=sin(dir);for(const under of r>10?[1,0]:[0])for(let i=0;i<6;i++){const A=rot+i*TAU/6,ray=(bx,by,ang,len)=>{for(let s=0;s<=len;s+=.7){const X=bx+cos(ang)*s,Y=by+sin(ang)*s,px=X*c+Y*z,py=(Y*c-X*z)*L;put(front,x+px*c-py*z+under,y+px*z+py*c+under,under?ICE[2]:ICE[clamp(round(5.6-s/len*1.5+hot*2-(sin(A)>.5?1:0)),3,7)],under?k*.6:k);}};
      ray(0,0,A,r);for(const [at,l] of p.arms)for(const e of [-1,1])ray(cos(A)*r*at,sin(A)*r*at,A+e*1.05,r*l);if(p.z)for(let s=0;s<=1;s+=.16){const B=A+s*TAU/6;ray(cos(B)*r*p.hub,sin(B)*r*p.hub,B,0);}}};
    for(const p of P.flakes){const b=h-p.at;if(b<=0||b>=p.life)continue;const grow=clamp(b/5),r=p.r*grow*(2-grow)*(1-smooth(p.life-9,p.life,b)*.6),x=WX+12+p.vx*slow(b,.15)+p.sway*sin(b*p.rate+p.ph)*min(1,b/20),y=WY-18+p.vy*slow(b,.15)+p.fall*max(0,b-6)*(1+.25*sin(b*p.rate*2+p.ph));if(y>LAND-3)continue;const tw=max(0,sin(b*.15+p.ph*3))**14;flake(x,y,r,p.rot+p.w1*b+(p.w0-p.w1)*slow(b,.1),b<5?0:p.lean*sin(b*p.rate*1.3+p.ph),p,max(tw,1-b/5),1-smooth(p.life-5,p.life,b));}
    for(const p of P.snow){const b=h-p.at,u=b/p.life;if(b<=0||u>=1)continue;const x=WX+10+p.vx*slow(b,.16)+p.sway*sin(b*p.rate+p.ph)*min(1,b/14),y=WY-14+p.vy*slow(b,.16)+p.fall*b;if(y>LAND)continue;put(front,x,y,ICE[u<.6?6:4]);put(front,x+1,y,ICE[u<.6?4:3]);if(u<.4)put(front,x,y+1,ICE[3]);}
    for(const p of P.crumbs){const b=h-p.at,u=b/p.life;if(b<=0||u>=1||m>0)continue;const y=OY-p.y+p.s*b*.7+b*b*.05;if(y<LAND)put(front,TX+p.x,y,ICE[p.s>.9?6:4]);}
  }

  // ---- the thaw: white cracks for two frames, then crystals and crust come apart
  if(m>-4&&m<0){const e=1+m/4;for(let i=0;i<4;i++){let x=TX-24+i*15,y=OY-48-i*23%62;for(let j=0;j<10*e+2;j++){const A=i*1.7+soft(i*4+j*.7,seed)*2.6;for(let d=0;d<4;d++){x+=cos(A);y+=sin(A)*.9;if(abs(x-TX)<33&&y<LAND)put(front,x,y,ICE[m>-2?7:5]);}}}}
  if(m>0){
    if(m<3)shine(WX,WY,70,.44*(1-m/3));
    const fall=(p,x0,y0,b,s0,vx,vy)=>{if(b>p.life||x0<12)return;const [x,y,z]=b<=0?[0,LAND-p.lane-y0,0]:toss(vx,vy,max(0,LAND-p.lane-y0),.82,.24,b),s=s0*(z>1?1-smooth(.6,1,b/p.life):1)*end;if(s>.8)chunk(z&&p.lane>5?back:front,p.P,x0+x,LAND-p.lane-y-s*.4,s,p.turn*max(0,z>1?min(b,24):b),FACE,{rim:ICE[6],land:LAND-p.lane+1});};
    for(const p of P.plates)fall(p,TX+p.x,OY-p.y,m-p.at,p.s,p.vx,p.vy);
    for(const [i,p] of P.bloom.entries())for(let j=0;j<=p.big;j++){const b=P.bits[i*3+j],u=(j+.55)/(p.big+1);fall(b,WX+8+p.x+cos(p.a)*p.l*u,WY+p.y+sin(p.a)*p.l*u,m-(1-u)*1.4,b.s*p.w*[1.05,1.1,1.02][p.big],b.vx+cos(p.a)*2.2,b.vy-sin(p.a)*1.6);}
  }
  develop();
  return {back,front};
}

export function render(n,seed=1){return whole(halves(n,seed));}
