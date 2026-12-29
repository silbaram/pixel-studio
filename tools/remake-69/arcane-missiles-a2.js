// arcane/arcane-missiles in style A, the draft of ./arcane-missiles-a.js once more, revised. That one is unchanged and stays beside it.
// Kept from it, to the number: the five ways in and the five places (shoulder from above, hip from below, chest straight on, belt steeply
// from below, heart out of a high arc), the frames 24, 26, 29, 33 and 36, the two strands, the scars that ride on the target and are lit
// again by the last blow; fifty-three frames, once.
// Changed: (1) No dart is on the target before its frame. The last one touched the left hand of the sack a frame early; it now hangs back
// in its arc and falls faster at the end. (2) A blow is short and bright and then makes room. It was five thin points about a spot, a
// thistle that was as dark as what lay round it. Now the dart is flattened against the skin, white in its middle for the frame of the
// touch, and a torn splash goes back along the way it came. Two frames later that has let go of the skin, so that the next one lands on
// a clear place. The four brackets stand outside the body and no longer run over the places that are struck. (3) The three in the
// middle can be told apart: the hip is a long narrow splash, the chest a broad flat one, the belt a steep tear, each a little harder than
// the one before. (4) The last one is heavy. It takes its time: the same course as the others, but nearly twice as slow. It breaks the
// brackets, goes through, comes out behind the target in one torn sheet, and lumps fall out of that and stay on the floor.
// From the design system: flat faces with a dark rim, white only on the frame of the touch, the way stays when the light has gone and
// lights up again, everything ends from its oldest place on. There is no reference of style A for arcane light.
// `halves` gives what lies behind the figures and what lies before them; `render` puts the one over the other.
import {clamp,dice,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {ramp} from '../remake-2/quiet-ink.js';
import {easel,piece,slow,soft,whole,zig} from '../remake-64/style-a.js';
import {block,strokes} from '../remake-65/strike.js';

const W=480,H=232,LAST=53,HX=82,HY=128,TX=356,FLOOR=176,{sin,cos,tan,floor,ceil,round,min,max,abs,hypot,sqrt,exp,atan2,PI}=Math,TAU=PI*2;
const ARC=ramp('#140a26 #2b1252 #481c88 #6b2cc0 #9a48ec #c684ff #ecc8ff #ffffff'),arc=v=>ARC[clamp(round(v),0,7)];
const LAMP=[122,36,172];
// The frames on which the target is struck, and how each dart leaves and comes in: heading at the hand, how far that carries it, the way
// it flies at the end, how far ahead of the target that begins, where on the near side it lands (across from its edge, above the floor).
const HITS=[24,26,29,33,36];
const DARTS=[
  {out:-1.05,reach:104,way:.5,run:118,x:3,y:60,size:.94},
  {out:.62,reach:92,way:-.34,run:112,x:2,y:30,size:.98},
  {out:-.3,reach:110,way:.03,run:96,x:3,y:46,size:1.04},
  {out:.92,reach:78,way:-.74,run:96,x:5,y:25,size:1},
  {out:-1.3,reach:128,way:.86,run:132,x:9,y:48,size:1.5},
];
// How hard each lands, and the shape of what it throws back: how wide it opens, how far it goes, and how much longer its outer tongues are.
const BLOW=[{z:.94,wide:1,long:1,side:1.35,fast:1.3},{z:.98,wide:.7,long:1.3,side:1.3,fast:1},{z:1.08,wide:1.05,long:.82,side:1.9,fast:1},{z:1.2,wide:.66,long:1.36,side:1,fast:1},{z:1.62,wide:.9,long:.97,side:1,fast:.56}];
// How suddenly each falls on the target at the end. The first and the last come over the hand of the sack and must not brush it.
const HASTE=[3.1,2.7,2.7,2.7,4.4];
// The target of the stage: a spring with these pushes, one step to a frame. How far a place `high` above the floor has gone to the right.
const PUSH=[.7,.7,.7,.7,1.4],bent=(()=>{let a=0,v=0;return Array.from({length:LAST},(_,n)=>{const i=HITS.indexOf(n);if(i>=0)v+=PUSH[i];v+=(-60*a-3.4*v)/30;a+=v/30;return a;});})();
const sway=(n,high)=>2*round(high/2*tan(bent[clamp(n,0,LAST-1)])*.8);

const plan=keep(seed=>{
  // `q` is drawn from in the order of the first draft, so that every seed has the same ways and places in both; what is new has its own
  const q=dice(seed,3371),e_=dice(seed,3389);
  const five=DARTS.map((d,i)=>{
    const out=d.out+q.in(-.08,.08),way=d.way+q.in(-.05,.05),n=HITS[i],from=1.5+i*3,x=TX-20+d.x+sway(n-1,d.y),y=FLOOR-d.y+q.in(-2,2);
    const A=[HX+6,HY],B=[HX+6+cos(out)*d.reach,HY+sin(out)*d.reach*.72],C=[x-cos(way)*d.run,y-sin(way)*d.run],D=[x,y];
    // a curve with a set beginning and a set end; it is flown slowly at first and very fast at the end
    const at=u=>{const m=1-u,a=m*m*m,b=3*m*m*u,c=3*m*u*u,e=u*u*u;return [a*A[0]+b*B[0]+c*C[0]+e*D[0],a*A[1]+b*B[1]+c*C[1]+e*D[1]];};
    const line=Array.from({length:161},(_,k)=>at(k/160)),far=[0];for(let k=1;k<line.length;k++)far.push(far[k-1]+hypot(line[k][0]-line[k-1][0],line[k][1]-line[k-1][1]));
    const long=far.at(-1),spot=l=>{l=clamp(l,0,long);let a=0,b=160;while(b-a>1){const m=a+b>>1;if(far[m]>l)b=m;else a=m;}const e=(l-far[a])/(far[b]-far[a]||1);return [mix(line[a][0],line[b][0],e),mix(line[a][1],line[b][1],e),line[b][0]-line[a][0],line[b][1]-line[a][1]];};
    return {...d,...BLOW[i],way,n,from,x,Y:y,long,spot,key:q()*60,roll:q()*TAU,turn:(q()<.5?-1:1)*q.in(.5,.8),
      run_:t=>{const u=clamp((t-from)/(n-from));return long*mix(u,u**HASTE[i],i<4?.6:.64);},
      kick:Array.from({length:5},()=>({a:out+q.in(-.6,.6),v:q.in(3.6,8),life:q.in(3.4,6)})),
      // splinters that go back the way it came, and the spray that goes on
      back:Array.from({length:round(9*d.size)},(_,k)=>({a:way+PI+q.in(-.72,.72),v:q.in(4.5,12.5)*(k<3?1.2:1),s:q.in(1.8,4.4)*(k<3?1.35:1),P:piece(q,1.7,.6),turn:q.in(-.7,.7),life:min(LAST-2-n,q.in(10,20)*(i<4?.62:.95))})),
      on:Array.from({length:round(6*d.size)},()=>({a:way+q.in(-.36,.36),v:q.in(7,15),life:q.in(4.5,9),l:q.in(1.2,2.4)})),
      sheaf:[-.92,-.4,-.05,.34,.8].map((a,k)=>({a:way+PI+a*BLOW[i].wide+q.in(-.12,.12),l:[17,27,42,23,14][k]*q.in(.88,1.12)*BLOW[i].long*(k%4?1:BLOW[i].side),w:[3.8,5.2,6.6,4.8,3.4][k],b:a*.7,key:k*7.3+i*3.1+e_()*40})),
      scar:Array.from({length:4+(i>3?2:0)},(_,k,m=4+(i>3?2:0))=>{const a=way+(k-(m-1)/2)*(TAU*.72/m)+q.in(-.25,.25),l=q.in(9,14)*min(1.3,d.size);return zig(q,0,0,cos(a)*l,sin(a)*l*.9,.24,4);})};
  });
  // what comes out behind the target: a sheet of four tongues, and lumps that are too heavy to fly far
  return Object.assign(five,{sheet:[[.1,46,8],[.42,66,11],[.78,56,9.5],[1.12,34,7]].map(([a,l,w],k)=>({a:a+e_.in(-.05,.05),l:l*e_.in(.94,1.06),w,key:e_()*50+k*9})),
    lumps:Array.from({length:5},(_,k)=>({P:block(e_),s:[6.6,4.4,5.4,3.8,4.6][k]*e_.in(.94,1.06),x:[14,10,16,12,8][k],y:[40,32,28,46,36][k],vx:[4.2,7.4,2.6,9.8,5.8][k]*e_.in(.94,1.06),vy:[1.4,3,.6,3.6,4.4][k]*e_.in(.92,1.08),late:[.6,.2,1,.1,.4][k],turn:e_.in(.12,.3)*(e_()<.5?-1:1)}))});
});
// a course of values, read between two frames where the clock is slower than the frames
const at=(A,g)=>{const i=min(A.length-1,floor(g));return mix(A[i],A[min(A.length-1,i+1)],g-i);};

export function halves(n,seed=3){
  const t=floor(n),E=easel(W,H),{back,front,put,halo,trail,chunk}=E,{spike,lick,pour}=strokes(E,W,H);
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),last=P[4],shine=(x,y,r,p,wide=1)=>halo(LAMP,x,y,r,p,wide),kick=P.reduce((m,p)=>{const g=t-p.n;return m+(g>=0&&g<9?p.z*exp(-g/2.2)*cos(g*1.1):0);},0);

  // ---- the lock: four thin brackets that close round the body, jump at every blow and are broken by the last
  const shut=smooth(0,6.6,t+.6),lock=shut*(1-smooth(35.5,39,t));
  if(lock>.02){
    const gone=max(0,t-last.n),r=29+20*(1-shut)**2+5*kick+3.4*gone,spin=t*.05+1.1*(1-shut),X=TX+sway(t,46),Y=FLOOR-44;
    for(let i=0;i<4;i++)for(let a=-.36;a<=.36;a+=.022){const b=spin+i*TAU/4+a,end=abs(a)>.29;for(let w=end?-3:0;w<2;w++)put(front,X+cos(b)*(r+w),Y+sin(b)*(r+w),ARC[w===0?(end?5:4):w<0?4:1],lock);}
  }

  // ---- the scars. Each opens on its blow, cools to a dark crack with a violet lip and is lit again by the last one
  for(const p of P){
    const g=t-p.n;if(g<0)continue;const again=t-last.n,u=again>=0?again/(14-(p.n-24)*.25):0;if(u>=1)continue;
    const x=p.x-sway(p.n-1,p.y)+sway(t,p.y)+3,y=p.Y,hot=max(exp(-g/1.7),again>=0?1.05*exp(-again/4.2):0),open=min(1,(g+1.4)/2.4);
    for(const L of p.scar)for(let i=1;i<L.length;i++){
      const v=i/(L.length-1);if(v>open*1.05||v>1.12-u*1.2)continue;const [a,b]=L[i-1],[c,d]=L[i],m=ceil(max(abs(c-a),abs(d-b),1)),w=(1-v*.7)*(1.6+hot*1.5)*p.size;
      for(let k=0;k<=m;k++){const X=x+mix(a,c,k/m),Yy=y+mix(b,d,k/m);for(let e=-ceil(w);e<=ceil(w);e++){const z=abs(e)/w;if(z>1)continue;put(front,X+(abs(d-b)>abs(c-a)?e:0),Yy+(abs(d-b)>abs(c-a)?0:e),z>.6?ARC[hot>.5?3:1]:ARC[clamp(round(2+hot*4.4-v*1.2),2,6)]);}}
    }
    const r=(2.4+2*hot)*p.size*(1-u);for(let j=-ceil(r);j<=r;j++)for(let i=-ceil(r);i<=r;i++){const e=hypot(i+.5,(j+.5)*.9)/r;if(e<1)put(front,x+i,y+j,ARC[e>.7?(hot>.4?4:2):hot>.75?6:hot>.4?5:hot>.16?3:0]);}
    shine(x,y,16+14*hot,.3*hot);
  }

  // ---- what the darts leave in the air. It lies still, goes out from its far end and is torn while it goes
  for(const p of P){
    if(t<=p.from)continue;
    const tip=p.run_(min(t,p.n))-9*p.size,gone=t>p.n?(t-p.n)/7:0,tail=min(tip,34+100*smooth(p.from,p.n,t))*p.size**.4*(1-gone);
    for(let l=max(0,tip-tail);l<tip;l+=.7){
      const u=(tip-l)/max(1,tail),[x,y,dx,dy]=p.spot(l),m=hypot(dx,dy)||1,nx=-dy/m,ny=dx/m,w=4.4*p.size*(1-u)**.9*(1-gone*.5);
      if(w>.5&&soft(l/9+p.key,u*3)>u*1.5-1.05+gone)for(let d=-w;d<=w;d+=.7){const e=abs(d)/w;put(front,x+nx*d,y+ny*d,ARC[e>.72?2:u<.16&&e<.4?6:u<.4?(d<0?5:4):u<.72?(d<0?4:3):2]);}
      for(const s of [0,PI]){
        const a=l*.12+p.roll+s,z=cos(a),o=sin(a)*(w+2.6+4.6*u);if(z<-.2||u>.86||soft(l/7+p.key+s,4)<u*1.9-1.1)continue;
        for(let d=0;d<(u<.35&&z>.3?2:1);d++)put(front,x+nx*(o+d),y+ny*(o+d),ARC[clamp(round(5.4-u*3+z*.8),2,6)]);
      }
      if(((l*10|0)%160)<7)shine(x,y,15,.18*(1-u)*(1-gone));
    }
  }

  // ---- the hand: a short burst for every dart that leaves it
  for(const p of P){
    const g=t-p.from;if(g<0||g>=6)continue;
    if(g<3)for(const [a,l,w] of [[0,20,4],[.6,12,3],[-.55,13,3]])spike(front,HX+3,HY,p.kick[0].a*.5+a,2+g*3,(l+g*4)*(1-g*.14),w*(1-g*.24),{cool:1+g,heart:6,tones:ARC});
    for(const k of p.kick){const u=g/k.life;if(u>=1)continue;const s=slow(g,.2),e=slow(max(0,g-1),.2);trail(front,HX+cos(k.a)*k.v*s,HY+sin(k.a)*k.v*s,HX+cos(k.a)*k.v*e,HY+sin(k.a)*k.v*e,1,v=>arc(5.6-u*2.6-v*2));}
    shine(HX+4,HY,30,.4*(1-g/6));
  }

  // ---- the darts: four faces round a ridge that rolls, a dark rim, a point in front
  for(const p of P){
    if(t<p.from||t>=p.n)continue;
    const l=p.run_(t),[x,y,dx,dy]=p.spot(l),m=hypot(dx,dy)||1,c=dx/m,s=dy/m,go=min(1,(t-p.from+.6)/3),nose=9*p.size*go,tail=17*p.size*go,half=6*p.size*(.7+.3*go),roll=p.roll+(t-p.from)*p.turn,ridge=.5*sin(roll),R=ceil(tail+4);
    // its point is at `l`, so that it touches when the way is over
    for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
      const u=i*c+j*s,v=j*c-i*s;if(u>0||u<-nose-tail)continue;const w=u>-nose?half*(-u/nose)**.8:half*(1-(-u-nose)/tail)**1.2,e=abs(v);if(e>w+1.1||w<.2&&e>.6)continue;
      const f=v/max(.6,w),front_=u>-nose;put(front,x+i,y+j,e>w-.2?ARC[1]:abs(f-ridge)<.16&&w>1.8?ARC[front_?7:6]:f<ridge?ARC[front_?6:5]:ARC[front_?4:3]);
    }
    shine(x-c*8,y-s*8,26*p.size,.34);
  }

  // ---- the blows
  for(const p of P){
    const g=t-p.n;if(g<0||g>=20)continue;
    const x=p.x-sway(p.n-1,p.y)+sway(t,p.y),y=p.Y,z=p.z,c=cos(p.way),s=sin(p.way),k_=g*p.fast;
    if(k_<4.4){
      // thrown back: one torn splash along the way it came. It lets go of the skin after two frames and is dark after three
      const grow=at([.94,1.14,1.12,1,.86],k_),thin=at([1,.92,.74,.52,.34],k_),heat=at([.9,.8,.6,.42,.26],k_),off=at([0,.05,.36,.64,.86],k_),torn=at([.42,.52,.72,.9,1],k_);
      for(const k of p.sheaf)lick(x,y,k.a,k.l*grow*z,k.w*z*thin,{heat,bend:k.b,key:k.key,flow:k_*1.2,root:off,rags:torn,low:FLOOR+3});
      pour(front,{cap:k_<1?6:k_<2?5:4,tones:ARC});
      // the dart itself, pressed flat on the skin: broad across its way, shallow along it, and frayed where it runs out
      const r=at([11.5,12.5,8,4,0],k_)*z;for(let j=-ceil(r);j<=r;j++)for(let i=-ceil(r);i<=r;i++){
        const a=i*c+j*s,b=(j*c-i*s)/r;if(abs(b)>=1)continue;const deep=r*.52*(1-b*b)**.7*(a<0?1:.5),e=max(abs(a)/max(.6,deep),b*b)+.34*soft(b*r/2.6+p.key,a/3+g*2);if(e>=1)continue;
        put(front,x+i,y+j,ARC[clamp((k_<.5?7:k_<1.2?6.6:k_<2.2?5.4:4.3)-(e>.8?2.4:e>.6?1.6:e>.36?.8:0),2,7)|0]);
      }
      shine(x-c*6,y-s*6,min(62,(42-k_*3)*z),at([.95,.6,.3,.14,.05],k_));
    }
    for(const k of p.on){const u=g/k.life;if(u>=1)continue;const at=v=>{const e=slow(v,.12);return [x+10*c+cos(k.a)*k.v*e,min(FLOOR-1,y+10*s+sin(k.a)*k.v*e+.2*v*v)];},[X,Y]=at(g+.6),[A,B]=at(max(0,g+.6-k.l));trail(front,X,Y,A,B,1,v=>arc(6-u*3-v*2.4),u<.45?2:1);}
    for(const k of p.back){const u=g/k.life;if(u>=1||g<1)continue;const e=slow(g,.09),X=x+cos(k.a)*k.v*e,Y=y+sin(k.a)*k.v*e+.24*g*g;if(Y>FLOOR-1)continue;chunk(front,k.P,X,Y,k.s*(1-u*.55),k.turn*g,g<3?[ARC[2],ARC[4],ARC[5],ARC[6]]:[ARC[1],ARC[2],ARC[3],ARC[4]],{land:FLOOR});}
  }
  // The last one goes right through. It comes out behind the target, so it lies behind the figure: one torn sheet, down and on
  const far=t-last.n;
  if(far>=0&&far<8){
    const x=TX+2+sway(t,42),f=far*.62;
    for(const k of P.sheet)lick(x,FLOOR-46,k.a,k.l*at([.86,1.14,1.2,1.16,1.08,1],f),k.w*at([1,1,.8,.58,.4,.26],f),{heat:at([.86,.78,.6,.44,.32,.2],f),bend:.18,key:k.key,flow:f*1.3,root:at([0,.1,.4,.66,.84,.95],f),rags:at([.36,.5,.7,.88,1,1],f),low:FLOOR+3});
    pour(back,{cap:f<1.1?6:5,tones:ARC});
    shine(x+20,FLOOR-36,50,.5*exp(-far/2.6));
  }
  for(const p of P.lumps){
    const b=far-p.late,G=1.7;if(b<=0||t>=LAST-2)continue;const T=(p.vy+sqrt(p.vy*p.vy+2*G*p.y))/G,v=min(b,T),x=TX+p.x+p.vx*slow(v,.05)+(b>T?p.vx*.6*slow(b-T,.6):0),y=FLOOR-p.y-p.vy*v+G*v*v/2,cold=smooth(1,7,b),z=p.s*(1-smooth(LAST-7,LAST-3,t));
    if(z>.8)chunk(back,p.P,x,b<T?y:FLOOR,z,p.turn*v,cold<.3?[ARC[2],ARC[4],ARC[5],ARC[6]]:cold<.8?[ARC[1],ARC[3],ARC[4],ARC[5]]:[ARC[0],ARC[1],ARC[2],ARC[3]],{rim:ARC[cold<.3?6:cold<.8?5:4],land:FLOOR+2});
  }
  if(kick>0)shine(TX,FLOOR-2,44,.2*min(1,kick),1.8);
  E.develop(40);
  return {back,front};
}

export const render=(n,seed=3)=>whole(halves(n,seed));
