// The second draft in style A of moves/meteor-call, measured against the drawing without the scene round the caster
// (../remake-64/meteor-call-cleared.js). The first one is ../remake-64/meteor-call-a.js; both stay as they are.
// Taken over from the first: the rock with flat faces, the slit, the curls along its way, the low smoke and the leaning column, the end.
// Changed is the blow. The first one opened as a round white mass for four frames. Now the rock is still there in frame 62 and drives
// into the floor, seventeen sharp rays leave that place, white is a small low heap for one frame, the fire is torn and hollow, and what
// the rock broke off flies: eight heavy lumps that turn slowly, come down and raise dust, twelve shards, dirt and sparks.
// Kept from them: the violet slit and its tilt, the way of the rock and its speed, the blow on frame 62, the hole with slabs on edge and
// broken rock in it, the wind that leans the smoke, the release of the target on frame 179; a hundred and ninety-three frames, once.
// Brought to the pieces of the design system (fire.flight, fire.contact, fire.cool, fire.camp, smoke.burst, smoke.ground):
// the rock keeps its flat faces and its glowing cracks while it turns; the fire round it is a skin and torn strands; what stays along its
// way are curls that come apart from the far end; the fire is dark red after the seventeenth frame of the blow; low smoke rolls out to
// both sides and a leaning column stands up after it. At the end the slabs sink back one by one.
// There is no approved piece of style A for rock or for the slit: they follow the common principles.
// `halves` gives what lies behind the figures and what lies before them; `render` puts the one over the other.
import {clamp,dice,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {ramp} from '../remake-2/quiet-ink.js';
import {FIRE,SMOKE,SOOT,easel,piece,slow,soft,split,toss,whole} from '../remake-64/style-a.js';
import {block,strokes} from './strike.js';

const W=760,H=480,LAST=193,OX=184,OY=424,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,PI}=Math,TAU=PI*2;
const ARC=ramp('#140a26 #2b1252 #481c88 #6b2cc0 #9a48ec #c684ff #ecc8ff #ffffff');
const ROCK=ramp('#17121b #2a2230 #43374a #665769 #927f8c');
const STONE=ramp('#1f1a2c #2f2843 #4a3f69 #6f6296 #a093be');
const LAMP=[255,122,28],RIFT=[132,40,255];
// frames: the rock comes, it strikes
const COME=42.9,HIT=61.5,TX=OX+340,FX=TX-224,FY=OY-284,UX=.633,UY=.774,FAR=346;
// how far along its way the rock is: it speeds up a little as it falls
const along=a=>{const u=a/(HIT-COME);return FAR*(.65*u+.35*u*u);};

const plan=keep(seed=>{
  const q=dice(seed,7351),z=dice(seed,9127),roll=o=>({key:q()*90,spin:q()<.5?-1:1,turn:q()*TAU,...o});
  const lump=()=>{const n=7+floor(q()*2);return Array.from({length:n},(_,i)=>[(i+q.in(-.28,.28))/n*TAU,q.in(.86,1.16)]);};
  return {
    rock:lump(),
    // what stays along its way: lumps of smoke of two sizes that touch each other, and rags of fire that go out in them
    haze:Array.from({length:22},(_,i)=>{const b=.4+i/22*17.6;return roll({b,side:q.in(-5,5),up:q.in(.05,.36),r:(i%3?q.in(9,13):q.in(14,18)),life:44+i*1.5+q.in(-3,3)});}),
    rags:Array.from({length:14},(_,i)=>({b:.7+i*1.28,side:q.in(-8,8),v:q.in(4,9),r:q.in(5,9),key:q()*60,life:q.in(9,15)})),
    drips:Array.from({length:10},(_,i)=>({b:1+i*1.7,vx:q.in(-1,7),vy:q.in(-3,5),life:q.in(9,18)})),
    press:Array.from({length:6},(_,i)=>roll({s:i&1?1:-1,v:q.in(4,11),r:q.in(10,15),life:q.in(20,30),at:q.in(-5,-1)})),
    slabs:Array.from({length:10},(_,i)=>{const s=i&1?1:-1,d=[.66,.72,.84,.8,1,1.08,.92,.96,1.18,1.2][i]*q.in(.96,1.04);return {x:s*d*74,z:[-4,5,2,-3,7,1,-5,8,3,4][i],w:[17,13,10,18,14,11,8,12,9,10][i]*q.in(.92,1.1),t:q.in(7,12),tip:s*q.in(.4,1.05),up:q.in(4,13),at:q.in(0,1.4),down:124+[0,7,3,16,10,20,5,25,13,29][i]};}),
    // the torn mass: a heart and unlike tongues, more and longer ones on the side it was falling to
    petals:Array.from({length:13},(_,i)=>{const a=[-1.5,-1.02,-2.02,-.62,-2.5,-.3,-1.26,-1.78,-.82,-2.86,-.08,-2.24,-.46][i]+q.in(-.09,.09);return {a,v:[15,19,12,17,9.5,15,21,14.5,20.5,8,11,13,20][i]*q.in(.9,1.1),r:[33,27,29,26,23,20,20,22,18,17,16,18,15][i]*q.in(.92,1.08),key:q()*60,heat:q.in(.95,1.1),late:q.in(0,.8)};}),
    skirt:Array.from({length:8},(_,i)=>({s:i&1?1:-1,v:q.in(7,17),r:q.in(10,16),key:q()*60,at:.8+i*.3})),
    roll:Array.from({length:14},(_,i)=>roll({s:i%5<3?1:-1,spin:i%5<3?1:-1,v:[7,13,18,9,14,22,11,16,6,17,4,20,12,10][i]*q.in(.9,1.1),r:[26,21,15,24,18,12,20,17,28,14,22,13,16,19][i]*q.in(.92,1.08),life:q.in(46,70),at:q.in(0,2.6),up:q.in(.04,.3)})),
    stem:Array.from({length:17},(_,i)=>roll({i,x:[-4,-28,30,10,-20,40,-38,18,-10,34,2,-26,22,48,-6,14,-16][i]+q.in(-4,4),y:[34,26,30,58,54,54,14,86,82,88,112,104,118,18,138,142,20][i],r:[36,27,28,34,28,24,20,31,26,22,28,19,20,18,21,16,23][i]*q.in(.93,1.07),at:4.5+i*.9+q.in(0,1),up:q.in(.42,.9),lean:q.in(.2,.62)})),
    wisps:Array.from({length:8},(_,i)=>roll({at:52+i*6.6,x:q.in(-20,26),y:q.in(16,64),r:q.in(8,13),life:q.in(26,31),up:q.in(.8,1.4)})),
    stones:Array.from({length:18},(_,i)=>{const s=i<6?q.in(7.4,10.4):q.in(2.6,5);return {vx:(i%3?1:-1)*q.in(1.5,i<6?7:12),vy:q.in(9,21)*(i<6?.8:1),x:q.in(-22,22),s,P:piece(q,q.in(1,1.4),q.in(.7,1)),turn:q.in(.1,.34)*(q()<.5?-1:1),life:q.in(86,118),hot:i%3===1};}),
    grit:Array.from({length:30},()=>{const u=q.in(-1,1.2),v=q.in(8,24)*(1-.35*abs(u));return {vx:sin(u*.8)*v+1,vy:cos(u*.8)*v,x:u*26,life:q.in(44,96),c:floor(q.in(2,5)),wide:q()<.4};}),
    sparks:Array.from({length:26},()=>{const a=PI/2-.24+q.in(-1.35,1.35),v=q.in(13,33);return {vx:cos(a)*v,vy:sin(a)*v,life:q.in(9,24)};}),
    brands:Array.from({length:6},(_,i)=>({far:[-152,86,-88,158,206,-46][i]*q.in(.9,1.1),vy:q.in(10,16),life:[96,78,112,88,70,104][i],h:q.in(18,30),w:q.in(4.6,7),ph:q()*9})),
    lumps:[[-22,5,13],[7,8,17],[29,4,11],[44,8,7.5],[-40,7,8]].map(([x,y,r],i)=>({x:x+q.in(-3,3),y,r:r*q.in(.92,1.08),C:lump(),a:q()*TAU,at:q.in(0,2),down:134+i*9})),
    embers:Array.from({length:16},(_,i)=>({x:q.in(-54,64),y:q.in(4,60),up:q.in(.8,2.6),vx:q.in(-.4,1.4),at:6+i*3.6,life:q.in(30,56),ph:q()*9})),
    // What is new here is drawn from a stream of its own, so that smoke, slabs and small fires lie where they lay.
    // Spikes over the half circle; the way the fall is thrown back, up and on, has the longest ones.
    spikes:Array.from({length:17},(_,i)=>{const a=PI+(i+.5+z.in(-.3,.3))/17*PI;return {a,l:[.72,1,.6,.86,.52,1,.68,1.06,.6,.94,1.12,.7,1.1,.62,.98,.66,.9][i]*z.in(.92,1.08)*96*(1+.4*cos(a+.885)),w:[8,10,7,9,6.5,10,7,11,8,10,12,8,11,7,10,7.5,9][i]*z.in(.9,1.1),late:z.in(0,.5),back:i%3===1};}),
    heavy:Array.from({length:8},(_,i)=>{const s=[13,8.4,11,7.6,9.8,12.6,8,9.2][i]*z.in(.95,1.05);return {vx:[7.8,-6.4,3.6,12.4,-10,-4.4,6.2,-2.6][i]*z.in(.9,1.1),vy:[12.6,9.6,20.4,8.2,13.4,14.8,17.2,21][i]*z.in(.94,1.06),x:[14,-18,6,24,-26,-2,20,-10][i],late:[0,.7,1.1,.2,.4,1.5,.9,.3][i],s,P:block(z),turn:z.in(.08,.2)*(z()<.5?-1:1),life:z.in(108,126),key:z()*90,roll:z()*TAU};}),
    shards:Array.from({length:12},(_,i)=>({vx:(i%4?1:-1)*z.in(2,13),vy:z.in(8,20),x:z.in(-20,24),s:z.in(3,5.6),P:piece(z,z.in(1.1,1.6),z.in(.55,.85)),turn:z.in(.14,.4)*(z()<.5?-1:1),life:z.in(80,112)})),
    dirt:Array.from({length:38},()=>{const u=z.in(-1,1.25),v=z.in(9,25)*(1-.32*abs(u));return {vx:sin(u*.85)*v+1.4,vy:cos(u*.85)*v,x:u*24,life:z.in(40,92),c:floor(z.in(1,5)),wide:z()<.45};}),
    flash:Array.from({length:20},()=>{const a=PI/2-.42+z.in(-1.2,1.2),v=z.in(16,36);return {vx:cos(a)*v,vy:sin(a)*v,life:z.in(8,20)};}),
    cracks:Array.from({length:8},(_,i)=>split(q,(i+q.in(.25,.75))/8*TAU,[118,76,98,64,110,72,90,60][i]*q.in(.94,1.06),.5)),
  };
});

export function halves(n,seed=1){
  const t=floor(n),{back,front,put,halo,develop,trail,poly,curls,comet,blaze,flame,chunk,seam,glint}=easel(W,H),{spike}=strokes({put});
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),g=t+.1,a=g-COME,h=g-HIT,hot=(e,lo=0)=>FIRE[clamp(round(e),lo,8)],shine=(x,y,r,p,wide=1)=>halo(LAMP,x,y,r,p,wide);
  const head=clamp(a,0,HIT-COME),S=along(head),MX=FX+UX*S,MY=FY+UY*S;

  // ---- the slit in the air that the rock comes through: a dark leaf with one hard edge, open for sixteen frames
  if(a>-3&&a<13){
    const o=a<0?smooth(-3,0,a):1-smooth(4,13,a),R=34*o,r=11*o,at=(p,s)=>[FX-p*UY+s*UX,FY+p*UX+s*UY];
    if(R>2){
      if(a<9)for(let j=-r;j<=r;j+=.7)for(let i=-R;i<=R;i+=.7){const d=(i/R)**2+(j/r)**2;if(d<.86){const [x,y]=at(i,j);put(back,x,y,ARC[d<.3?0:d<.62?1:2]);}}
      for(let i=0;i<R*14;i++){const A=i/(R*14)*TAU,s=sin(A),wide=1.2+2.2*o*(1-abs(cos(A))*.75);if(a>5&&soft(cos(A)*3,s*3+4)<(a-5)/6-1)continue;for(let d=0;d<wide;d+=.7){const [x,y]=at(cos(A)*(R-d*.5),s*(r-d));put(s<0?back:front,x,y,ARC[clamp(round(6.6-d*1.6),2,7)]);}}
      if(a<3)glint(front,FX,FY,20*o,ARC[7],ARC[5]);
    }
    halo(RIFT,FX,FY,50,.36*o);
  }

  // ---- smoke: along its way, along the floor, and the column over the hole
  const near=h>0&&h<26?(1-smooth(10,26,h)):0,lit=near?(x,y)=>near*clamp(1.12-hypot((x-TX-6)*.9,(y-OY+38)*.95)/92):a>0&&h<0?(x,y)=>clamp(1.02-hypot(x-MX,y-MY)/62):null;
  {
    const L=[];if(a>0)for(const p of P.haze){const b=a-p.b-1.6,u=b/p.life;if(b<=0||u>=1)continue;const d=along(p.b);L.push({x:FX+UX*d-UY*p.side+sin(b*.05+p.key)*4*u+b*.12,y:FY+UY*d+UX*p.side-p.up*b,r:p.r*(.5+.62*sqrt(min(1,b/22))),flat:.92,spin:p.spin,turn:p.turn+p.spin*b*.045,key:p.key,gone:smooth(.34,1,u),a:.82-.24*u});}
    curls(L,{tones:SOOT,low:OY-1,warm:lit});
  }
  {
    const L=[];
    for(const p of P.press){const b=h-p.at,u=b/p.life;if(b>0&&u<1){const r=p.r*(.45+.65*sqrt(u));L.push({x:TX+p.s*(16+p.v*slow(b,.1)),y:OY+3-r*.6,r,flat:.72,spin:p.s,turn:p.turn+p.s*b*.08,key:p.key,gone:smooth(.35,1,u),a:.84});}}
    if(h>0)for(const p of P.roll){const b=h-p.at,u=b/p.life;if(b<=0||u>=1)continue;const r=p.r*(.46+.6*(1-exp(-b/7)));L.push({x:TX+p.s*(20+p.v*slow(b,.095)),y:OY+7-r*.62-p.up*b,r,flat:.78,spin:p.s,turn:p.turn+p.s*b*.05,key:p.key,gone:smooth(.4,1,u),a:.94,shade:-.02});}
    // a heavy piece throws up a little dust where it comes down
    if(h>0)for(const p of P.heavy){const T=(p.vy+sqrt(p.vy*p.vy+6*.95))/.95+p.late,b=h-T,u=b/20;if(b>0&&u<1)for(const s of [-1,1]){const r=p.s*(.5+.75*sqrt(u));L.push({x:TX+p.x+p.vx*(T-p.late)+s*(4+9*slow(b,.16)),y:OY+4-r*.6,r,flat:.7,spin:s,turn:p.roll+s*b*.1,key:p.key+s,gone:smooth(.2,1,u),a:.8});}}
    curls(L.sort((p,q)=>p.y-q.y),{low:OY+9,warm:lit});
  }
  if(h>0){
    const L=[],over=[];for(const p of P.stem){const b=h-p.at,end=66+p.i*2.1,u=b/(end-p.at);if(b<=0||u>=1)continue;const grow=1-exp(-b/8),near=p.i%5===1||p.i===16;(near?over:L).push({x:TX+p.x*(.7+.44*grow)+p.lean*b,y:OY-p.y*(.55+.45*grow)-p.up*b*.8,r:p.r*(.42+.7*grow),spin:p.spin,turn:p.turn+p.spin*b*.042,key:p.key,gone:near?smooth(18,42,h):smooth(.4,1,u),a:min(1,b/2.4)*mix(.95,.68,smooth(.35,.95,u)),shade:.01+.05*(p.i%3)});}
    for(const p of P.wisps){const b=h-p.at,u=b/p.life;if(b>0&&u<1)L.push({x:TX+p.x+sin(b*.08+p.key)*6*u+b*.34,y:OY-p.y-p.up*b,r:p.r*(.5+.7*sqrt(u)),flat:1.2,spin:p.spin,turn:p.turn+p.spin*b*.06,key:p.key,gone:smooth(.15,1,u),a:.42});}
    for(const [part,plane] of [[L,back],[over,front]])curls(part.sort((p,q)=>p.y-q.y),{f:plane,tones:SOOT,low:OY+2,warm:lit});
  }

  // ---- the hole it makes: it glows from the middle, cools, and at the end closes from its rim
  if(h>0){
    const heat=clamp(1-h/78),open=min(1,(h+.6)/2.2)*(1-.86*smooth(142,186,g)),last=1-smooth(172,188,g);
    for(let j=-13;j<=14;j++)for(let i=-76;i<=76;i++){const d=(i/(72*open))**2+(j/(12.4*sqrt(open)))**2,w=soft(i/14+3,j/4+7)*.5+.5;if(d+w*.32>1.08)continue;const e=heat**1.35*(1.2-d)-w*.36;put(back,TX+i,OY+2+j,e>.05?FIRE[clamp(floor(e*7),0,6)]:d>.72?STONE[j<0?0:2]:ROCK[w>.62?1:0],last*(d>.9?.8:.96));}
    for(const c of P.cracks)seam(back,c,TX,OY+2,.24,30,h,60,FIRE.slice(0,7),STONE[0],STONE[3],1-smooth(150,184,g));
    shine(TX,OY-2,84,.3*heat,1.5);
  }
  // slabs of the floor on edge round it: a pale upper edge, a flat face and a dark foot
  if(h>0)for(const p of P.slabs){
    const b=h-p.at+.7,gone=smooth(p.down,p.down+20,g);if(b<=0||gone>=1)continue;
    const u=min(1,b/3.4),e=u*(2-u),r=p.tip*(e+exp(-max(0,b-3.4)/4)*cos(b*.9)*.18),x=TX+p.x*(.72+.28*e),y=OY+p.z-p.up*e-abs(sin(p.tip))*p.w*.7*e+gone*(p.w+p.t+8),X=cos(r)*p.w,Y=sin(r)*p.w,T=p.t,foot=OY+p.z+7,f=p.z<0?back:front;
    poly(f,[[x-X,y-Y],[x+X,y+Y],[x+X*.84-Y*.34,y+Y+T],[x-X*.78-Y*.34,y-Y+T+2]],(i,j)=>{if(j>foot)return 0;const d=(j+.5-y)*cos(r)-(i+.5-x)*sin(r),v=(i+.5-x)*cos(r)+(j+.5-y)*sin(r);if(h<20&&abs(i-TX)<abs(x-TX)&&d>2&&soft(i/5+p.w,j/4)>.1+h*.03)return FIRE[clamp(4-floor(h/6),0,4)];return d<1.5?STONE[4]:d<3.4?STONE[3]:j>foot-2?STONE[0]:STONE[v*(p.x<0?1:-1)>p.w*.24?1:2];});
  }

  // A broken lump: flat faces round a crown that is not in the middle; each face keeps one tone for the way it looks. `heat` lights the
  // cracks between them; with `lead` the faces that look along the fall glow.
  const boulder=(f,x,y,r,turn,C,heat,lead=false,clip=OY+10)=>{
    const N=C.length,A=C.map(([b,l])=>[x+cos(b+turn)*l*r,y+sin(b+turn)*l*r]),K=C.map(([b,l],i)=>[x-r*.1+cos(b+turn)*r*(.4+.14*(i%3)),y-r*.14+sin(b+turn)*r*(.38+.12*((i+1)%3))]),cut=c=>(i,j)=>j>clip?0:c;
    for(let i=0;i<N;i++){const k=(i+1)%N,mx=(A[i][0]+A[k][0])/2-x,my=(A[i][1]+A[k][1])/2-y,l=hypot(mx,my)||1,light=(-.5*mx-.86*my)/l,to=(mx*UX+my*UY)/l;poly(f,[A[i],A[k],K[k],K[i]],cut(lead&&to>.1?FIRE[to>.8?7:to>.5?6:4]:ROCK[clamp(round(1.7+light*1.9),0,4)]));}
    poly(f,K,cut(ROCK[lead?1:3]));
    if(heat>.06){const q=lead?6.4:4.6,c=FIRE[clamp(round(heat*q),0,6)],d=FIRE[clamp(round(heat*q)-2,0,6)],m=[x-r*.06,y-r*.06];for(let i=0;i<N;i++){const k=(i+1)%N;if(i%3===0)trail(f,K[i][0],min(clip,K[i][1]),K[k][0],min(clip,K[k][1]),1,()=>d);if(i%3===1||i===5)trail(f,m[0],min(clip,m[1]),K[i][0],min(clip,K[i][1]),1,()=>c);if(i%3===0)trail(f,K[i][0],min(clip,K[i][1]),mix(K[i][0],A[i][0],.8),min(clip,mix(K[i][1],A[i][1],.8)),1,()=>d);}}
    if(!lead)for(let i=0;i<N;i++){const k=(i+1)%N,my=(A[i][1]+A[k][1])/2-y,mx=(A[i][0]+A[k][0])/2-x;if(-.5*mx-.86*my>r*.3)trail(f,A[i][0],min(clip,A[i][1]),A[k][0],min(clip,A[k][1]),1,()=>ROCK[4]);}
  };
  if(h>0)for(const p of P.lumps){const b=h-p.at,gone=smooth(p.down,p.down+18,g);if(b<=0||gone>=1)continue;const jump=b<9?abs(sin(b*.7))*9*exp(-b/3.2):0;boulder(p.y<3?back:front,TX+p.x*min(1,.4+b*.2),OY+p.y-p.r*.55-jump+gone*p.r*1.9,p.r,p.a+min(b,9)*.12,p.C,clamp(1.1-h/82),false,OY+p.y+3);}

  // ---- the rock on its way: a skin of fire, strands behind it, none of them longer than its way out of the slit
  if(a>0&&h<0){
    const x=MX,y=MY;comet(front,x-UX*2,y-UY*2,20.5,min(116,S+12),-UX,-UY,g*11,false);
    boulder(front,x+UX*1.5,y+UY*1.5,16.5,g*.23,P.rock,1,true,H);
    // the pressed air ahead of it: one thin bow
    for(let i=-26;i<=26;i++){const v=i/26,s=25-v*v*22;if(soft(i/6+g*2,3)<-.45+.5*abs(v))continue;for(let d=0;d<(1-abs(v))*2.2;d++)put(front,x+UX*(s-d)-UY*i,y+UY*(s-d)+UX*i,FIRE[d?5:7]);}
    shine(x+3,y+3,56,.52);shine(x-UX*34,y-UY*34,44,.28);
    const k=smooth(8,18,a);shine(TX,OY,54*k+8,.34*k*k,1.7);
  }
  if(a>0){
    const L=[];for(const p of P.rags){const b=a-p.b-.6,u=b/p.life;if(b<=0||u>=1)continue;const d=along(p.b)-14+p.v*slow(b,.16);if(d<4)continue;L.push({x:FX+UX*d-UY*p.side,y:FY+UY*d+UX*p.side-b*b*.02,r:p.r*(1.05-.5*u),heat:.74-.7*u,ux:-UX,uy:-UY,long:1.2,key:p.key});}
    blaze(L,{flow:t*2});
    for(const p of P.drips){const b=a-p.b,u=b/p.life;if(b<=0||u>=1)continue;const d=along(p.b),at=s=>[FX+UX*d+p.vx*s,min(OY-1,FY+UY*d+p.vy*s+.16*s*s)],[x,y]=at(b),[X,Y]=at(max(0,b-1.5));trail(front,x,y,X,Y,1,v=>hot(6.6-u*5-v*2.4),u<.4?2:1);}
  }

  // ---- it strikes
  if(h>0){
    // stones first: they come out from under the fire
    for(const p of [...P.stones,...P.shards]){if(h>=p.life)continue;const at=b=>toss(p.vx,p.vy,3,.9,.26,b),[x,y,z]=at(h),s=p.s*(z>1?1-smooth(.74,1,h/p.life):1),X=TX+p.x+x;if(s<.8||X<14||X>W-14)continue;
      if(p.hot&&y>2&&h>1&&h<30)for(let i=1;i<=16;i++){const [u,v]=at(max(0,h-i*.22)),w=p.s*.42*(1-i/17);for(let d=-w;d<=w;d++)put(front,TX+p.x+u+d*.6,OY-v-p.s*.4+d*.6,hot(5.4-i*.34-h*.06));}
      chunk(front,p.P,X,OY-y-s*.4,s,p.turn*(z>1?min(h,34):h),h<(p.hot?16:4)?[FIRE[0],FIRE[1],FIRE[2],FIRE[4],FIRE[5]]:STONE,{rim:h<(p.hot?20:7)?FIRE[6]:STONE[4],land:OY+2});}
    if(h>1)for(const p of [...P.grit,...P.dirt]){if(h>=p.life)continue;const [x,y]=toss(p.vx,p.vy,0,.86,.3,h);put(front,TX+p.x+x,OY-1-y,h<6?FIRE[5]:STONE[p.c]);if(p.wide)put(front,TX+p.x+x+1,OY-1-y,h<6?FIRE[3]:STONE[p.c-1]);}
    for(const p of [...P.sparks,...P.flash]){if(h>=p.life)continue;const at=b=>{const s=slow(b,.07);return [TX+p.vx*s,min(OY-1,OY-10-p.vy*s+.44*s*s)];},[x,y]=at(h),[X,Y]=at(max(0,h-1.5)),u=h/p.life;trail(front,x,y,X,Y,1,v=>hot(7.4-u*6-v*2.6),u<.45?3:1);}
    // one ring of dust, only as long as the push lasts
    if(h<11){const u=h/11,r=30+156*(1-(1-u)**2.3),w=8*(1-u)**1.2+1;for(let i=0;i<r*7;i++){const A=i/(r*7)*TAU,c=cos(A),z=sin(A);if(soft(c*2.6+3,z*2.6)<u*1.8-1.2)continue;for(let d=0;d<w;d++)put(z<0?back:front,TX+c*(r-d*.9),OY+2+z*(r-d*.9)*.2-(z<0?0:d*.4),h<3?hot(6.4-d*.8):STONE[clamp(round(4-d*.6-u),1,4)]);}}
    // small fires where burning pieces came down; lower, redder and out one after another
    for(const p of P.brands){if(h>=p.life)continue;const T=(p.vy+sqrt(p.vy*p.vy+.72*28))/.72,vx=p.far/T,at=b=>toss(vx,p.vy,14,.72,0,max(0,b)),[x,y,z]=at(h),u=h/p.life,X=TX+(z?p.far:x),Y=OY-y;if(X<16||X>W-16)continue;
      if(z<1&&y>1)for(let i=0;i<=26;i++){const v=i/26,[x1,y1]=at(h-v*2.8),r=4*(1-v)+.5;for(let j=-ceil(r);j<=ceil(r);j++)for(let m=-ceil(r);m<=ceil(r);m++)if(m*m+j*j<=r*r)put(front,TX+x1+m,OY-y1+j,hot(6.8-v*6-hypot(m,j)/r*1.6));}
      else{const k=(1-smooth(.4,1,u))*min(1,(h-T)/6),w=p.w*(.45+.55*k);for(let i=-w*1.4;i<=w*1.4;i++)put(front,X+i,OY-1,abs(i)<w*.7&&k>.2?FIRE[1]:ROCK[1],min(1,(1-u)*4));if(k>.06){flame(front,X,OY-2,p.h*k*(.8+.32*soft(t*.4,p.ph)),w,p.ph+t*.38,.35+.62*k);if(k>.3)shine(X,OY-8,19,.3*k);}}}
    // The blow itself. The rock is still there, pressed into the floor and split by its own cracks; light is thrown out past it in
    // spikes that let go of their root after two frames. White is only the foot of it.
    const f=t-62;

    if(f<7)for(const back_ of [true,false])for(const p of P.spikes){if(p.back!==back_)continue;const b=f-p.late;
      const to=p.l*[.6,1,1.12,1.18,1.2,1.2,1.18][f],from=p.l*[.1,.14,.36,.58,.76,.88,.97][f]*(1+p.late*.2);
      spike(f<2&&!back_?front:f<2?back:front,TX+2,OY-7,p.a,from,to,p.w*[1,.92,.66,.44,.3,.2,.14][f],{cool:(back_?1:0)+[0,0,.4,1,1.8,2.6,3.4][f],heart:f<2&&!back_?7:6,low:OY+3});}
    if(f<1)boulder(front,TX-4,OY-14,18.5,1.9,P.rock,1,true,OY+4);
    if(f<3){const R=[30,25,15][f],T=[13,10,5][f];for(let j=-T;j<=5;j++)for(let i=-R*1.3;i<=R*1.5;i++){const d=(i/(i<0?R*1.3:R*1.5))**2+(j/(j<0?T:6))**2+.3*soft(i/6+f*4,j/3.4);if(d<1)put(front,TX+2+i,OY-1+j,FIRE[d<[.26,.2,0][f]?8:d<.5?7:d<.74?6:d<.9?4:2]);}}
    // the fire that comes up after it: a low torn heart and unlike tongues that lean on with the fall; hollow early
    if(h>1&&h<21){
      const L=[],open=smooth(4,15,h),cool=.84-(h-1)*.031;
      for(const p of P.petals){const b=h-1-p.late*.6;if(b<=0)continue;const e=slow(b,.22),k=.46+.3*(1-exp(-b/2.4));L.push({x:TX+cos(p.a)*p.v*e*1.08+h*.8,y:min(OY-p.r*.24,OY-10+sin(p.a)*p.v*e*.82-h*.5-h*h*.03),r:p.r*k*(1-.36*smooth(9,21,h)),heat:cool*p.heat,ux:cos(p.a)*.8+.3,uy:sin(p.a)-.25-h*.03,long:.95,key:p.key+floor(h/3)*.17,hole:open*(p.v<13?.95:.6)});}
      for(const p of P.skirt){const b=h-p.at-.6,u=b/16;if(b>0&&u<1)L.push({x:TX+p.s*(26+p.v*slow(b,.17)),y:OY-p.r*.34,r:p.r*.86*(1-.4*u),heat:.76-.7*u,ux:p.s*.8,uy:-.6,long:.9,key:p.key,hole:smooth(.3,1,u)*.7});}
      blaze(L,{low:OY+5,flow:t*3,cap:.79-(h-1)*.034});
    }
    // the heavy pieces come out in front of the fire: dark faces, a glowing edge on the side of it that dies away while they fly
    for(const p of P.heavy){if(h>=p.life||h<1+p.late*.6)continue;const at=b=>toss(p.vx,p.vy,3,.95,.2,max(0,b-p.late)),[x,y,n1]=at(h),s=p.s*(n1>1?1-smooth(.82,1,h/p.life):1),X=TX+p.x+x;if(s<.8||X<16||X>W-16)continue;
      // the fire it drags along, one plain tapering streak
      if(y>4&&h<15&&n1<1)for(let i=0;i<=70;i++){const e=i/70,[u,v]=at(h-e*2.6),w=p.s*.42*(1-e)*(1-h/19);if(w>.4)for(let d=-w;d<=w;d+=.5)put(front,TX+p.x+u-d*.7,OY-v-p.s*.5-d*.7,hot(5.2-e*3.2-abs(d)/w*1.3-h*.18));}
      chunk(front,p.P,X,OY-y-s*.5,s,p.turn*(n1>1?min(h,40):h),h<3?[FIRE[0],FIRE[1],FIRE[2],FIRE[3],FIRE[5]]:ROCK,{rim:h<22?FIRE[clamp(round(6.4-h*.22),2,6)]:STONE[4],land:OY+3});}
    for(const p of P.embers){const b=h-p.at,u=b/p.life;if(b<=0||u>=1)continue;const x=TX+p.x+p.vx*b+sin(b*.13+p.ph)*5,y=OY-p.y-p.up*slow(b,.018),c=u<.3?5:u<.6?3:1;put(front,x,y,FIRE[c]);put(front,x+1,y,FIRE[max(0,c-1)]);if(u<.3)put(front,x,y+1,FIRE[c-2]);}
    shine(TX+6,OY-24,h<1?86:104,h<2?.52:.52*exp(-(h-1)/6));
  }
  develop();
  return {back,front};
}

export function render(n,seed=1){return whole(halves(n,seed));}
