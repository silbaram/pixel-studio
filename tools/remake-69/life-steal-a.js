// shadow/life-steal in style A, a draft beside the drawing that was confirmed first (../remake-54/life-steal.js, unchanged).
// Kept from it: the reds, the target that is struck on the first frame and bleeds, seven drops that hang round it on threads and come
// home one after the other, the red light that goes up behind the caster and ebbs, the stains on the floor; sixty-six frames, once.
// Changed is what pulls. The drops used to let go of the target by themselves and arrive as seven equal streaks. Now each hangs in a cord
// that is still rooted in the sack. The caster draws; the cord grows straight, thin and pale and trembles, and its root lifts the skin to
// a peak. It tears there: a stump springs back to the wound, and the loose end runs after the drop and winds itself up. At the heart a
// drop is pressed flat, its thread is reeled in round it for three quarters of a turn, and a bow of red is pushed out on the far side.
// Every arrival is a little stronger than the last one; the seventh carries the knot of the wound with it.
// From the design system: few flat steps with a dark rim, one narrow light, no white but in the wound of the first frame, everything
// ends from its oldest place on. There is no reference of style A for blood: this follows the five principles.
// `halves` gives what lies behind the figures and what lies before them; `render` puts the one over the other.
import {clamp,dice,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {ramp} from '../remake-2/quiet-ink.js';
import {easel,slow,soft,whole} from '../remake-64/style-a.js';
import {strokes} from '../remake-65/strike.js';

const W=368,H=200,LAST=66,TX=280,TY=136,HX=74,HY=144,FLOOR=184,{sin,cos,tan,floor,ceil,round,min,max,abs,hypot,sqrt,exp,atan2,PI}=Math,TAU=PI*2;
const RED=ramp('#14040a #3a0a14 #6a101c #a01824 #d42a30 #ff5a50 #ff9a8a #ffe6de'),red=v=>RED[clamp(round(v),0,7)];
const LAMP=[190,24,30];
const N=7;
// The target of the stage is struck once, on frame 1: how far a place `high` above the floor has gone to the right on every frame.
const bent=(()=>{let a=0,v=0;return Array.from({length:LAST},(_,n)=>{if(n===1)v+=1.6;if(n){v+=(-60*a-3.4*v)/30;a+=v/30;}return a;});})();
const sway=(t,high)=>{const n=clamp(floor(t),0,LAST-1);return 2*round(high/2*tan(bent[n])*.8);};

const plan=keep(seed=>{
  const q=dice(seed,3473);
  // where the cords are rooted: across the chest, unlike far apart
  const order=[3,1,5,2,6,0,4];
  const orbs=Array.from({length:N},(_,i)=>{
    const k=order[i],a=-PI/2+(k-3)*.37+q.in(-.1,.1),far=q.in(30,44)-(k===3?4:0),r=[4.2,3.6,4.4,3.8,4.6,4,5.6][i]*q.in(.94,1.06);
    // it is drawn from `pull` on, tears off at `snap` and is home at `home`
    const snap=12.4+i*2.35+q.in(-.3,.3),fly=[12.2,11.6,11,10.6,10.2,9.8,9.6][i];
    return {i,rx:(k-3)*4.4+q.in(-1.5,1.5),ry:-2+abs(k-3)*3+q.in(-4,4),hx:cos(a)*far+3,hy:sin(a)*far,r,pull:5.5+i*2,snap,home:snap+fly,key:q()*60,ph:q()*TAU,beat:q.in(.8,1.1),lift:[-34,18,-14,-46,26,6,-28][i],wind:i&1?1:-1,
      beads:Array.from({length:3},()=>({b:q.in(.1,.55),vx:q.in(-1.6,.6),vy:q.in(-1.4,.6)}))};
  });
  return {
    own:q()*90,orbs,
    drops:Array.from({length:15},(_,i)=>({x:q.in(-7,7),y:q.in(-6,7),vx:q.in(-3.4,6),vy:q.in(-9,-1.2),r:i%4===0?2.5:1.5})),
    burst:Array.from({length:9},(_,i)=>({a:-.1+q.in(-1.25,1.25)+(i%4===3?PI:0),l:q.in(14,30),w:q.in(2.4,4.6),late:q.in(0,.6),key:q()*60})),
    rise:Array.from({length:16},(_,i)=>({i:i%N,x:q.in(-19,19),y:q.in(-30,22),vx:q.in(-.4,.4),up:q.in(.9,2.1),life:q.in(13,24),ph:q()*TAU,l:q.in(2,5)})),
  };
});

export function halves(n,seed=11){
  const t=floor(n),E=easel(W,H),{back,front,put,halo,trail}=E,{lick,pour,spike}=strokes(E,W,H);
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),shine=(x,y,r,p,wide=1)=>halo(LAMP,x,y,r,p,wide);
  // a drop: blunt in front and drawn out behind along (c,s); a dark rim, a lit upper side and one small light
  const drop=(f,x,y,r,long,c,s,v=0)=>{
    const R=ceil(r*max(1,long)+r)+2;for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
      const X=floor(x)+i+.5-x,Y=floor(y)+j+.5-y,a=X*c+Y*s,b=Y*c-X*s,back_=a<0,l=back_?r*long:r,w=back_?r*(1-(-a/l))**.7:r*sqrt(max(0,1-(a/l)**2));if(abs(a)>l||abs(b)>w)continue;
      const e=back_?max(abs(b)/w,-a/l*.8):hypot(a,b)/r;put(f,x+i,y+j,hypot(X+r*.3,Y+r*.36)<r*.26?RED[7]:red((e>.8?1:e>.56?3:Y<-r*.1?5:4)+v));
    }
  };
  // a line of blood through its points; `wide(u)` is how thick it is, `tone(u)` how bright
  const cord=(f,L,wide,tone)=>{
    let long=0;const at=[0];for(let i=1;i<L.length;i++)at.push(long+=hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1]));if(long<1)return;
    for(let i=1;i<L.length;i++){const [a,b]=L[i-1],[c,d]=L[i],l=at[i]-at[i-1]||1,nx=-(d-b)/l,ny=(c-a)/l;for(let s=0;s<l;s+=.7){const u=(at[i-1]+s)/long,w=wide(u);if(w<=.15)continue;const X=mix(a,c,s/l),Y=mix(b,d,s/l),h=max(.35,w);for(let k=-h;k<=h;k+=.6){const e=abs(k)/h;put(f,X+nx*k,Y+ny*k,red(tone(u)-(h>1&&e>.66?2.2:0)+(h>1&&k*ny<0&&e<.66?.7:0)));}}}
  };

  // ---- the wound. It opens on the first frame, stays dark as long as cords hang in it and closes after the last one
  const gone=P.orbs[N-1].snap,W0=sway(t,46),heal=smooth(gone+2,gone+13,t),lift=P.orbs.reduce((m,b)=>max(m,t<b.snap?smooth(b.pull,b.snap,t):0),0);
  if(t>=1&&heal<1){
    const r=(8+2*smooth(1,5,t))*(1-heal*.8);
    for(let j=-ceil(r*1.4);j<=r*1.4;j++)for(let i=-ceil(r*1.5);i<=r*1.5;i++){const a=atan2(j,i),e=hypot(i/1.25,j)/(r*(1+.2*sin(a*3+P.own)+.12*sin(a*7-P.own)));if(e>1)continue;put(front,TX+W0+i,TY+j,RED[e>.82?1:e>.56?2:e>.3?(t<5?4:3):t<3?7:t<5?5:1]);}
    shine(TX+W0,TY,30+10*exp(-t/3),.2*(1-heal)+.42*exp(-(t-1)/2.6));
  }
  if(t>=1&&t<11){
    // what it throws: flat torn tongues, most of them out behind the sack, for the blow came from the left
    for(const p of P.burst){const g=t-1-p.late,u=(g+.6)/7;if(g<-.6||u>=1)continue;const o=1-(1-min(1,(g+1.6)/3.4))**2;lick(TX+W0+cos(p.a)*5,TY+sin(p.a)*5,p.a,p.l*o,p.w*(1-u*.5),{heat:.92-.42*u,bend:.5*sin(p.key),key:p.key,flow:g,root:smooth(.2,1,u),rags:smooth(.4,1,u)*.7,low:FLOOR-1});}
    pour(front,{cap:t<3?6:5,tones:RED});
  }
  for(const p of P.drops){
    if(t<1)continue;const g=t-1,G=.62,down=FLOOR-2-TY-p.y,land=(-p.vy+sqrt(p.vy*p.vy+2*G*down))/G,x=TX+p.x+p.vx*min(g,land);if(x>W-7)continue;
    if(g<land){const v=p.vy+G*g,l=hypot(p.vx,v)||1;drop(front,x,TY+p.y+p.vy*g+.5*G*g*g,p.r,1.2+min(1.6,l*.14),p.vx/l,v/l);}
    else{const u=(g-land)/22;if(u<1){const r=p.r*(1.5+1.9*min(1,(g-land)/3))*(1-u*.4);for(let i=-ceil(r);i<=r;i++)for(let j=0;j<2;j++)if(abs(i)+j*2<=r)put(back,x+i,FLOOR-2+j,RED[j?1:u<.4?3:2]);}}
  }

  // ---- the red light behind the caster. Every drop that comes home feeds it
  let flood=0,beat=0;for(const b of P.orbs){const g=t-b.home;if(g>=0){flood+=(.26+.05*b.i)*exp(-g*.055);beat=max(beat,(.6+.07*b.i)*exp(-g/2));}}
  flood=min(1,flood)*(1-smooth(46,61,t));
  if(flood>.05){
    // one mass that hugs him and streams upwards, in three flat steps; it is thickest behind his chest and torn above his head
    const wide=25+4*beat,tall=62+8*beat;
    for(let y=HY-122;y<FLOOR-1;y++)for(let x=HX-40;x<=HX+40;x++){
      const Y=(y-HY+8)/(y<HY-8?tall:44),X=(x+.5-HX)/wide,m=soft((x-HX)/8+P.own,y/17+t*.5),d=hypot(X,Y)+.5*max(0,-Y-1)+(.2+.3*clamp(-Y))*m+.11*soft(x/3.6+P.own,y/8+t*.85),v=.42+.72*flood-d;
      if(v>0)put(back,x,y,RED[v>.62?4:v>.36?3:v>.13?2:1]);
    }
    shine(HX,HY-4,46,.3*flood+.16*beat,.8);
  }
  for(const p of P.rise){const b=P.orbs[p.i],g=t-b.home;if(g<0||g>=p.life)continue;const u=g/p.life,x=HX+p.x+p.vx*g+2*sin(g*.3+p.ph),y=HY+p.y-p.up*g;trail(front,x,y,x,y+p.l*(1-u*.6),1,v=>red(5-u*2.6-v*2));}

  // ---- the drops and their cords
  for(const b of P.orbs){
    if(t<1)continue;
    const g=t-1,rx=TX+b.rx+sway(t,48-b.ry),ry=TY+b.ry,out=1-exp(-g/2.6),draw=t<b.pull?0:smooth(b.pull,b.snap,t),wob=exp(-g/6)*cos(g*b.beat+b.ph);
    // where it hangs: thrown out, held by its cord, then slowly hauled over towards the caster
    const hang=(o,d)=>{const a=atan2(b.hy,b.hx),l=hypot(b.hx,b.hy)*o*(1+.12*wob),e=d*d*(3-2*d);return [TX+b.rx*.4+cos(a)*l*(1-e)+e*(-52-b.i*2.4)+sway(t,48),TY+sin(a)*l*(1-e*.55)+e*(b.lift*.32)+(1-d)*sin(g*.42+b.ph)*1.6];};
    const [ox,oy]=hang(out,draw);
    if(t<b.snap){
      // the root is drawn out to a peak of skin; the cord sags while it is slack and trembles when it is tight
      const dx=ox-rx,dy=oy-ry,l=hypot(dx,dy)||1,c=dx/l,s=dy/l,peak=2.5+7.5*draw,sag=(1-draw)**2*min(9,l*.2),shake=draw>.35?(t&1?1:-1)*1.3*draw:0,thin=mix(1.25,.8,draw),L=[];
      for(let k=0;k<=18;k++){const u=k/18,h=4*u*(1-u);L.push([rx+dx*u-s*shake*sin(u*PI*2),ry+dy*u+sag*h+c*shake*sin(u*PI*2)]);}
      cord(front,L,u=>max(thin+(u<.16?(1-u/.16)*(1+2.8*draw):0)+(u>.86?(u-.86)*9:0),.4),u=>2.5+3.4*draw*(1-abs(u-.5)*.9)+(u>.9?1:0));
      for(let k=0;k<peak;k+=.6){const u=k/peak,w=(3.6+2*draw)*(1-u)**1.4;for(let d=-w;d<=w;d+=.6)put(front,rx+c*k-s*d,ry+s*k+c*d,RED[abs(d)>w*.62?1:d*c<0?4:3]);}
      const pull=1+.5*draw;drop(front,ox,oy,b.r*(1+.1*wob),pull+.35,-c*(draw>.2?-1:1),-s*(draw>.2?-1:1));if(draw>.5)shine(ox,oy,13,.2*draw);
      continue;
    }
    // it has torn off
    const u=(t-b.snap)/(b.home-b.snap);
    if(t-b.snap<5){
      // the stump springs back, throws a curl and falls into the wound
      const k=(t-b.snap)/5,l=(1-k)*17,a=atan2(oy-ry,ox-rx),L=[];for(let i=0;i<=12;i++){const v=i/12;L.push([rx+cos(a+b.wind*v*(1.2+3.4*k))*l*v,ry+sin(a+b.wind*v*(1.2+3.4*k))*l*v]);}
      cord(front,L,v=>1.9*(1-v*.7)*(1-k*.4),v=>4.8-k*1.6);
    }
    const [sx,sy]=hang(1,1),fly=v=>{const e=v<=0?0:.16*v+.84*v**2.5,m=1-e;return [m*m*sx+2*m*e*(mix(sx,HX,.52))+e*e*HX,m*m*sy+2*m*e*(mix(sy,HY,.5)+b.lift)+e*e*HY];};
    if(u<1){
      const [x,y]=fly(u),[X,Y]=fly(u+.02),l=hypot(X-x,Y-y)||1,c=(X-x)/l,s=(Y-y)/l;
      // the loose end: it runs along the way the drop has come and winds itself into a curl that grows tighter
      const len=mix(hypot(sx-rx,sy-ry)*.9,52,smooth(0,.5,u))*(.72+.06*b.i),L=[[x+c*b.r*.5,y+s*b.r*.5],[x,y]];let px=x,py=y,done=0;
      for(let i=1;i<=90&&done<len;i++){const z=u-i*.012,[a,d]=z>0?fly(z):[mix(sx,rx,min(1,-z*4)),mix(sy,ry,min(1,-z*4))];done+=hypot(a-px,d-py);L.push([a,d]);px=a;py=d;}
      // one mass from its blunt front to its torn end: as thick as the drop, then thinner, with the pale thread wound round it
      cord(front,L,z=>{const w=b.r*1.02*(z<.05?.72+.28*z/.05:(1-z)**.72);return z>.5&&soft(z*len/6+b.key,t*.5)>1.35-z*1.25?0:w;},z=>(z<.34?5:z<.62?4:3)-(z>.86?1:0));
      const turns=len/34*(1+.6*u);let run=0;for(let i=2;i<L.length;i++){const [a,d]=L[i-1],[e,f]=L[i],m=hypot(e-a,f-d)||1,nx=-(f-d)/m,ny=(e-a)/m;for(let k=0;k<m;k+=.6){const z=(run+k)/len,w=z*turns*TAU*b.wind+t*.7+b.ph;if(z>.94)break;const o=sin(w)*(b.r*.9*(1-z)**.6+2.2+2.4*z),q=cos(w);if(q>-.25)for(let h=0;h<(q>.35&&z<.6?2:1);h++)put(front,mix(a,e,k/m)+nx*(o+h),mix(d,f,k/m)+ny*(o+h),RED[q>.45?(z<.5?6:5):3]);}run+=m;}
      drop(front,x,y,b.r,1.5,c,s);shine(x,y,17,.26);
      for(const p of b.beads){if(u<p.b)continue;const w=(u-p.b)*(b.home-b.snap);if(w>9)continue;const [a,d]=fly(p.b);put(front,a+p.vx*w,d+p.vy*w+.2*w*w,RED[w<4?4:3]);if(w<5)put(front,a+p.vx*w+1,d+p.vy*w+.2*w*w,RED[2]);}
      continue;
    }
    // ---- home. It is pressed flat against the heart, its thread is reeled in round it, and the push comes out on the other side
    const k=t-b.home,z=.74+.07*b.i,[ax,ay]=fly(.96),way=atan2(HY-ay,HX-ax);
    if(k<9){
      const c=cos(way),s=sin(way),m=k/9,len=(1-m)*TAU*.78,from=way+PI+b.wind*m*TAU*.9;
      for(let a=0;a<len;a+=.05){const v=a/len,r=(17*(1-m)**.8+3-6*v)*z;for(let d=0;d<(1-v)*2.8+.4;d+=.7)put(front,HX+cos(from-b.wind*a)*(r-d),HY+sin(from-b.wind*a)*(r-d)*.92,red(5.6-v*2.6-m*1.6-d*.5));}
      if(k<4){const h=[10,8,5.6,3.6][floor(k)]*z,w=[3.4,5,4.6,3.4][floor(k)]*z;for(let j=-ceil(h);j<=h;j++)for(let i=-ceil(h);i<=h;i++){const A=i*c+j*s,B=j*c-i*s,e=hypot(A/w,B/h);if(e<1)put(front,HX+i,HY+j,RED[e>.8?2:e>.55?4:e>.3?5:6]);}}
      if(k<6)for(let a=-.95;a<=.95;a+=.035){const r=(12+4.4*k-.25*k*k)*z,w=(1-abs(a)/.95)*(3.4-k*.5)*z;for(let d=0;d<w;d+=.7)put(front,HX+cos(way+a)*(r-d),HY+sin(way+a)*(r-d),red(5.4-k*.55-d*.8));}
      if(b.i===N-1&&k<3)for(const [a,l] of [[-.62,20],[-.16,30],[.3,26],[.74,18]])spike(front,HX,HY,way+a,8+k*8,l+10+k*7,4.2-k*.9,{cool:.6+k*.45,heart:6,tones:RED});
      shine(HX,HY,34,.34*z*(1-m));
    }
  }
  E.develop(40);
  return {back,front};
}

export const render=(n,seed=11)=>whole(halves(n,seed));
