// The second draft in style A of moves/fireball-throw. The first one is ../remake-64/fireball-throw-a.js, the confirmed drawing
// ../remake-61/fireball-throw.js; both stay as they are.
// Taken over from the first: the throw, the ball, the wake, the order in which the fire goes dark and the smoke curls up in its place.
// Changed: the burst is no round flower with a white middle any more. Nine tongues of one fire shoot on in the way of the flight, the
// longest straight ahead; white is one narrow lens on the side that was struck, for two frames; twelve darts run out ahead of it.
// Kept from it: where the hand, the way of the ball and the splash are, the three hoops that feed the ball, the speed, the blow on
// frame 43, the soot on the target until frame 187, small fires where drops of it land; two hundred and five frames, once.
// Brought to the pieces of the design system (fire.flight, fire.contact, fire.single, fire.cool, fire.camp, smoke.burst, smoke.trail):
// the ball is plain steps of heat round a white heart and not a boiling skin; its light lies in a few rings close to it; the burst is
// widest three frames after the touch, empty in the middle from the seventh on and gone as fire after the seventeenth; the smoke rolls
// up in the place of the fire, holds, parts and shows the target; few sparks and seven drops, each with the speed it was torn off with.
// `halves` gives what lies behind the figures and what lies before them; `render` puts the one over the other.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {ramp} from '../remake-2/quiet-ink.js';
import {FIRE,SOOT,easel,slow,soft,toss,whole} from '../remake-64/style-a.js';
import {strokes} from './strike.js';

const W=712,H=488,LAST=205,OX=128,OY=396,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,PI}=Math,TAU=PI*2;
const CHAR=ramp('#1a1524 #2c2436 #4a3546 #691831');
const LAMP=[255,122,28];
// frames: the hand opens, the throw, the strike; the hand, the ball as it leaves it, the middle of the splash
const OPEN=2.4,THROW=28.5,HIT=42.3,HX=OX+30,HY=OY-44,VX=22.67,SX=OX+56,BX=OX+372,BY=OY-46,TX=OX+380;

const plan=keep(seed=>{
  const q=dice(seed,2617),z=dice(seed,4603),roll=o=>({key:q()*90,spin:q()<.5?-1:1,turn:q()*TAU,...o});
  return {
    draw:Array.from({length:15},(_,i)=>({at:i/15*20+q.in(-.5,.8),life:q.in(6,10),a:q.in(2.5,6.1),d:q.in(42,92),spin:q.in(.9,1.9)*(i%5?1:-1),w:q.in(2.4,5)})),
    hoops:[[1,.94,0],[9,.36,.5],[17,.42,-.62]].map(([at,flat,tilt])=>({at,flat,tilt,k:q()*60})),
    // the wake: puffs that stay where the ball has been, and a few rags of fire that lag behind it
    wake:Array.from({length:16},(_,i)=>roll({b:.5+i*.82,y:q.in(-5,5),r:q.in(10,18),up:q.in(.12,.5),life:q.in(17,23)})),
    rags:Array.from({length:9},(_,i)=>({b:.6+i*1.45,y:q.in(-9,9),v:q.in(5,11),vy:q.in(-1.2,.9),r:q.in(4,7.5),key:q()*60,life:q.in(7,11)})),
    push:Array.from({length:6},(_,i)=>roll({v:q.in(-3,7),r:q.in(7,11),at:q.in(0,1.4),life:q.in(16,24)})),
    // the flower: one heart and unlike petals, most of them thrown on in the way of the flight
    petals:Array.from({length:11},(_,i)=>{const a=[0,-.62,.55,-1.2,1.15,-1.85,-2.5,1.95,-.28,.24,2.75][i]+q.in(-.12,.12);return {a,v:[11,12.5,8.5,13,6.5,9.5,5.4,4.6,15,12,3.8][i]*q.in(.88,1.12),r:[25,19,18,20,14,17,12,11,13,12,10][i]*q.in(.92,1.08),key:q()*60,heat:q.in(.94,1.1),late:q.in(0,.9)};}),
    // What is new here is drawn from a stream of its own, so that the smoke, the drops and the climbing flames stay where they were.
    // The ball is still going when it bursts: long tongues shoot on past the target, up and down over it, short ones are
    // thrown back along the way it came. [angle, length, width, bend]
    tongues:[[-.06,62,23,0,0],[-.1,128,16,-.16,-4],[.2,92,14,.1,12],[-.5,112,15,-.36,-14],[-.95,84,13,-.4,-20],[.56,58,11,.5,20],[-1.5,60,11,.34,-20],[-2.5,46,10,.6,-10],[2.75,36,9,-.4,10]].map(([a,l,w,bend,y],i)=>({a:a+z.in(-.09,.09),l:l*z.in(.9,1.1),w:w*z.in(.92,1.08),bend:bend*z.in(.8,1.2),y,late:i<4?0:z.in(.1,.7),key:z()*60})),
    dart:Array.from({length:12},()=>{const a=z.in(-.72,.5),v=z.in(18,34);return {vx:cos(a)*v+4,vy:sin(a)*v+3,life:z.in(7,15),fat:2};}),
    skirt:Array.from({length:6},(_,i)=>({s:i%3?1:-1,v:q.in(4,12),r:q.in(8,13),key:q()*60,at:1+i*.35})),
    // eight great lumps of smoke of three sizes in a leaning column; each starts in its own time
    smoke:Array.from({length:14},(_,i)=>roll({i,x:[2,-20,24,8,-32,36,-6,18,-14,30,4,-24,14,-2][i]+q.in(-5,5),y:[40,30,34,66,52,62,88,96,16,14,112,78,120,136][i],r:[30,23,24,29,17,18,25,20,17,16,22,13,17,13][i]*q.in(.92,1.08),at:4.2+i*.85+q.in(0,1),up:q.in(.55,1.1),lean:q.in(.12,.5)})),
    fume:Array.from({length:9},(_,i)=>roll({at:56+i*8.2,x:q.in(-16,16),y:q.in(74,108),r:q.in(7,11),life:q.in(28,36),up:q.in(.8,1.3)})),
    sparks:Array.from({length:16},(_,i)=>{const a=q.in(-1.3,1.5),v=q.in(11,27);return {vx:cos(a)*v+5,vy:sin(a)*v+4,life:q.in(9,24),fat:i<5?3:2};}),
    drops:Array.from({length:7},(_,i)=>{const vy=[7,11,2.5,9,8.5,12,5][i]*q.in(.9,1.1),far=[62,138,34,96,-104,-58,162][i]*q.in(.88,1.12);return {vx:far/((vy+sqrt(vy*vy+1.44*(OY-BY)))/.72),vy,r:q.in(2.6,4.4),h:q.in(17,29),w:q.in(4.4,6.8),life:q.in(66,106),key:q()*20,ph:q()*9};}),
    cling:Array.from({length:6},(_,i)=>({x:[-22,16,-6,27,4,-15][i]+q.in(-3,3),y:[2,30,62,6,88,40][i],h:q.in(24,38),w:q.in(5,8),ph:q()*9,at:3+i*1.6,life:q.in(30,50)})),
    chips:Array.from({length:7},()=>({vx:q.in(-3,10),vy:q.in(6,14),r:q.in(2.4,4.6),life:q.in(60,96)})),
    embers:Array.from({length:12},(_,i)=>({x:q.in(-30,52),y:q.in(10,90),up:q.in(1,2.6),vx:q.in(-.3,1.3),at:8+i*3.6,life:q.in(26,46),ph:q()*9})),
  };
});

export function halves(n,seed=1){
  const t=floor(n),{back,front,put,halo,develop,trail,curls,comet,blaze,flame}=easel(W,H),{lick,pour}=strokes({put},W,H);
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),g=t+.1,c0=g-OPEN,a=g-THROW,h=g-HIT,hot=(e,lo=0)=>FIRE[clamp(round(e),lo,8)],shine=(x,y,r,p,wide=1)=>halo(LAMP,x,y,r,p,wide);
  // ---- the hand: the air catches fire and is drawn in, the ball grows with every hoop that closes on it
  if(c0>0&&a<.5){
    const k=clamp(c0/22),pulse=P.hoops.reduce((m,p)=>{const b=c0-p.at-7;return b>0?max(m,exp(-b/2.2)):m;},0),r=(4+10.5*k**.8)*(1+.14*pulse),x=HX-3*smooth(24.2,28,g),y=HY-2;
    for(const p of P.draw){const b=c0-p.at,u=b/p.life;if(u<=0||u>=1.25)continue;const at=q=>{const A=p.a+p.spin*q*q,D=p.d*(1-q*q)+r*.8;return [x+cos(A)*D,y+sin(A)*D*.86];};
      for(let i=0;i<=90;i++){const v=i/90,q=u-v*.34;if(q<0||q>1)continue;const [X,Y]=at(q),w=p.w*sin(PI*min(1,v*1.25+.1))*(.4+.6*q);if(Y>OY-3)continue;for(let d=-w;d<=w;d+=.5)put(cos(p.a*3)>0?front:back,X+d*.35,Y+d,hot(6.4-abs(d)/max(1,w)*3-v*4.4+q*.8));}}
    for(const p of P.hoops){const u=(c0-p.at)/7;if(u<=0||u>=1)continue;const D=r+2+42*(1-u*u),C=cos(p.tilt),S=sin(p.tilt),n=ceil(D*7);
      for(let i=0;i<n;i++){const A=i/n*TAU,m=soft(cos(A)*2.1+p.k,sin(A)*2.1);if(m<-.42+.3*(1-u))continue;const w=1+(1.4+1.6*m)*u;for(let d=0;d<w;d++){const X=cos(A)*(D+d),Y=sin(A)*(D+d)*p.flat,py=y+X*S+Y*C;if(py<OY-2)put(sin(A)<0?back:front,x+X*C-Y*S,py,hot(2.4+u*3.6-d*1.4));}}}
    comet(front,x,y,r,r*(2+.35*soft(t*.5,2)),.1,-1,t*8);
    shine(x,y,34+24*k+10*pulse,.3+.18*k);
  }

  // ---- thrown: the smoke it leaves stays behind, thins from its far end and lets the ground show through
  {
    const L=[];
    if(a>0){
      for(const p of P.push){const b=a-p.at,u=b/p.life;if(b>0&&u<1)L.push({x:OX+22+p.v*slow(b,.14),y:OY-3-p.r*.3-b*.12,r:p.r*(.5+.6*sqrt(u)),flat:.72,spin:p.spin,turn:p.turn+b*.12,key:p.key,gone:smooth(.25,1,u),a:.62});}
      for(const p of P.wake){const b=a-p.b,u=b/p.life;if(b>0&&u<1)L.push({x:SX+p.b*VX-16+p.spin*1.2+3*slow(b,.2),y:HY-3+p.y-p.up*b,r:p.r*(.45+.65*sqrt(u)),flat:.86,spin:p.spin,turn:p.turn+p.spin*b*.09,key:p.key,gone:smooth(.2,1,u),a:.6,shade:.04});}
    }
    curls(L,{low:OY-1});
  }
  if(a>0)for(const p of P.rags){const b=a-p.b,u=b/p.life;if(b<=0||u>=1||p.b>13.4)continue;blaze([{x:SX+p.b*VX-26+p.v*slow(b,.2),y:HY-2+p.y+p.vy*b,r:p.r*(1-.45*u),heat:.62-.56*u,ux:-1,uy:-.1,long:1.3,key:p.key}]);}
  if(a>0&&h<0){
    const x=SX+a*VX,y=HY-2-3*sin(PI*a/13.8);
    comet(front,x,y,14.5,mix(24,72,clamp(a/3.4)),-1,-.02,t*9);
    if(a<4.5){const u=a/4.5,D=10+22*(1-(1-u)**2);for(let i=0;i<130;i++){const A=i/130*TAU;if(soft(cos(A)*2+4,sin(A)*2)<u*1.5-1)continue;for(let d=0;d<3*(1-u)+.6;d++)put(cos(A)<0?back:front,SX+6+u*12+cos(A)*(D*.32-d),HY+sin(A)*(D-d),hot(6-u*4.5-d));}}
    shine(x+2,y,46,.56);shine(x-34,y,34,.26,1.3);
  }

  // ---- it strikes
  if(h>0){
    const fade=1-smooth(112,146,h),heat=clamp(1-h/62);
    // soot on the floor: it glows dark red in the middle and goes out from its rim
    for(let j=-7;j<=8;j++)for(let i=-46;i<=64;i++){const d=((i-8)/54)**2+(j/7.6)**2,w=soft(i/13,j/3.4+4)*.5+.5;if(d+w*.42>1.02)continue;const e=heat*1.5-d*1.1-w*.6;put(back,TX+i,OY+1+j,e>.62?FIRE[3]:e>.36?FIRE[2]:e>.16?FIRE[1]:e>.02?FIRE[0]:CHAR[d<.42?0:1],smooth(0,4,h)*fade*(d>.7?.62:.9));}
    // smoke in the place of the fire: some of it before the target until the seventeenth frame, then it parts
    {
      const L=[],near=[];for(const p of P.smoke){const b=h-p.at;if(b<=0)continue;const u=b/(58-p.at);if(u>=1)continue;const grow=1-exp(-b/6.5),over=p.i%5===1||p.i===8;(over?near:L).push({x:TX+p.x*(.72+.4*grow)+p.lean*b,y:OY-p.y*(.62+.38*grow)-p.up*b*.8,r:p.r*(.42+.68*grow),spin:p.spin,turn:p.turn+p.spin*b*.05,key:p.key,gone:over?smooth(17,40,h):smooth(.32+.02*(p.i%4),1,u),a:min(1,b/2.4)*mix(.93,.62,smooth(.3,.9,u)),shade:.02+.05*(p.i%3)});}
      const f=1-smooth(9,30,h),warm=f>0?(x,y)=>f*clamp(1.12-hypot((x-TX)*.95,(y-OY+42)*.9)/62):null;
      for(const [part,plane] of [[L,back],[near,front]])curls(part.sort((p,q)=>p.y-q.y),{f:plane,low:OY-1,tones:SOOT,warm});
      const T=[];for(const p of P.fume){const b=h-p.at,u=b/p.life;if(b>0&&u<1)T.push({x:TX+p.x+6*sin(b*.08+p.key)*u+b*.3,y:OY-p.y-p.up*b,r:p.r*(.5+.7*sqrt(u)),flat:1.25,spin:p.spin,turn:p.turn+p.spin*b*.07,key:p.key,gone:smooth(.15,1,u),a:.36});}
      curls(T,{tones:SOOT});
    }
    // what is torn off: it leaves from under the flower
    for(const p of P.drops){if(h>=p.life)continue;const fall=OY-BY,at=b=>{const [x,y,z]=toss(p.vx,p.vy,fall,.72,0,max(0,b));return [BX+x,OY-y,z,y];},[X,Y,z,y]=at(h),u=h/p.life;if(X<16||X>W-16)continue;
      if(z<1&&y>1)for(let i=0;i<=26;i++){const v=i/26,[x1,y1]=at(h-v*2.3),r=p.r*(1-v)*(v?1:1.1)+.5;for(let j=-ceil(r);j<=ceil(r);j++)for(let m=-ceil(r);m<=ceil(r);m++)if(m*m+j*j<=r*r)put(front,x1+m,y1+j,hot(6.8-v*6-hypot(m,j)/r*1.6),1);}
      else{const k=(1-smooth(.35,1,u))*min(1,(h-6)/5),w=p.w*(.45+.55*k);for(let i=-w*1.4;i<=w*1.4;i++)put(front,X+i,OY-1,abs(i)<w*.7&&k>.2?FIRE[1]:CHAR[2],min(1,(1-u)*4));if(k>.06){flame(front,X,OY-2,p.h*k*(.8+.32*soft(t*.4,p.key)),w,p.ph+t*.38,.35+.62*k);if(k>.3)shine(X,OY-7,17,.3*k);}}}
    for(const p of [...P.sparks,...P.dart]){if(h>=p.life)continue;const at=b=>{const s=slow(b,.09);return [BX+p.vx*s,min(OY-1,BY-p.vy*s+.42*s*s)];},[x,y]=at(h),[X,Y]=at(max(0,h-1.5)),u=h/p.life;trail(front,x,y,X,Y,1,v=>hot(7.4-u*6-v*3),u<.45?p.fat:1);}
    // The burst. White is only where it touches: a narrow upright lens for two frames. What moves is thrown on the way it flew.
    const f=t-43;
    if(h<19){
      const L=[],open=smooth(4,16,h),cool=h<1?.86:.9-(h-1)*.034;
      // the torn heart, drawn out to the right and hollow early
      for(const p of P.petals){const e=slow(max(.35,h-p.late*.6),.3),k=h<1?.42:.6+.1*min(1,h/5),on=cos(p.a)>0?1.25:.8;L.push({x:BX-4+cos(p.a)*p.v*e*on+h*1.1,y:min(OY-p.r*.4,BY+sin(p.a)*p.v*e*.86-h*.5-h*h*.035),r:p.r*k*(1-.34*smooth(8,18,h)),heat:cool*p.heat,ux:cos(p.a)*.7+.5,uy:sin(p.a)*.9-.12-h*.03,long:1,key:p.key+floor(h/3)*.17,hole:open*(p.v<12?.95:.6)});}
      for(const p of P.skirt){const b=h-p.at,u=b/14;if(b>0&&u<1)L.push({x:TX-4+p.s*(8+p.v*slow(b,.2)),y:OY-p.r*.4,r:p.r*(1-.4*u),heat:.74-.7*u,ux:p.s*.6,uy:-.7,long:.7,key:p.key,hole:smooth(.35,1,u)*.6});}
      const tongue=p=>{const b=h-p.late;if(b<=0)return;const e=1-exp(-b/1.5),u=b/16;if(u>=1)return;lick(BX-6+max(0,h-1)*1.2,BY+p.y*(.4+.6*e)-h*.5,p.a-h*.012,p.l*(.34+.66*e)*(1+u*.16),p.w*(1-.55*u),{heat:.96*(1-.68*u),bend:p.bend-h*.02,key:p.key,flow:h*1.7,root:smooth(2.4,14,b)*.8,rags:smooth(3,14,b)*1.1,low:OY-1});};
      P.tongues.forEach(tongue);
      blaze(L,{low:OY+2,flow:t*3,cap:h<2?.8:.79-(h-2)*.036});pour(front,{cap:h<2?7:6});
    }
    if(f<2)for(let j=-26;j<=26;j++)for(let i=-12;i<=16;i++){const w=[7.5,5.4][f],l=[22,25][f],d=(i/(i<0?w:w*1.5))**2+(j/l)**2+.22*soft(i/4+f*5,j/5);if(d<1)put(front,BX-5+i+(j/l)**2*-5,BY+j,FIRE[d<[.3,.2][f]?8:d<.56?7:d<.8?6:5]);}
    // flames that climb the target, and those where a drop has landed: they get lower and redder and go out one after another
    for(const p of P.cling){const b=h-p.at,u=b/p.life;if(b<=0||u>=1)continue;const k=min(1,b/4)*(1-u)**.6;flame(p.x*7%2>0?front:back,TX+p.x,OY-p.y-1,p.h*k*(.82+.3*soft(t*.42,p.ph)),p.w*(.5+.5*k),p.ph+t*.4,.95-.55*u);}
    if(h>4)for(const p of P.chips){if(h>=p.life)continue;const [x,y]=toss(p.vx,p.vy,30,.86,.28,h),k=min(1,(p.life-h)/9);for(let j=0;j<p.r*.8;j++)for(let i=0;i<p.r;i++)put(front,TX+x+i,OY-y-1-j,h<9?FIRE[j?1:3]:CHAR[j?1:2],k);}
    for(const p of P.embers){const b=h-p.at,u=b/p.life;if(b<=0||u>=1)continue;const x=TX+p.x+p.vx*b+sin(b*.13+p.ph)*5,y=OY-p.y-p.up*slow(b,.018),c=u<.3?5:u<.6?3:1;put(front,x,y,FIRE[c]);put(front,x+1,y,FIRE[max(0,c-1)]);if(u<.3)put(front,x,y+1,FIRE[c-2]);}
    shine(BX+10,BY-4,h<1?60:72,h<2?.48:.48*exp(-(h-1)/5),1.2);if(heat>0)shine(TX,OY-22,48,.24*heat,1.35);
  }
  develop();
  return {back,front};
}

export function render(n,seed=1){return whole(halves(n,seed));}
