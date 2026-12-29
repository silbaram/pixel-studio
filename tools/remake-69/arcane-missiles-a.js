// arcane/arcane-missiles in style A, a draft beside the drawing that was confirmed first (../remake-54/arcane-missiles.js, unchanged).
// Kept from it: the hand that throws five violet darts one after the other, their headings, the two strands that wind behind each, the
// four brackets that close on the target and jump at every blow, the beats of the original (frames 24, 26, 29, 33 and 36), the heavier
// last one; fifty-three frames, once.
// Changed is the landing. The five came in along almost one line and burst into the same round flash. Now each has its own way in and
// its own place: the shoulder from above, the hip from below, the chest straight on, the belt steeply from below, and the last out of a
// high arc into the heart. A dart stops dead where it touches: its splinters go back the way it came, a thin spray goes on through, and
// a cracked scar stays, so that the blows can be counted. The last one makes all five scars burn at once and tears them open.
// The scars ride on the target: it is a sack on a spring, and `sway` works out how far the five pushes have bent it.
// From the design system: flat faces with a dark rim, white only on the frame of the touch, the way stays when the light has gone and
// lights up again, everything ends from its oldest place on. There is no reference of style A for arcane light.
// `halves` gives what lies behind the figures and what lies before them; `render` puts the one over the other.
import {clamp,dice,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {ramp} from '../remake-2/quiet-ink.js';
import {easel,piece,slow,soft,whole,zig} from '../remake-64/style-a.js';
import {strokes} from '../remake-65/strike.js';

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
// The target of the stage: a spring with these pushes, one step to a frame. How far a place `high` above the floor has gone to the right.
const PUSH=[.7,.7,.7,.7,1.4],bent=(()=>{let a=0,v=0;return Array.from({length:LAST},(_,n)=>{const i=HITS.indexOf(n);if(i>=0)v+=PUSH[i];v+=(-60*a-3.4*v)/30;a+=v/30;return a;});})();
const sway=(n,high)=>2*round(high/2*tan(bent[clamp(n,0,LAST-1)])*.8);

const plan=keep(seed=>{
  const q=dice(seed,3371);
  return DARTS.map((d,i)=>{
    const out=d.out+q.in(-.08,.08),way=d.way+q.in(-.05,.05),n=HITS[i],from=1.5+i*3,x=TX-20+d.x+sway(n-1,d.y),y=FLOOR-d.y+q.in(-2,2);
    const A=[HX+6,HY],B=[HX+6+cos(out)*d.reach,HY+sin(out)*d.reach*.72],C=[x-cos(way)*d.run,y-sin(way)*d.run],D=[x,y];
    // a curve with a set beginning and a set end; it is flown slowly at first and very fast at the end
    const at=u=>{const m=1-u,a=m*m*m,b=3*m*m*u,c=3*m*u*u,e=u*u*u;return [a*A[0]+b*B[0]+c*C[0]+e*D[0],a*A[1]+b*B[1]+c*C[1]+e*D[1]];};
    const line=Array.from({length:161},(_,k)=>at(k/160)),far=[0];for(let k=1;k<line.length;k++)far.push(far[k-1]+hypot(line[k][0]-line[k-1][0],line[k][1]-line[k-1][1]));
    const long=far.at(-1),spot=l=>{l=clamp(l,0,long);let a=0,b=160;while(b-a>1){const m=a+b>>1;if(far[m]>l)b=m;else a=m;}const e=(l-far[a])/(far[b]-far[a]||1);return [mix(line[a][0],line[b][0],e),mix(line[a][1],line[b][1],e),line[b][0]-line[a][0],line[b][1]-line[a][1]];};
    return {...d,way,n,from,x,Y:y,long,spot,key:q()*60,roll:q()*TAU,turn:(q()<.5?-1:1)*q.in(.5,.8),
      run_:t=>{const u=clamp((t-from)/(n-from));return long*(.42*u+.58*u**2.7);},
      kick:Array.from({length:5},()=>({a:out+q.in(-.6,.6),v:q.in(3.6,8),life:q.in(3.4,6)})),
      // splinters that go back the way it came, and the spray that goes on
      back:Array.from({length:round(9*d.size)},(_,k)=>({a:way+PI+q.in(-.72,.72),v:q.in(4.5,12.5)*(k<3?1.2:1),s:q.in(1.8,4.4)*(k<3?1.35:1),P:piece(q,1.7,.6),turn:q.in(-.7,.7),life:min(LAST-2-n,q.in(10,20))})),
      on:Array.from({length:round(6*d.size)},()=>({a:way+q.in(-.36,.36),v:q.in(7,15),life:q.in(4.5,9),l:q.in(1.2,2.4)})),
      spikes:[-1.2,-.66,-.14,.46,1.02].map((a,k)=>({a:way+PI+a+q.in(-.12,.12),l:[21,31,34,27,18][k]*q.in(.88,1.12),w:[4,5.2,5.6,4.6,3.6][k]})),
      scar:Array.from({length:4+(i>3?2:0)},(_,k,m=4+(i>3?2:0))=>{const a=way+(k-(m-1)/2)*(TAU*.72/m)+q.in(-.25,.25),l=q.in(9,14)*min(1.3,d.size);return zig(q,0,0,cos(a)*l,sin(a)*l*.9,.24,4);})};
  });
});

export function halves(n,seed=3){
  const t=floor(n),E=easel(W,H),{back,front,put,halo,trail,poly,chunk}=E,{spike}=strokes(E,W,H);
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),last=P[4],shine=(x,y,r,p,wide=1)=>halo(LAMP,x,y,r,p,wide),kick=P.reduce((m,p)=>{const g=t-p.n;return m+(g>=0&&g<9?p.size*exp(-g/2.2)*cos(g*1.1):0);},0);

  // ---- the lock: four thin brackets that close and jump
  const shut=smooth(0,6.6,t+.6),lock=shut*(1-smooth(37,43,t));
  if(lock>.02){
    const r=22+22*(1-shut)**2+7*kick,spin=t*.05+1.1*(1-shut),X=TX+sway(t,46),Y=FLOOR-44;
    for(let i=0;i<4;i++)for(let a=-.36;a<=.36;a+=.022){const b=spin+i*TAU/4+a,end=abs(a)>.29;for(let w=end?-3:0;w<2;w++)put(front,X+cos(b)*(r+w),Y+sin(b)*(r+w),ARC[w===0?(end?5:4):w<0?4:1],lock);}
  }

  // ---- the scars. Each opens on its blow, cools to a dark crack with a violet lip and is lit again by the last one
  for(const p of P){
    const g=t-p.n;if(g<0)continue;const again=t-last.n,u=again>=0?again/(14-(p.n-24)*.25):0;if(u>=1)continue;
    const x=p.x-sway(p.n-1,p.y)+sway(t,p.y)+3,y=p.Y,hot=max(exp(-g/2.6),again>=0?1.05*exp(-again/4.2):0),open=min(1,(g+1.4)/2.4);
    for(const L of p.scar)for(let i=1;i<L.length;i++){
      const v=i/(L.length-1);if(v>open*1.05||v>1.12-u*1.2)continue;const [a,b]=L[i-1],[c,d]=L[i],m=ceil(max(abs(c-a),abs(d-b),1)),w=(1-v*.7)*(1.6+hot*1.5)*p.size;
      for(let k=0;k<=m;k++){const X=x+mix(a,c,k/m),Yy=y+mix(b,d,k/m);for(let e=-ceil(w);e<=ceil(w);e++){const z=abs(e)/w;if(z>1)continue;put(front,X+(abs(d-b)>abs(c-a)?e:0),Yy+(abs(d-b)>abs(c-a)?0:e),z>.6?ARC[hot>.5?3:1]:ARC[clamp(round(2+hot*4.4-v*1.2),2,6)]);}}
    }
    const r=(2.4+2*hot)*p.size*(1-u);for(let j=-ceil(r);j<=r;j++)for(let i=-ceil(r);i<=r;i++){const e=hypot(i+.5,(j+.5)*.9)/r;if(e<1)put(front,x+i,y+j,ARC[e>.7?(hot>.4?4:2):hot>.75?6:hot>.4?5:hot>.16?3:0]);}
    shine(x,y,16+18*hot,.3*hot);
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
    const x=p.x-sway(p.n-1,p.y)+sway(t,p.y),y=p.Y,z=p.size,c=cos(p.way),s=sin(p.way);
    if(g<5){
      // thrown back: a torn sheaf along the way it came, with its root on the skin
      const grow=[.92,1.14,1.16,1.08,.94][g],off=[0,0,5,13,22][g];
      for(const k of p.spikes)spike(front,x,y,k.a,off*z,k.l*grow*z,k.w*z*[1,.9,.62,.4,.24][g],{cool:[0,.7,1.6,2.4,3][g],heart:g?6:7,tones:ARC});
      // flattened against the skin
      const r=[9,11,8,5,3][g]*z;for(let j=-ceil(r);j<=r;j++)for(let i=-ceil(r);i<=r;i++){const a=i*c+j*s,b=(j*c-i*s),e=hypot(a/(r*.5),b/r);if(e<1&&a<r*.45)put(front,x+i,y+j,ARC[e>.8?2:e>.58?4:e>.32?(g>1?4:5):g>1?5:g?6:7]);}
      shine(x-c*6,y-s*6,(38-g*4)*z,.52*exp(-g/2));
    }
    for(const k of p.on){const u=g/k.life;if(u>=1)continue;const at=v=>{const e=slow(v,.12);return [x+10*c+cos(k.a)*k.v*e,min(FLOOR-1,y+10*s+sin(k.a)*k.v*e+.2*v*v)];},[X,Y]=at(g+.6),[A,B]=at(max(0,g+.6-k.l));trail(front,X,Y,A,B,1,v=>arc(6-u*3-v*2.4),u<.4&&z>1.2?2:1);}
    for(const k of p.back){const u=g/k.life;if(u>=1||g<1)continue;const e=slow(g,.09),X=x+cos(k.a)*k.v*e,Y=y+sin(k.a)*k.v*e+.24*g*g;if(Y>FLOOR-1)continue;chunk(front,k.P,X,Y,k.s*(1-u*.55),k.turn*g,g<3?[ARC[2],ARC[4],ARC[5],ARC[6]]:[ARC[1],ARC[2],ARC[3],ARC[5]],{land:FLOOR});}
  }
  // the last one goes right through: what was in the scars is driven out on the far side
  const far=t-last.n;
  if(far>=0&&far<7){
    const x=TX+18+sway(t,40),f=far;
    for(const [y,a,l,w] of [[60,-.34,36,5],[46,.06,56,7.5],[33,.3,44,6],[25,.62,28,4]])spike(front,x-4,FLOOR-y,a,[0,2,12,24,34,42,48][f],l*[.62,1.1,1.24,1.3,1.3,1.28,1.24][f],w*[1,1,.72,.48,.32,.2,.12][f],{cool:[.6,1,1.8,2.4,3,3.4,3.8][f],heart:6,tones:ARC});
    shine(x,FLOOR-42,54,.44*exp(-f/2.2));
  }
  if(kick>0)shine(TX,FLOOR-2,44,.2*min(1,kick),1.8);
  E.develop(40);
  return {back,front};
}

export const render=(n,seed=3)=>whole(halves(n,seed));
