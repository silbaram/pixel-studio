// moves/rocket-launcher in style A, the draft of ./rocket-launcher-a.js once more, revised. That one is unchanged and stays beside it.
// Kept from it: everything up to the touch, to the cell; the nose on the skin on frame 35 and not before, the cone that breaks out of the
// back of the target and the thinner blast that is thrown back, the pressure along the floor, the late heavy pieces, the leaning
// smoke, the fires that go on burning and the scorch; a hundred and ninety-seven frames, once.
// Changed is how the blow cools. It was yellow and nearly as bright on frame 43 as on frame 37, and it turned white once more on the way:
// the plates of the hull lay in its light in their own bright steel. That read as a second explosion. Now (1) the touch is harder:
// a white heart on the skin for two frames, the brightest there is. (2) From frame 37 on the fire goes down a step at a time, yellow,
// gold, orange, red, dark red, and what lies to the rear goes out first, so that what is left is carried on by the flight.
// (3) The plates are red hot when they are torn off and turn to steel only when the fire has gone; the big stones do so too.
// From the design system: fire.contact (white at the touch for two frames, a dark red rim), fire.cool (gold, orange, red, dark red),
// fire.flight (a hot head and a torn stream), smoke.trail, smoke.burst and smoke.ground (rolled lumps lit from above that open one by one).
// There is no reference of style A for steel: the rocket keeps the metal of the confirmed drawing in fewer steps.
// `halves` gives what lies behind the figures and what lies before them; `render` puts the one over the other.
import {clamp,dice,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {ramp} from '../remake-2/quiet-ink.js';
import {FIRE,SMOKE,SOOT,easel,piece,slow,soft,split,toss,whole} from '../remake-64/style-a.js';
import {block,strokes} from '../remake-65/strike.js';
import {edges} from '../remake-67/edge.js';

const W=960,H=488,LAST=197,OX=356,OY=396,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,PI}=Math,TAU=PI*2;
const STEEL=ramp('#14121e #2c2b40 #4c4f69 #7b829d #b4bdd2 #eef2fb'),PAINT=ramp('#3a0d14 #7c1a22 #c4322c #f0614a #ffa386');
const STONE=ramp('#1f1a2c #332b48 #4e4370 #74679a #a093be'),HULL=ramp('#191722 #33324a #5b5f7b #9099b3 #dbe2ef');
// steel in the fire, from the shadow to the lit edge; it takes on the colour of the hull while it cools
const GLOW=ramp('#4a1626 #8f2320 #d0421a #f2781c #ffb23a'),dull=v=>GLOW.map((c,i)=>GLOW[max(0,i-v)]),blend=(A,B,k)=>k<=0?A:k>=1?B:A.map((a,i)=>{const b=B[i];let o=0xff000000;for(const s of [0,8,16])o|=round(mix(a>>>s&255,b>>>s&255,k))<<s;return o>>>0;});
const LAMP=[255,118,16];
// frames: it is fired, it strikes. The mouth and the rear of the tube as it is thrown back, the near side of the target, the blow
const FIRED=18,HIT=35,MX=OX+42,MY=OY-50,RX=OX-34,RY=OY-42,SKIN=OX+380,BY=OY-42,TX=OX+400;
// where the nose is: it crawls out and is at the skin exactly on frame 35. It sags and is caught
const nose=a=>OX+117+(SKIN-OX-117)*clamp(a/17,0,1)**1.55,sag=a=>OY-42+7*sin(PI*clamp(a/9))*(1-a/22);

// How hot the mass is on each frame after the touch, and the hottest it may be anywhere: white, pale yellow, yellow, gold, orange, red.
const COOL=[1.04,1.02,.96,.86,.76,.68,.61,.55,.51,.48,.45,.42,.39,.36,.33],CAP=[.84,.84,.74,.63,.56,.5,.44,.38,.34,.31,.28,.25,.22,.19,.16];
const plan=keep(seed=>{
  const q=dice(seed,6071),roll=o=>({key:q()*90,spin:q()<.5?-1:1,turn:q()*TAU,...o});
  return {
    own:q()*90,
    // the smoke of the shot: out of the rear, along the floor, out of the mouth; then what the jet leaves
    rear:Array.from({length:16},(_,i)=>roll({v:[30,24,27,18,21,13,16,9,28,12,19,7,23,15,10,5][i]*q.in(.92,1.08),y:q.in(-1,1)*(3+i*.35),r:[17,21,14,24,16,22,18,25,12,15,20,17,13,19,14,18][i]*q.in(.94,1.06),life:q.in(34,54),at:q.in(0,2.6),up:q.in(.05,.36)})),
    kick:Array.from({length:7},(_,i)=>roll({v:q.in(2,8),y:q.in(-2,1.4),r:q.in(9,15),life:q.in(20,34),at:q.in(0,1.6),up:q.in(.12,.4)})),
    trail:Array.from({length:42},(_,i)=>{const b=17.2*(i/42)**.86;return roll({b,v:-q.in(1,3.6)*(1-b/24),up:q.in(.04,.32),r:(i%3?q.in(10,15):q.in(16,21))*(1.2-b/40),life:46+i*.8+q.in(-4,6),off:q.in(-4,4)});}),
    spit:Array.from({length:22},(_,i)=>{const b=i%3>0,a=(b?PI:0)+q.in(-.3,.3),v=q.in(12,34);return {b,vx:cos(a)*v,vy:-sin(a)*v+1,life:q.in(5,13),at:q.in(0,1.2)};}),
    // the torn mass of the blow: a heart and unlike tongues; the way of the flight has more and longer ones
    petals:Array.from({length:15},(_,i)=>{const a=[-.12,-.62,.16,-1.1,-1.55,-.34,-.86,-2.05,.3,-1.32,-2.6,-.22,-1.8,2.98,-.5][i]+q.in(-.08,.08);return {a,v:[20,18,15,17,14,21,20,11,13,18,9,16,15,8,12][i]*q.in(.92,1.08),r:[31,30,25,29,27,22,21,22,20,19,18,26,17,17,30][i]*q.in(.93,1.07),key:q()*60,heat:q.in(.94,1.1),late:q.in(0,.9)};}),
    cone:[[-.05,1,1],[-.3,.82,.8],[.17,.74,.72],[-.52,.6,.62]].map(([a,l,w])=>({a:a+q.in(-.03,.03),l:l*q.in(.94,1.06),w,key:q()*60})),
    recoil:[[PI-.16,.62,.62],[PI+.24,.8,.7],[PI+.62,.56,.52]].map(([a,l,w])=>({a:a+q.in(-.04,.04),l:l*q.in(.94,1.06),w,key:q()*60})),
    // the pressure that runs along the floor
    sheet:Array.from({length:20},(_,i)=>roll({s:i%5<3?1:-1,d:(i%5<3?q.in(.5,1.1):q.in(.45,1))*(i%5<3?1:.62),r:q.in(12,24)*(i%5<3?1.05:.86),life:q.in(38,62),at:q.in(.8,3.4),up:q.in(.03,.26)})),
    stem:Array.from({length:19},(_,i)=>roll({i,x:[6,-20,34,18,-10,48,-30,26,0,42,12,-18,32,58,4,24,-6,40,16][i]+q.in(-4,4),y:[36,30,34,62,60,58,16,92,88,86,120,112,124,20,148,154,24,172,180][i],r:[37,28,30,36,29,26,20,33,28,24,30,21,22,20,23,18,24,17,15][i]*q.in(.94,1.06),at:7+i*1.15+q.in(0,1),up:q.in(.4,.86),lean:q.in(.34,.8)})),
    wisps:Array.from({length:10},(_,i)=>roll({at:60+i*5.4,x:q.in(-14,20),y:q.in(22,84),r:q.in(8,13),life:q.in(28,36),up:q.in(.8,1.4)})),
    // three weights: blocks and plates, stones, dirt
    heavy:Array.from({length:7},(_,i)=>({P:block(q),s:[12,8.4,10.4,7.6,9.2,11,8][i]*q.in(.94,1.06),vx:[5.5,7.2,3,-6.2,4.3,-3,1.7][i]*q.in(.94,1.06),vy:[12.4,9,17.4,11.6,15,18.8,21][i]*q.in(.95,1.05),x:[16,24,4,-20,28,-8,10][i],late:[2.8,2.1,3.4,2.5,2.2,3.9,3.1][i],turn:q.in(.07,.17)*(q()<.5?-1:1),life:q.in(112,136),key:q()*90,roll:q()*TAU})),
    plates:Array.from({length:7},(_,i)=>({P:piece(q,q.in(1.3,1.8),q.in(.24,.4)),s:[11,8,9.5,7,8.6,6.6,7.6][i],vx:[12,8.4,13.4,5,10.4,-5.6,14][i]*q.in(.95,1.05),vy:[13.6,18.8,9.8,20.6,16.4,15,12.4][i]*q.in(.95,1.05),late:q.in(.2,1.2),turn:q.in(.16,.34)*(q()<.5?-1:1),red:i%3===1,life:q.in(104,130)})),
    stones:Array.from({length:16},(_,i)=>({P:piece(q,q.in(1,1.4),q.in(.65,1)),s:q.in(2.8,5.8),vx:(i%4?1:-.8)*q.in(2,14),vy:q.in(8,20),x:q.in(-18,24),late:q.in(.4,1.8),turn:q.in(.12,.36)*(q()<.5?-1:1),life:q.in(82,118)})),
    dirt:Array.from({length:54},()=>{const u=q.in(-1,1.3),v=q.in(8,25)*(1-.32*abs(u));return {vx:sin(u*.85)*v+2.4,vy:cos(u*.85)*v,x:u*22,late:q.in(.4,1.6),life:q.in(40,96),c:floor(q.in(1,5)),wide:q()<.45};}),
    sparks:Array.from({length:30},(_,i)=>{const a=i%4?q.in(-.5,1.2):PI+q.in(-.7,.3),v=q.in(15,38);return {vx:cos(a)*v,vy:sin(a)*v,life:q.in(7,20),late:q.in(0,.6)};}),
    brands:Array.from({length:7},(_,i)=>({far:[118,-74,196,64,264,-128,154][i]*q.in(.92,1.08),vy:q.in(11,17),life:[104,82,118,92,74,66,96][i],h:q.in(17,28),w:q.in(4.4,6.6),ph:q()*9})),
    embers:Array.from({length:16},(_,i)=>({x:q.in(-40,60),y:q.in(4,56),up:q.in(.8,2.4),vx:q.in(-.2,1.5),at:6+i*3.4,life:q.in(28,52),ph:q()*9})),
    cracks:Array.from({length:8},(_,i)=>split(q,(i+q.in(.25,.75))/8*TAU,[112,70,60,54,74,58,66,96][i]*q.in(.94,1.06),.5)),
  };
});

export function halves(n,seed=1){
  const t=floor(n),E=easel(W,H),{back,front,put,halo,trail,poly,curls,comet,blaze,flame,chunk,seam}=E,{spike,lick,pour}=strokes(E,W,H),{puffs}=edges(E,W,H);
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),a=t-FIRED,h=t-HIT,g=t+.1,shine=(x,y,r,p,wide=1)=>halo(LAMP,x,y,r,p,wide),hot=(v,lo=0)=>FIRE[clamp(round(v),lo,8)];
  const flying=a>=0&&h<0,nx=flying?nose(a):0,ny=flying?sag(a):0;

  // ---- the scorch: a hollow that glows from its middle, and cracks. It is the last thing to go
  if(h>=0){
    const last=1-smooth(152,186,h+HIT),heat=clamp(1-h/64)*(h<4?1:mix(1,.86,smooth(4,12,h))),open=min(1,(h+.7)/2.4);
    for(let j=-10;j<=12;j++)for(let i=-66;i<=78;i++){const d=((i-6)/(66*open))**2+(j/(10.4*sqrt(open)))**2,w=soft(i/13+P.own,j/4)*.5+.5;if(d+w*.34>1.08)continue;const e=heat**1.4*(1.15-d)-w*.36;put(back,TX+i,OY+2+j,e>.05?FIRE[clamp(floor(e*6.6),0,5)]:d>.74?STONE[j<0?1:3]:STONE[w>.62?1:0],last*(d>.86?.75:.95));}
    for(const c of P.cracks)seam(back,c,TX+4,OY+2,.22,28,h+.4,52,FIRE.slice(0,7),STONE[0],STONE[3],last);
    shine(TX+4,OY,78,.26*heat,1.5);
  }

  // ---- all the smoke
  const near=h>=0&&h<24?1-smooth(8,24,h):0,lit=near?(x,y)=>near*clamp(1.1-hypot((x-TX-16)*.8,(y-OY+42)*.95)/96):flying?(x,y)=>max(clamp(1.06-hypot(x-nx+76,(y-ny)*1.5)/64),a<5?clamp(1.15-hypot(x-RX+34,(y-RY)*1.4)/110)*(1-a/5):0):null;
  if(a>=0){
    const L=[],add=(p,x,y,b,o={})=>{const u=b/p.life;if(b>0&&u<1)L.push({x,y:min(OY-2,y),r:p.r*(.62+.5*sqrt(min(1,b/20))),flat:.9,spin:p.spin,turn:p.turn+p.spin*b*.045,key:p.key,gone:smooth(.34,1,u),a:.95-.15*u,...o});};
    for(const p of P.rear){const b=a+.6-p.at,e=slow(b,.16);add(p,RX-8-p.v*e,RY+p.y*e*.7-p.up*b,b);}
    for(const p of P.kick){const b=a+.6-p.at,e=slow(b,.16);add(p,MX+6+p.v*e,MY+p.y*e-p.up*b,b);}
    for(const p of P.trail){const b=a-p.b-1.2;if(b>0)add(p,nose(p.b)-66+p.v*slow(b,.09),sag(p.b)+p.off-p.up*b+sin(b*.11+p.key)*2.4*min(1,b/12)+b*b*.0012,b);}
    puffs(L.sort((p,q)=>p.y-q.y),{f:back,tones:SMOKE,low:OY+4,warm:lit});
  }
  if(h>=0){
    // the pressure: a low bank that is driven off, quickly at first, farther on the side the rocket was flying to
    const L=[],dust=(x,y,r,b,life,p,s)=>{const u=b/life;if(b>0&&u<1)L.push({x,y,r,flat:.74,spin:s,turn:p.turn+s*b*.06,key:p.key,gone:smooth(.3,1,u),a:.94,shade:-.02});};
    for(const p of P.sheet){const b=h-p.at,r=p.r*(.44+.62*(1-exp(-b/6)));dust(TX+p.s*(18+p.d*158*(1-exp(-b/7))),OY+5-r*.6-p.up*b,r,b,p.life,p,p.s);}
    for(const p of P.heavy){const T=(p.vy+sqrt(p.vy*p.vy+12*.95))/.95+p.late,b=h-T;for(const s of [-1,1])dust(TX+p.x+p.vx*(T-p.late)+s*(4+9*slow(b,.16)),OY+3-p.s*.6,p.s*(.55+.75*sqrt(clamp(b/20))),b,20,{turn:p.roll,key:p.key+s},s);}
    puffs(L.sort((p,q)=>p.y-q.y),{f:back,tones:STONE.slice(0,5),low:OY+9,warm:lit});
  }
  if(h>5){
    // the column comes late and leans on; the lumps in front of the target open first
    const L=[],over=[];for(const p of P.stem){const b=h-p.at,end=74+p.i*2.6,u=b/(end-p.at);if(b<=0||u>=1)continue;const grow=1-exp(-b/9),veil=p.i%6===1||p.i===16;(veil?over:L).push({x:TX+8+p.x*(.7+.42*grow)+p.lean*b,y:OY-p.y*(.5+.5*grow)-p.up*b*.8,r:p.r*(.4+.72*grow),spin:p.spin,turn:p.turn+p.spin*b*.04,key:p.key,gone:veil?smooth(17,40,h):smooth(.38,1,u),a:min(1,b/2.4)*mix(.96,.72,smooth(.35,.95,u)),shade:.01+.05*(p.i%3)});}
    const thin=[];for(const p of P.wisps){const b=h-p.at,u=b/p.life;if(b>0&&u<1)thin.push({x:TX+p.x+sin(b*.08+p.key)*6*u+b*.4,y:OY-p.y-p.up*b,r:p.r*(.5+.7*sqrt(u)),flat:1.2,spin:p.spin,turn:p.turn+p.spin*b*.06,key:p.key,gone:smooth(.15,1,u),a:.5});}
    if(thin.length)puffs(thin,{f:back,thick:2,tones:SOOT,low:OY+2});
    for(const [part,plane] of [[L,back],[over,front]])puffs(part.sort((p,q)=>p.y-q.y),{f:plane,tones:SOOT,low:OY+2,warm:lit});
  }

  // ---- fired: a hard flat flame out of the rear, a shorter one out of the mouth, each held for two frames and torn off its root
  if(a>=0&&a<6){
    const k=[0,.5,2.2,4.2,6,8][a],go=[.86,1.1,1.02,.86,.66,.5][a];
    for(const [x,y,d,l,w] of [[RX,RY,PI,128,17],[MX,MY,0,66,14]])for(const [b,m,v,key] of [[0,1,1,1],[.13,.74,.7,2],[-.15,.66,.7,3],[.3,.4,.5,4],[-.32,.36,.5,5]])lick(x,y,d+b+.03*sin(P.own+key),l*m*go,w*v*(1-a*.1),{heat:1.03-.12*a,bend:b*.6,key:key*7+P.own+(d?0:30),flow:t*1.3,root:smooth(1.6,6,a)*.9,rags:smooth(1,5,a)*.8,low:OY-2});
    pour(front,{cap:a<2?7:6});
    shine(RX-30,RY,74,.5-.08*a,1.5);shine(MX+18,MY,50,.46-.08*a);
  }
  for(const p of P.spit){const b=a+.4-p.at;if(a<0||b<=0||b>=p.life)continue;const at=s=>[(p.b?RX-10:MX+8)+p.vx*s,min(OY-1,(p.b?RY:MY)-p.vy*s+.3*s*s)],[x,y]=at(slow(b,.09)),[X,Y]=at(slow(max(0,b-1.2),.09)),u=b/p.life;trail(front,x,y,X,Y,1,v=>hot(6.6-u*3.6-v*2.4,1),u<.4?2:1);}

  // ---- the rocket
  if(flying){
    const v0=nose(a+.5)-nose(a-.5),lean=clamp(.06*cos(PI*a/9)*(1-a/20),-.06,.08),c=cos(lean),s=sin(lean),x=nx-29*c,y=ny,J=34+v0*1.9;
    // its jet: short while it crawls, long and torn when it has gathered speed; the white heart is only at the nozzle
    for(const [b,m,w,key] of [[0,1,6.4,1],[.07,.66,4.6,2],[-.08,.6,4.6,3]])lick(x-27*c,y-27*s,PI+b+lean,J*m,w*(1+min(.35,v0/60)),{heat:1.02,key:key*9+P.own,flow:t*2.1,rags:.32});pour(front,{cap:7});
    for(let j=-18;j<=18;j++)for(let i=-31;i<=30;i++){
      const u=i*c+j*s,d=j*c-i*s,tip=clamp((u-11)/18),b=tip>0?6.8*sqrt(max(0,1-tip*tip)):6.8;let p=0;
      const e=d/max(1,b),lv=e<-.72?3:e<-.3?5:e<.1?4:e<.5?3:e<.82?2:1;
      if(u>=-24&&u<=29&&abs(d)<=b){p=u>11||u>-19&&u<-14?PAINT[clamp(lv-1,0,4)]:STEEL[lv];if(abs(u+4)<.6||abs(u-10.6)<.6)p=STEEL[max(0,lv-3)];}
      else if(u>=-28&&u<-24&&abs(d)<=4.6+(-24-u)*.5)p=u<-27?hot(abs(d)<3?7:5):STEEL[d<-1?2:1];
      else{const o=abs(d)-6.4;if(o>=0&&o<9&&u>-29&&u<-15-o*.62){const edge=u>-16.6-o*.62;p=STEEL[d<0?(edge?5:o>6?4:3):(edge?3:1)];}}
      if(abs(d)<1.1&&u<-15&&u>-27)p=STEEL[u>-17?4:1];
      if(p)put(front,x+i,y+j,p);
    }
    // the air that is pushed together in front of it when it is fast
    if(v0>14)for(let i=-13;i<=13;i++){const v=i/13;if(soft(i/4+t*2,3)<-.3+.5*abs(v))continue;put(front,min(SKIN-3,nx+5-v*v*13),y+i,SMOKE[6],.8*(1-abs(v)*.6));}
    shine(x-40,y,58,.42,1.3);shine(x-30,OY-3,46,.15,2);
  }

  // ---- it strikes
  if(h>=0){
    // the fire: one torn mass behind the skin that is carried on by the flight, rises and cools; holes open in it from the middle
    if(h<23){
      const L=[];for(const p of P.petals){const b=h+.5-p.late;if(b<=0)continue;const on=cos(p.a),e=slow(b,.26),u=b/(16+4*on+p.r*.1),r=p.r*(.5+.74*(1-(1-min(1,b/3.6))**2))*(u>.5?max(0,1-(u-.5)*1.7):1);if(u>=1.08)continue;
        L.push({x:TX-4+on*p.v*e+b*(1.3+.5*on),y:min(OY-r*.34,BY+sin(p.a)*p.v*e*.92-b*b*.06-b*.6),r,heat:p.heat*COOL[min(COOL.length-1,h)],ux:on*.9+.2,uy:sin(p.a)*.9-.28,long:min(1,.74+.03*b),key:p.key,hole:.8*smooth(4,17,b)});}
      blaze(L,{low:OY+5,flow:t*2.4,cap:CAP[min(CAP.length-1,h)]});
    }
    if(h<7){
      // through the target and out of its back; and back along the way it came
      const k=[.62,1.06,1.16,1.12,1,.84,.66][h],off=[0,0,.12,.34,.55,.72,.86][h];
      for(const p of P.cone)lick(TX+8,BY,p.a,146*p.l*k,27*p.w*(1-.09*h),{heat:1.08-(h<2?.04:.125)*h,bend:p.a*.4-.06*h,key:p.key,flow:t*1.7,root:off,rags:smooth(1,6,h)*.85,low:OY+3});
      for(const p of P.recoil)lick(SKIN+4,BY,p.a,118*p.l*k,15*p.w*(1-.1*h),{heat:1.02-(h<2?.05:.13)*h,bend:(p.a-PI)*.5,key:p.key,flow:t*1.7,root:off,rags:smooth(1,5,h)*.9,low:OY+3});
      pour(front,{cap:[8,8,6,5,4,4,3][h]});
      // the touch itself: a hard flat disc across the flight, white for two frames
      if(h<4){const w=[13,13,8,5][h],l=[30,31,24,17][h];for(let j=-l;j<=l;j++)for(let i=-w;i<=w*1.7;i++){const e=hypot(i<0?i/w:i/(w*1.7),j/l)+.14*soft(j/4+P.own,i/5+h);if(e<.86&&BY+j<OY)put(front,SKIN+2+i+h*3,BY+j,hot((e<[.62,.5,.3,.3][h]?[8,8,6,5][h]:e<.7?[7,7,5,4][h]:[6,6,4,3][h])));}}
      // the floor is swept: two low sheets of pressed air, longer ahead
      for(const [s,l,w] of [[0,1,1],[PI,.56,.8]])spike(front,TX,OY-1,s,[12,32,62,92,116,132,142][h],l*[70,98,108,96,76,56,36][h],w*[7,7.4,5.8,4.2,3,2,1.2][h],{cool:[0,.6,1.4,2.2,3,3.6,4.2][h],heart:6,low:OY+5});
    }
    shine(TX+6,BY,136,h<2?.66:.56*exp(-(h-1)/3.4));shine(TX+40,BY,96,h<2?.44:.36*exp(-(h-1)/2.8));
    for(const p of P.sparks){const b=h+.5-p.late;if(b<=0||b>=p.life)continue;const at=s=>[TX+10+p.vx*s,min(OY-1,BY-p.vy*s+.42*s*s)],[x,y]=at(slow(b,.075)),[X,Y]=at(slow(max(0,b-1.5),.075)),u=b/p.life;trail(front,x,y,X,Y,1,v=>hot(7-u*4.6-v*2.4,1),u<.4?2:1);}
    for(const p of P.dirt){const b=h-p.late;if(b<=0||b>=p.life)continue;const [,y]=toss(p.vx,p.vy,2,.88,.3,b),k=min(1,(p.life-b)/9),X=TX+p.x+p.vx*slow(b,.09);put(front,X,OY-1-y,b<4?FIRE[5]:STONE[p.c],k);if(p.wide)put(front,X+1,OY-1-y,b<4?FIRE[3]:STONE[max(0,p.c-1)],k);}
    for(const p of P.stones){const b=h-p.late;if(b<=0||b>=p.life)continue;const [,y,m]=toss(p.vx,p.vy,3,.92,.28,b),x=p.vx*slow(b,.078);chunk(front,p.P,TX+p.x+x,OY-y-p.s*.55,p.s*min(1,(p.life-b)/9),p.turn*(m>1?22:min(b,24)),b<3?[FIRE[4],FIRE[2],STONE[1],STONE[3],STONE[4]]:STONE,{land:OY+3});}
    // plates of the hull: thin and bright, they flutter and lie flat
    for(const p of P.plates){const b=h-p.late;if(b<=0||b>=p.life)continue;const [,y,m]=toss(p.vx,p.vy,38,.72,.18,b),x=p.vx*slow(b,.078),cold=smooth(7,17,b),A=blend(dull(floor(3*smooth(4,14,b))),p.red?PAINT:HULL,cold);chunk(front,p.P,TX+4+x,OY-y-3,p.s*min(1,(p.life-b)/9),p.turn*(m>0?34:min(b,34)),b<3?[FIRE[3],FIRE[4],FIRE[5],FIRE[5]]:A,{rim:b<3?FIRE[6]:A[4],land:OY+3});}
    // the heavy ones leave late, hardly turn and stay where they fall
    for(const p of P.heavy){const b=h-p.late;if(b<=0||b>=p.life)continue;const T=(p.vy+sqrt(p.vy*p.vy+12*.95))/.95,[x,y]=toss(p.vx,p.vy,6,.95,.16,b);
      if(b<T)for(let i=1;i<6;i++){const [X,Y]=toss(p.vx,p.vy,6,.95,.16,max(0,b-i*1.1));if(b>i*1.1&&b<16)for(let d=0;d<3-(i>>1);d++)put(back,TX+p.x+X,OY-Y-p.s*.5+d,b<7?hot(4.4-i*.7):SMOKE[4-(i>>1)],1-i/7);}
      chunk(front,p.P,TX+p.x+x,OY-y-p.s*.55,p.s*min(1,(p.life-b)/12),p.turn*min(b,T+3),b<3.4?[FIRE[4],FIRE[2],GLOW[1],GLOW[2],GLOW[3]]:blend(dull(1+floor(2.4*smooth(3,10,b))),STONE,smooth(5,14,b)),{rim:blend([GLOW[b<7?3:2]],[STONE[4]],smooth(6,14,b))[0],land:OY+4});}
    // what burns on where it fell
    for(const p of P.brands){
      const T=(p.vy+sqrt(p.vy*p.vy+2*.72*34))/.72,b=h-T,vx=p.far/T;
      if(b<0){if(h<1)continue;const at=v=>[TX+vx*v,OY-34-p.vy*v+.36*v*v],[x,y]=at(h),[X,Y]=at(max(0,h-2.4));trail(front,x,y,X,Y,1,v=>hot(6.6-v*4,1),3);continue;}
      if(b>=p.life)continue;const u=b/p.life,k=(1-smooth(.62,1,u))*(b<3?.5+b/6:1),x=TX+p.far;for(let i=-4;i<=4;i++)put(front,x+i,OY-1+(abs(i)<3?1:0),STONE[0],1-smooth(.9,1,u));
      if(k>.08){flame(front,x,OY,p.h*k,p.w*(.5+.5*k),p.ph+t*.42,.9);shine(x,OY-5,21,.24*k);}
    }
    for(const p of P.embers){const b=h-p.at;if(b<=0||b>=p.life)continue;const u=b/p.life;if(sin(b*.8+p.ph)<-.45)continue;const x=TX+p.x+p.vx*b+sin(b*.17+p.ph)*6,y=OY-p.y-p.up*slow(b,.018);put(front,x,y,FIRE[u<.35?5:u<.65?3:1]);if(u<.5)put(front,x+1,y,FIRE[u<.3?3:1]);}
  }
  E.develop(40);
  return {back,front};
}

export const render=(n,seed=1)=>whole(halves(n,seed));
