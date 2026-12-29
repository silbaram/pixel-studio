// moves/sword-combo, the second draft in style A. In the first one (../remake-67/sword-combo-a.js, unchanged) a bow of light left the
// sword and flew to the target, and that read as a shot. Here nothing leaves the sword. The first two strokes are the face the blade
// itself has swept since the pose before: it hangs on the whole length of the blade where the blade was and where it is now, and
// reaches through the target in between. The last stroke is the great one: the floor opens and fire comes up out of it, one tongue
// after another, the tallest under the target.
// The frames of the hits (F2, F17, F20, F42), the floor, the dust and the stones are those of the first draft.
import {clamp,dice,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {ramp} from '../remake-2/quiet-ink.js';
import {easel,piece,slow,soft,toss,whole,FIRE,SMOKE} from '../remake-64/style-a.js';
import {block,strokes} from '../remake-65/strike.js';
import {edges,swing,STEEL} from '../remake-67/edge.js';

const W=528,H=300,LAST=90,OX=144,OY=260,{sin,cos,floor,ceil,round,min,max,abs,hypot,exp,PI}=Math,TAU=PI*2;
const ROSE=ramp('#2a0c36 #5c1450 #a81f58 #e83d6e #ff83a0 #ffcdd9 #ffffff');
const STONE=ramp('#201e32 #302c45 #4a4163 #6e6681 #9a90ab');
const BLUE=[30,96,200],PINK=[190,30,84],LAMP=[255,112,16];
// frames: the raised blade, the swing and the floor
const C=31.2,OVER=37.2,FLOOR=41.25,FX=OX+116,TX=OX+236;
const heave=swing([[0,OX+34,OY-84,-2.45],[.4,OX+60,OY-88,-1.45],[.72,OX+76,OY-68,-.45],[1,OX+74,OY-42,.72]],14,u=>57+30*sin(PI*min(1,u*1.12))**.8);

// The way of a cut: a smooth line through its points, measured in cells; `at(s)` gives a place on it and the way it goes there.
const course=K=>{
  const P=[],p=i=>K[clamp(i,0,K.length-1)];
  for(let i=0;i<K.length-1;i++)for(let j=0;j<24;j++){const u=j/24,[a,b,c,d]=[p(i-1),p(i),p(i+1),p(i+2)],f=n=>.5*(2*b[n]+(c[n]-a[n])*u+(2*a[n]-5*b[n]+4*c[n]-d[n])*u*u+(3*b[n]-a[n]-3*c[n]+d[n])*u**3);P.push([f(0),f(1)]);}
  P.push(K.at(-1));const D=[0];for(let i=1;i<P.length;i++)D.push(D[i-1]+hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
  const long=D.at(-1);let k=0;
  return {long,at:s=>{const d=clamp(s)*long;if(D[k]>d)k=0;while(k<D.length-2&&D[k+1]<d)k++;const u=(d-D[k])/(D[k+1]-D[k]),[a,b]=P[k],[c,e]=P[k+1],l=hypot(c-a,e-b)||1;return [mix(a,c,u),mix(b,e,u),(c-a)/l,(e-b)/l];}};
};
const way=K=>course(K.map(([x,y])=>[OX+x,OY+y]));
// The three strokes through the air: the frame of the hit, its colours, its weight, where the target is cut, and the way of the edge.
// For the first two `hand` is the way of the near end of what is seen of the blade, a third of its length from the fist: both ways
// begin on the blade as it is held up and end on the blade as it is held low, so the two poses of the sword are the two ends of the
// stroke. `lift` is the same for the swing from behind his back up to the raised blade, before the hit. The third comes up from the
// floor: the side its hollow lies on, how thick, how far it has come from two frames before the hit on.
const CUTS=[
  {hit:2,ink:STEEL,lamp:BLUE,mass:.8,through:[OX+222,OY-60],
    way:way([[37,-131],[92,-150],[164,-132],[218,-92],[229,-50],[194,-20],[142,-8],[92,-10]]),
    hand:way([[31,-92],[76,-110],[124,-104],[162,-80],[164,-54],[132,-36],[94,-32],[60,-34]]),
    lift:{way:way([[-80,-97],[-50,-126],[-8,-138],[37,-131]]),hand:way([[-46,-79],[-22,-96],[4,-101],[31,-92]])}},
  {hit:17,next:1,ink:ROSE,lamp:PINK,mass:1,through:[OX+222,OY-60],
    way:way([[57,-131],[104,-142],[162,-112],[222,-60],[243,-33],[220,-14],[172,-7],[118,-8]]),
    hand:way([[51,-92],[88,-101],[126,-80],[166,-50],[176,-38],[156,-30],[122,-29],[86,-32]]),
    lift:{way:way([[-58,-97],[-30,-126],[12,-138],[57,-131]]),hand:way([[-24,-79],[-2,-96],[24,-101],[51,-92]])}},
  {hit:20,ink:ROSE,lamp:PINK,side:-1,fat:25,mass:1.35,go:[0,.42,1],through:[OX+222,OY-60],
    way:course([[34,-22],[96,-4],[160,-16],[222,-60],[268,-122],[284,-166]].map(([x,y])=>[OX+x,OY+y]))},
];
for(const c of CUTS){let m=1e9;for(let s=0;s<=1;s+=.004){const [x,y,p,q]=c.way.at(s),d=hypot(x-c.through[0],y-c.through[1]);if(d<m){m=d;c.s=s;c.a=Math.atan2(q,p);}}}
// where fire comes out of the floor: how far along the crack, when, how high and how broad
const VENTS=[[16,.1,58,8],[40,.45,76,9],[64,.8,72,9],[90,1.1,104,11],[122,.7,186,17]];

const plan=keep(seed=>{
  const q=dice(seed,681),crack=(way,long,fork)=>{
    const L=[];let x=0,y=0;while(x<long){const s=q.in(8,19),X=x+s,Y=clamp(y+q.in(-5.5,6.5),-3,12);L.push([way*x,y,way*X,Y,x,X,1]);
      if(x>8&&q()<fork){const a=q.in(8,22),b=q.in(5,13)*(q()<.75?1:-.7);L.push([way*X,Y,way*(X+a),Y+b,X,X+a,.5]);}x=X;y=Y;}
    return {L,long:x};
  };
  return {
    // slivers off the edge, along its whole way, each let go where the edge has just been: for the first two that is on the frame of the hit
    chips:CUTS.flatMap((c,i)=>Array.from({length:[12,14,20][i]},()=>{const s=q.in(.25,1),[x,y,p,r]=c.way.at(s),v=q.in(2.4,8);return {i,x,y,vx:p*v+q.in(-1,1),vy:r*v+q.in(-1.4,.6),life:q.in(6,13),at:i<2?c.hit-.2+s*.3:c.hit-1.8+s*1.8};})),
    // what flies out of the target on its far side, along the cut
    spray:CUTS.flatMap((c,i)=>Array.from({length:[9,11,22][i]},()=>{const a=c.a+q.in(-.55,.55)*q(),v=q.in(6,19)*c.mass;return {i,vx:cos(a)*v,vy:-sin(a)*v+1.2,life:q.in(5,13),at:q.in(0,1)};})),
    scuff:[1.8,16.8,20.1].flatMap((at,j)=>Array.from({length:[4,5,6][j]},(_,i)=>{const b=q();return {at:at+q.in(0,1),s:i%3?1:-1,x:[4,34,30][j]+(i%3?22:-22),v:q.in(1,4.6),up:q.in(.1,.5),r:mix(5,11,b)*[.8,1,1.15][j],life:q.in(10,17)+b*5,key:q()*40,spin:i%3?-1:1,turn:q()*TAU,flat:q.in(.72,.92)};})),
    // threads that the raised blade draws in. Some are left over from the strokes before and still have their colours
    draw:Array.from({length:30},(_,i)=>({a:q()*TAU,d:q.in(34,92),at:q.in(0,3.8),life:q.in(4,6.4),ink:i%5===1?STEEL:i%5===3?ROSE:FIRE})),
    lick:Array.from({length:15},(_,i)=>({u:.17+(i+q.in(0,.9))/15*.79,long:q.in(26,64)*(i%4===1?1.15:.7),w:q.in(6,12),life:q.in(6,11),key:q()*30,bend:q.in(-.9,-.1)})),
    // every vent throws up one tall tongue and shorter ones beside it
    vents:VENTS.map(([d,at,tall,w],i)=>{const n=i===4?10:5;return {d:d+q.in(-3,3),at,tongues:Array.from({length:n},(_,j)=>{const s=j?(j&1?1:-1):0;return {x:s*w*q.in(.3,1)*(1+j*.1),a:-PI/2+s*q.in(.06,.34)+.07,long:tall*(j?q.in(.3,.8):1),w:w*(j?q.in(.36,.7):.9),at:j?q.in(0,1.1):0,life:q.in(9,13)+(i===4?4:0)+(j?0:2),heat:q.in(.74,.92)+(j?0:.06),bend:s*q.in(-.5,.2)+q.in(-.2,.2),key:q()*30,front:i===4?j===3||j===6||j===9:j%3===2};})};}),
    // small fires that go on burning on the crack, and go out one by one
    left:Array.from({length:11},(_,i)=>({d:(i+q.in(.1,.9))/11*138-6,h:q.in(11,25),w:q.in(3,5.4),at:q.in(5,9),life:q.in(11,30),ph:q()*9})),
    cracks:[crack(1,140,.55),crack(-1,66,.5),crack(1,50,.4),crack(-1,34,.3)],
    lips:Array.from({length:13},(_,i)=>{const d=8+(i+q.in(0,.8))/13*122;return {...piece(q,1.5,.62),d,side:i&1?1:-1,vy:q.in(4,8.6)*(1-d/420),vx:q.in(-.6,1.2),r:q.in(3.6,7.6)*(1-d/320),turn:q.in(-.26,.26),life:q.in(26,40)};}),
    roll:Array.from({length:22},(_,i)=>{const s=i%2?-1:1,b=q();return {s,x:q.in(2,24),v:q.in(1.6,9)*(s<0?.8:1)*(1.15-.4*b),up:q.in(.05,.5)+.3*b,r:mix(9,23,b*b),life:q.in(20,31)+b*13,at:q.in(1.6,5),key:q()*40,spin:-s,turn:q()*TAU,flat:q.in(.7,.92)};}),
    plume:Array.from({length:7},(_,i)=>({x:q.in(-8,14),v:q.in(-.7,.9),up:q.in(1.7,4.3),r:q.in(10,18),life:q.in(22,38),at:3+i*.55,key:q()*40,spin:q()<.5?1:-1,turn:q()*TAU,flat:.94})),
    foot:Array.from({length:9},()=>{const b=q();return {s:q()<.35?-1:1,x:q.in(-4,8),v:q.in(.6,4.2),up:q.in(.15,1.2),r:mix(6,14,b),life:q.in(17,32),at:q.in(2.4,6),key:q()*40,spin:-1,turn:q()*TAU,flat:.86};}),
    grit:Array.from({length:44},()=>{const a=-PI/2+q.in(-.7,1),v=q.in(3.6,13);return {vx:cos(a)*v,vy:-sin(a)*v,life:q.in(24,43),c:floor(q.in(1,5)),at:q.in(0,1.6)};}),
    stones:Array.from({length:14},(_,i)=>{const big=i<4,far=i>=10,r=big?q.in(6,8.5):q.in(2.4,5);return {...(big?block(q):piece(q,1.2,.9)),x:far?TX-8-FX:0,vx:q.in(-3,far?4:7),vy:q.in(8,16)*(1.16-r*.06)*(far?1.1:1),r,turn:q.in(-.4,.4)*(big?.5:1),life:q.in(36,45),at:big?1.4:far?q.in(1,2):q.in(0,1)};}),
    fan:Array.from({length:66},(_,i)=>{const far=i>=36,a=-PI/2+q.in(-1.2,1.35)*(far?.72:1)+(far?.2:0),v=q.in(9,24)*(far?.92:1);return {x:far?TX-10:FX,vx:cos(a)*v,vy:-sin(a)*v,life:q.in(5,15),at:far?q.in(.5,3):q.in(.6,2.2)};}),
    embers:Array.from({length:46},(_,i)=>({x:q.in(-26,146),vx:q.in(-1.3,1.6),up:q.in(1.1,4.6),at:i<20?q.in(1,5):q.in(4,16),life:q.in(16,31),ph:q()*9})),
  };
});

export function halves(n,seed=1){
  const t=floor(n),E=easel(W,H),{back,front,put,halo,trail,chunk,seam,flame}=E;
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
  const heat=h>0?exp(-h/9):0;
  puffs(L.sort((p,q)=>q.y+q.r-p.y-p.r),{f:back,low:OY+2,warm:heat>.05?(x,y)=>1.2*heat*clamp(1.15-hypot(max(0,abs(x-FX-60)-60),(y-OY)*1.2)/84):null});

  // ---- the strokes through the air. The third is one long crescent: a hard white rim on its outer side, its hollow towards him.
  // It is never loose from where it began; it stands for a frame and then comes apart from its beginning on, last of all in the target
  for(const [i,c] of CUTS.entries()){
    const k=t-c.hit;if(k<-2||k>9)continue;
    const to=c.go?k<=0?c.go[k+2]:1:1,from=k<1?0:smooth(.6,9,k)*.94*c.s,age=max(0,k),{ink,way,side}=c;
    // the first two: the face between the edge and the near end of the blade. Threads run along it as the blade went, thick at the
    // edge and at the blade, thin in the hollow. It goes from its oldest place on and from the hollow out; the blade lets go last,
    // or as soon as the next stroke takes it along
    if(!c.go){
      const {way:A,hand:B}=k<0?c.lift:c,old=k<0?k+2:k,gone=k<0?(k+2)*.2:smooth(.8,10,k)*.8,leave=c.next?smooth(2,3,k)*(1-c.s-.05):0;
      sweep(u=>{const [x,y]=B.at(u),[X,Y]=A.at(u);return [x,y,X,Y];},gone,1-leave,(x,y,u,v)=>{
        if(y>OY-1)return;
        const [a,b]=B.at(u),[p,q]=A.at(u),d=(1-v)*hypot(p-a,q-b),near=smooth(.74,1,u),late=(u-gone)/(1-gone),hit=k<0?0:exp(-1*((u-c.s)/.16)**2);
        const hair=soft(d/2.4+i*17,u*6.5+i*5),rag=soft(d/1.4+i*7,u*21),deep=(1-v)*(1-.5*near)*(i?.8:.92);
        if(hair*.7+rag*.4<deep*2.1-.95+(1-late)**2*1.5+old*(k<0?.2:.15)*(1-.45*max(near,hit)))return;
        const rim=(k<0?1.2:.7+1.5*max(hit,near*.8))*c.mass-old*.3;
        const lit=d<rim?6.4-old*.5:d<rim+2.8?4.8-old*.45:4.1-deep*3.4+hair*.9-old*.32+near*.7;
        put(front,x,y,ink[clamp(round(lit-(1-late)**2*2.6),0,6)]);
      });
    }
    if(c.go&&to>0)for(let s=from,step=.5/way.long;s<=to;s+=step){
      const v=(s-from)/(to-from),near=exp(-1*((s-c.s)*way.long/46)**2),w=c.fat*sin(PI*min(1,.02+.98*v**1.35))**.78*(1-age*(.085-.045*near));if(w<.45)continue;
      const [x,y,p,r]=way.at(s),X=-r*side,Y=p*side;
      for(let d=0;d<=w;d+=.6){
        const q=d/w,hair=soft(d/2.3+i*17,s*way.long/40+i*5),rag=soft(d/1.5+i*7,s*way.long/13),py=y+Y*d;if(py>OY-1)break;
        if(hair*.7+rag*.4<(1-v)*1.5-1.18+q*.34+age*(.17-.07*near))continue;
        const lit=d<(v>.4?1.1+1.1*(c.mass-.8):.5)?6.4-age*(1-.4*near):d<2.6+2.4*(c.mass-.8)?4.7-age*.6:q<.6?3.5+hair*.9-age*.42:q<.84?2.3+hair*.7-age*.24:1.2;
        put(front,x+X*d,py,ink[clamp(round(lit-(v<.45?(.45-v)*4.4:0)),0,6)]);
      }
    }
    // light goes with the edge
    if(!c.go&&k<=1){const [x,y]=(k<0?c.lift:c).way.at(1);halo(c.lamp,x,y,30+12*c.mass,k<0?.34+.1*k:.34);if(k>=0){const [X,Y]=way.at(c.s);halo(c.lamp,X,Y,40+12*c.mass,.36+.12*c.mass);}}
    if(c.go&&k<=1&&to>0){const [x,y]=way.at(min(to,k<0?to:c.s));halo(c.lamp,x,y,40+12*c.mass,.36+.12*c.mass);if(to>.3){const [X,Y]=way.at(to*.62);halo(c.lamp,X,Y,34,.24);}}
    // where it goes through him: a wound along the same way, open for two frames
    if(k>=0&&k<4+2.4*c.mass){
      const z=min(7,k),go=max(0,k-1.4),[x,y]=c.through;
      gash(front,x+cos(c.a)*go*2,y+sin(c.a)*go*2,c.a,{long:[36,44,44,40,34,28,20,14][z]*c.mass,back:[32,38,34,28,20,13,8,5][z]*c.mass,wide:[7,8.4,6,4,2.8,2,1.5,1.2][z]*c.mass,key:own+i*5,flow:k*2,torn:clamp(go*.17),cool:(i<2?.45:0)+max(0,k-.8)*.72,tones:ink,low:OY-1});
      // the third goes through the wound of the second: both stand open
      if(i===2&&z<5)gash(front,x,y,CUTS[1].a,{long:[34,40,34,26,16][z],back:[32,36,30,20,11][z],wide:[7.4,8,5.4,3.4,2][z],key:own+31,flow:k*2,torn:.1+clamp(go*.2),cool:.3+max(0,k-.6)*.8,tones:ink,low:OY-1});
      halo(c.lamp,x,y,34+26*c.mass,(.22+.26*c.mass)*(1-k/7));
    }
  }
  for(const p of P.chips){const a=g-p.at;if(a<=0||a>=p.life)continue;const u=a/p.life,s=slow(a,.12),x=p.x+p.vx*s,y=min(OY-2,p.y+p.vy*s+.09*a*a),ink=CUTS[p.i].ink;put(front,x,y,ink[u<.3?6:u<.6?4:2]);if(u<.5)put(front,x-(p.vx<0?-1:1),y,ink[3]);}
  for(const p of P.spray){const c=CUTS[p.i],a=g-c.hit-p.at;if(a<=0||a>=p.life)continue;const at=z=>[c.through[0]+p.vx*z,min(OY-1,c.through[1]-p.vy*z+.16*z*z)],[x,y]=at(slow(a,.11)),[X,Y]=at(slow(max(0,a-1.4),.11)),u=a/p.life;trail(front,x,y,X,Y,1,v=>c.ink[clamp(round(6-u*3.6-v*2.4),1,6)],u<.35?2:1);}

  // ---- the last one: heat runs together on the raised blade until it is twice as long in fire
  const r=g-C;
  if(r>-1&&h<=0){
    const [bx,by,ex,ey]=heave(0),k=clamp(r/5.4),mx=mix(bx,ex,.7),my=mix(by,ey,.7),up=g<OVER+2.4;
    for(const p of P.draw){const a=r-p.at;if(a<=0||a>=p.life||!up)continue;const u=a/p.life,d=p.d*(1-u*u),D=p.d*(1-max(0,u-.24)**2),w=p.a+u*.9;trail(front,mx+cos(w)*d,my+sin(w)*d,mx+cos(w-.2)*D,my+sin(w-.2)*D,1,v=>u>.72?FIRE[clamp(round(6-v*2.6),1,6)]:p.ink[clamp(round(2.6+u*3-v*2),1,6)]);}
    if(up){
      const way=Math.atan2(ey-by,ex-bx);
      // the fire stands along the blade and leans back over his head; it breathes in once before the swing
      const full=k*(1-.16*smooth(4.4,5.6,r)*(1-smooth(5.6,6.4,r)));
      lick(mix(bx,ex,.5),mix(by,ey,.5),way+.05*sin(t*1.3),(20+62*full)*(1+.1*sin(t*2.1)),4+7*full,{heat:.8+.34*k,bend:.34,key:own+3,flow:t*1.1});
      for(let i=0;i<7;i++)lick(mix(bx,ex,.18+i*.13),mix(by,ey,.18+i*.13),-1.75-.1*i+.2*sin(t*1.7+i),(9+25*full)*(1+.34*soft(t*.9,i*5)),3+4.4*full,{heat:.62+.34*k,bend:-.5,key:i*7+own,flow:t*.9});
      pour(front,{cap:7});
      for(let i=0;i<=40;i++){const v=i/40,x=mix(bx,ex,v),y=mix(by,ey,v);if(v<k*1.25){put(front,x,y,FIRE[soft(i/5,t)>-.2?8:7]);put(front,x+1,y-1,FIRE[7]);put(front,x,y-2,FIRE[5]);}}
      halo(LAMP,mx,my,28+46*k,.26+.24*k);
    }
  }
  // the arc: slow over the top, then all at once. What burns on its back stays behind and is drawn after it
  const w0=g-OVER;
  if(w0>0&&h<13){
    const K=k=>clamp(k/(FLOOR-OVER))**2.6,u1=h>-.35?1:K(w0),fall=max(0,h-1),tail=smooth(1.4,10,fall)*.97,when=u=>OVER+(FLOOR-OVER)*u**(1/2.6);
    for(const p of P.lick){
      if(p.u>u1)continue;const a=g-when(p.u),u=a/p.life;if(u<=0||u>=1)continue;
      const [x,y,X,Y]=heave(p.u),[,,A,Z]=heave(max(0,p.u-.05)),way=Math.atan2(Z-Y,A-X);
      lick(mix(x,X,.86),mix(y,Y,.86)-u*8,way+.34,p.long*(.45+.75*sin(PI*min(1,u*.9+.12))),p.w*(1-u*.45),{heat:1.04-u*.62,bend:p.bend,key:p.key,flow:a*1.2,root:clamp(u*1.5-.6),rags:u*.8,low:OY});
    }
    pour(front,{cap:6});
    if(u1>.015)sweep(heave,max(0,tail-.02),u1,(x,y,u,v)=>{
      if(y>OY+1)return;
      const w=(u-tail)/max(.04,u1-tail),age=max(0,g-when(u)-1.4),inner=1-(.4+.58*smooth(.05,.42,u1))*sin(PI*min(1,.1+w*.86))**.55*(1-smooth(1,9,fall)*.5),edge=(v-inner)/(1-inner);if(edge<0)return;
      const hair=soft(v*21-age*.3,u*3.4+70),rag=soft(v*50+3,u*8+20);
      if(hair*.6+rag*.4<(1-w)*1.45-1.05+fall*.12-(edge>.82?.2:0))return;
      const lit=edge>.92?8.2-age*.5:edge>.8?6.8-age*.42:edge>.5?5.1+hair*1.1-age*.36:edge>.2?3.5+hair-age*.28:1.8;
      put(front,x,y,FIRE[clamp(round(lit-(1-w)*1.6),0,8)],min(1,.4+w*1.8));
    });
    if(h<3)for(let i=0;i<4;i++){const u=max(0,u1-i*.13),[,,x,y]=heave(u);halo(LAMP,x,min(OY,y),58-i*6,(.54-i*.1)*(h>0?1-h/3:1));}
  }

  // ---- the floor opens towards the target, and fire comes up out of it
  if(h>0){
    const fade=1-smooth(33,45,h);
    for(const [i,c] of P.cracks.entries())seam(back,c,FX,OY+1,1,i?18:150,h,i?24:33,FIRE.slice(0,8),STONE[0],STONE[4],fade,(x,y,e)=>halo(LAMP,x,y,16,.32*e));
    // tongues out of the crack: up in two frames, they stand for a moment, then they are torn off their foot and fly up. The far
    // ones stand behind the target, a few in front of it; where they lie over each other they are one fire
    for(const side of [back,front]){
      for(const v of P.vents)for(const p of v.tongues){
        if((p.front?front:back)!==side)continue;const a=h-v.at-p.at,u=a/p.life;if(a<=0||u>=1)continue;
        const grow=1-(1-min(1,a/2.6))**2.4,off=smooth(.34,1,u),rise=off*off*p.long*.34;
        lick(FX+v.d+p.x,OY-rise,p.a+.05*sin(a*.8+p.key),p.long*grow*(1-.16*off),p.w*(a<1?1.2:1)*(1-.5*off),{heat:p.heat*(a<1.2?1.12:1)*(1-.56*smooth(.12,1,u)),bend:p.bend,key:p.key,flow:a*1.7,root:off*.82,rags:.34+.72*smooth(.25,1,u),low:OY+1});
      }
      pour(side,{cap:h<2?7:6});
    }
    for(const v of P.vents){const a=h-v.at;if(a>0&&a<16)halo(LAMP,FX+v.d,OY-v.tongues[0].long*.3*min(1,a/2.4),26+v.tongues[0].long*.34,.46*min(1,a)*exp(-max(0,a-3)/5));}
    // small fires stay on the crack
    for(const p of P.left){const a=h-p.at,u=a/p.life;if(u<=0||u>=1)continue;const s=min(1,a/2.5)*(1-smooth(.55,1,u));if(s<.12)continue;flame(front,FX+p.d,OY+1,p.h*s*(1+.18*sin(a*1.3+p.ph)),p.w*(.5+.5*s),a*1.5+p.ph,.95-.5*u);halo(LAMP,FX+p.d,OY-4,20,.26*s);}
    // the lips of the crack go up where it has just passed, and fall back
    for(const p of P.lips){
      const a=h-p.d/150-.4;if(a<=0||a>=p.life)continue;const [x,y,b]=toss(p.vx,p.vy,0,.62,.2,a),T=a<4?[FIRE[1],FIRE[2],FIRE[4],FIRE[5]]:STONE;
      chunk(p.side>0?front:back,p,FX+p.d+x,OY+(p.side>0?4:0)-y-1,p.r*min(1,(p.life-a)/7),p.turn*(b>1?14:min(a,14)),T,{land:OY+(p.side>0?5:1)});
    }
    // the blow: flat along the floor and one tear upwards. It stands for two frames before anything is let go
    if(h<8){
      const k=floor(h),go=max(0,h-2);
      gash(front,FX+go*3,FY-3,-.04,{long:[96,108,106,98,88,74,58,44][k],back:[66,74,70,62,52,40,28,16][k],wide:[14,17,12,8,5.4,3.8,2.8,2][k],key:own+3,flow:h*2,torn:clamp(go*.13),cool:.55+max(0,h-1.6)*.55,tones:FIRE,low:OY+2});
      if(k<5)gash(front,FX-2,FY-2,-1.16,{long:[62,84,84,72,56][k],back:3,wide:[14,17,11,7,4.4][k],key:own+11,flow:h*3,torn:clamp(go*.2),cool:.6+max(0,h-1.2)*.7,tones:FIRE,low:OY+1});
      // under the target, on the frame of the hit
      if(k<6)for(const [way,l,w] of [[-.07,1,1],[-.95,.9,.9]])gash(front,TX-10,FY-2,way,{long:[44,56,54,46,34,22][k]*l,back:way<-.5?3:[28,34,28,20,12,6][k],wide:[7.4,9,6.4,4.4,3,2.2][k]*w,key:own+17+way,flow:h*3,torn:.12+clamp(go*.18),cool:.3+max(0,h-1)*.65,tones:FIRE,low:OY+1});
    }
    halo(LAMP,FX,OY-10,96,h<2?.62:.56*exp(-(h-2)/7));halo(LAMP,FX+56,OY-2,70,.4*exp(-h/10)*fade,1.7);halo(LAMP,TX-4,OY-50,78,h<1?.4:.5*exp(-(h-1)/6));
    for(const p of P.fan){const a=h-p.at;if(a<=0||a>=p.life)continue;const at=s=>[p.x+p.vx*s,min(OY-1,FY-p.vy*s+.42*s*s)],[x,y]=at(slow(a,.07)),[X,Y]=at(slow(max(0,a-1.4),.07)),u=a/p.life;trail(front,x,y,X,Y,1,v=>FIRE[clamp(round(7-u*4-v*2),1,7)],u<.35?2:1);}
    for(const p of P.grit){const a=h-p.at;if(a<=0||a>=p.life)continue;const [x,y]=toss(p.vx,p.vy,0,.72,.3,a),k=min(1,(p.life-a)/6),q=a<5&&y>2;put(front,FX+x,OY-1-y,q?FIRE[5]:STONE[p.c],k);if(p.c>2)put(front,FX+x+1,OY-1-y,q?FIRE[3]:STONE[p.c-1],k);}
    for(const p of P.stones){const a=h-p.at;if(a<=0||a>=p.life)continue;const [x,y,b]=toss(p.vx,p.vy,0,.78,.3,a),T=a<3.4?[FIRE[1],FIRE[2],FIRE[4],FIRE[6]]:a<7?[STONE[0],STONE[1],FIRE[2],STONE[4]]:STONE;chunk(front,p,FX+p.x+x,OY-y-p.r*.5,p.r*min(1,(p.life-a)/7),p.turn*(b>2?20:min(a,20)),T,{land:OY});}
    for(const p of P.embers){const a=h-p.at;if(a<=0||a>=p.life)continue;const u=a/p.life,x=FX+p.x+p.vx*slow(a,.05)+sin(a*.24+p.ph)*4,y=OY-3-p.up*slow(a,.03);if(sin(a*.9+p.ph)>-.5){put(front,x,y,FIRE[u<.3?6:u<.65?4:2]);if(u<.45)put(front,x,y+1,FIRE[2]);}}
  }
  E.develop(40);
  return {back,front};
}
export const render=(n,seed=1)=>whole(halves(n,seed));
