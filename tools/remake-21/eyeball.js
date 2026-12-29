// A second drawing of critters/eyeball, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the bloodshot ball in its fleshy lids over a green pool of light, its bob, the five looks and
// the frames at which it snaps to them, the one blink before it looks down, eight motes on a tilted orbit, the colours,
// and a loop that other seeds enter elsewhere, with veins of their own.
// New: the ball is a ball. It turns, and the veins turn with it. The iris lies behind a clear cornea, deeper than its rim, so
// that it shifts inside the rim as the eye looks aside, and its far side catches the light. The lids are shells that slide
// over the ball on a curve, gather in folds when open and are lifted by the cornea when shut. The nerve is a heavy
// twisted trunk that follows late and little; the thin vessels beside it follow later and swing wide.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=192,H=216,OX=96,OY=200,T=96,HIGH=96,R=26,SHELL=27.9,{sin,cos,floor,ceil,round,min,max,abs,sqrt,hypot,atan2,PI}=Math,TAU=PI*2;
const WHITE=ramp('#2a1420 #4c2432 #6a3040 #8d505c #b07078 #c9999a #dcbcb4 #e9d4ca #f4e9de #fcf7f0 #ffffff'),FLESH=ramp('#1e0c16 #351322 #4a1a2c #632336 #7c2c40 #963b4c #b04a58 #c86269 #e07a80 #f0a09c #fbcdc0');
const IRIS=ramp('#07160c #0c2a14 #144a1f #1f6a2a #2f8c32 #3fae3a #6cc84a #9be05a #c6f27e #e8ffb0 #f8ffe0'),VEIN=ramp('#5a1420 #8a1c2c #b2243a #cc3f48 #dc6a68 #e89a90 #efbcae');
const unit=v=>{const l=hypot(...v);return v.map(c=>c/l);},SUN=unit([-.5,.62,.62]),HALF=unit([SUN[0],SUN[1],SUN[2]+1]);
const wrap=(t,n=T)=>((t%n)+n)%n,dotp=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];

// Where it looks (cells to the right and down): it snaps with a little overshoot, holds, snaps on. Frames of the original.
const LOOKS=[[0,0,0],[16.5,8.4,-2.4],[34.5,-8.8,1.6],[58.5,2.4,6.8],[75,-4,-6.8],[90,0,0]];
const look=t=>{
  t=wrap(t);let i=LOOKS.length-1;while(i>0&&t<LOOKS[i][0])i--;
  const [t0,x1,y1]=LOOKS[i],[,x0,y0]=LOOKS[(i+LOOKS.length-1)%LOOKS.length],k=clamp((t-t0)/2.4)-1,u=1+3.2*k**3+2.2*k*k;return [mix(x0,x1,u),mix(y0,y1,u)];
};
const snap=t=>max(...LOOKS.map(([a])=>max(0,1-abs(wrap(t-a+T/2)-T/2)/6)));
const shut=t=>{t=wrap(t);return t>52.2&&t<57.6?sin(PI*(t-52.2)/5.4):0;};
const place=t=>{const a=t/T*TAU;return [3*sin(a),HIGH+6*sin(2*a+.4)];};

const plan=keep(seed=>{
  const roll=dice(seed,2177),veins=[];
  // Veins grow over the ball from behind toward the iris and fork. Angles: `q` from the middle of the iris, `a` around it.
  const grow=(a,q,end,thick,fork)=>{const path=[[a,q]];let turn=roll.in(-.05,.05);while(q>end){q-=roll.in(.05,.09);turn=turn*.6+roll.in(-.075,.075);a+=turn/max(.5,sin(q));path.push([a,q]);if(fork>0&&path.length>2&&roll()<.3){fork--;grow(a+roll.in(.05,.1)*(roll()<.5?-1:1),q,end+roll.in(-.05,.3),thick-1,0);}}veins.push({thick,path});};
  for(let i=0;i<9;i++)grow((i+roll.in(-.3,.3))/9*TAU,roll.in(1.75,1.95),roll.in(.68,.98),i%3?2:3,i%3?1:3);
  return {shift:(((seed-1)*.618%1)+1)%1*T,veins,u:roll()*200,v:roll()*200,p:roll()*TAU};
});

function gleam(f,x,y,rx,ry,[a,b,c],k,air,solid,skip){
  for(let j=max(2,floor(y-ry));j<=min(H-3,y+ry);j++)for(let i=max(2,floor(x-rx));i<=min(W-3,x+rx);i++){
    const d=hypot((i+.5-x)/rx,(j+.5-y)/ry);if(d>=1)continue;const o=j*W+i;if(skip&&skip[o])continue;
    const q=(1-d*d)**2*k*mix(air,solid,(f.color[o]>>>24)/255),l=f.light[o];f.light[o]=min(255,(l&255)+round(a*q))|min(255,(l>>>8&255)+round(b*q))<<8|min(255,(l>>>16&255)+round(c*q))<<16;
  }
}
const pick=(set,v)=>set[clamp(floor(v),0,set.length-1)];

// The ball, seen cell by cell, nine looks into each. Kinds: 1 white, 2 iris, 3 pupil, 4 upper lid, 5 lower lid, 6 wet rim.
const LIMBUS=.868,PLANE=.79*R,WIDE=.475*R;
function ball(f,S,t,cx,cy,kind){
  const [lx,ly]=look(t),L=shut(t),gx=lx/20,gy=-ly/20,G=[gx,gy,sqrt(1-gx*gx-gy*gy)],E=unit([1-G[0]*G[0],-G[0]*G[1],-G[0]*G[2]]),F=[G[1]*E[2]-G[2]*E[1],G[2]*E[0]-G[0]*E[2],G[0]*E[1]-G[1]*E[0]];
  const start=snap(t),pupil=(4.7+.8*sin(t/T*TAU*2)-.9*start)/R;
  // The edges of the lids, as angles about the line from corner to corner. They follow the look a little.
  const rise=mix(.80+.10*G[1]+.05*start,-.40,L),fall=mix(-.90+.07*G[1]-.04*start,-.43,L),edge=(a,x)=>SHELL*sin(a)*max(0,1-(x/SHELL)**2)**(.36+.1*L);
  const at=(x,y)=>{
    const d2=x*x+y*y;if(d2>SHELL*SHELL)return null;
    const up=edge(rise,x),dn=edge(fall,x);
    if(y>up||y<dn){
      // A lid. Its skin gathers in folds behind the edge when it is open; shut, it is smooth and swells over the cornea.
      const high=y>up,z=sqrt(SHELL*SHELL-d2);let n=[x/SHELL,y/SHELL,z/SHELL];const m=high?y-up:dn-y,q=dotp(n,G),near=clamp((q-.8)/.2);
      if(near>0){const k=.75*sin(PI*near)*L;n=unit([n[0]+(n[0]-G[0]*q)*k*2.2,n[1]+(n[1]-G[1]*q)*k*2.2,n[2]]);}
      if(m<2.3){const k=1-m/2.3;n=unit([n[0],n[1]+(high?-1:1)*k*.9,n[2]+.2]);const day=dotp(n,SUN);return [6,high?3.2+4.6*max(0,day)+(m<1?-1.6*(1-L):0):5+4.6*max(0,day)];}
      const ply=high?(1-L)*(m<4?-1.5:m<5?1.1:m>7&&m<8.1?-1.1:0):(m>4&&m<5?-1:0),day=dotp(n,SUN),h=grain(x*6+S.u,y*9+S.v+(high?rise*60:0));
      return [high?4:5,1.7+7.4*max(0,day)**.9+ply+(h-.5)*.55-(n[2]<.3?1:0)-(high?0:.2)];
    }
    if(d2>R*R)return [6,.6];
    const z=sqrt(R*R-d2),n=[x/R,y/R,z/R],q=dotp(n,G),day=dotp(n,SUN),shade=2.6*smooth(4.6,.4,up-y)+1.5*smooth(2.6,.2,y-dn);
    if(q>LIMBUS){
      // Through the cornea onto the iris, a shallow bowl behind the rim.
      const w=(PLANE-x*G[0]-y*G[1])/G[2],p=[x-G[0]*PLANE,y-G[1]*PLANE,w-G[2]*PLANE],a=dotp(p,E),b=dotp(p,F),r=hypot(a,b)/WIDE,rr=hypot(a,b)/R;
      if(r>1||q<LIMBUS+.014)return [2,1.1-shade*.3+(q<LIMBUS+.008?1.6:0)];
      if(rr<pupil)return [3,rr>pupil-.03&&p[1]<-1?1.6:.2];
      const ca=a/(r*WIDE),sa=b/(r*WIDE),ang=atan2(b,a),strand=grain(ca*58+90+S.p*9,sa*58+90+r*4),wave=.035*sin(ang*11+S.p)+.03*sin(ang*7),far=-(p[0]*SUN[0]+p[1]*SUN[1])/(WIDE*r||1);
      let v=r<.52+wave?7.1+2.6*(strand-.45):r<.6+wave?8.6+(strand-.5):r<.88?4.7+4.6*(strand-.45)-1.6*(r-.6):2.6+2*(strand-.5);
      v+=1.9*far*smooth(.35,.95,r)-shade*.9+(rr<pupil+.035?-2.4:0);return [2,v];
    }
    return [1,3.3+7.6*smooth(-.42,.8,day)-shade-1.3*smooth(LIMBUS-.055,LIMBUS,q)-(n[2]<.32?1:0)];
  };
  const box=ceil(SHELL)+1;
  for(let j=-box;j<box;j++)for(let i=-box;i<box;i++){
    const num=[0,0,0,0,0,0,0],sum=[0,0,0,0,0,0,0];let any=0;
    for(let b=0;b<3;b++)for(let a=0;a<3;a++){const s=at(i+(a+.5)/3,-(j+(b+.5)/3));if(s){any++;num[s[0]]++;sum[s[0]]+=s[1];}}
    if(any<5)continue;let k=1;for(let e=2;e<7;e++)if(num[e]>num[k])k=e;
    const o=(cy+j)*W+cx+i,v=sum[k]/num[k];f.color[o]=k===1?pick(WHITE,v):k<4?pick(IRIS,v):pick(FLESH,v);kind[o]=k;
  }
  // Veins lie on the ball: drawn as single cells, darker toward the back, thicker where they rise.
  for(const {thick,path} of S.veins){
    const cells=[];
    for(let i=1;i<path.length;i++)for(let e=0;e<8;e++){
      const a=mix(path[i-1][0],path[i][0],e/8),q=mix(path[i-1][1],path[i][1],e/8),s=sin(q),p=[0,1,2].map(k=>(E[k]*cos(a)*s+F[k]*sin(a)*s+G[k]*cos(q))*R);if(p[2]<1.5)continue;
      const x=cx+floor(p[0]),y=cy+floor(-p[1]),m=cells.length,l=cells[m-1],k=cells[m-2];if(l&&l[0]===x&&l[1]===y)continue;
      // A corner is cut, so that the thread stays one cell thick and unbroken.
      if(k&&abs(k[0]-x)<2&&abs(k[1]-y)<2)cells.pop();cells.push([x,y,q]);
    }
    for(const [x,y,q] of cells){const o=y*W+x;if(kind[o]!==1)continue;const c=pick(VEIN,(thick>2?1.5:thick>1?2.4:3.2)+2.2*smooth(1.45,.75,q));f.color[o]=c;if(thick>2&&q>1.25&&kind[o+1]===1)over(f.color,o+1,VEIN[3],.6);}
  }
  // Wet light: a window on the cornea that wanders less than the look, a small one across from it, a sheen on the white.
  const wet=(x,y,list,a=1)=>{for(const [i,j] of list){const o=(cy+floor(-y)+j)*W+cx+floor(x)+i;if(kind[o]>0&&kind[o]<4)over(f.color,o,WHITE[10],a);}},kx=gx*.5*R+HALF[0]*.4*R,ky=gy*.5*R+HALF[1]*.42*R;
  wet(kx-1,ky+1,[[0,-1],[1,-1],[2,-1],[-1,0],[0,0],[1,0],[2,0],[-1,1],[0,1],[1,1],[0,2]]);wet(gx*.8*R+4.4,gy*.8*R-5,[[0,0],[1,0],[1,-1]],.8);wet(HALF[0]*R*1.35,HALF[1]*R*1.02,[[0,0],[1,-1],[2,-1]],.9);
  return {G,L,start,x:cx+gx*PLANE,y:cy-gy*PLANE};
}

// A cord hung from the back of the ball. `path(s)` is its middle, `thick(s)` half its width, `s` cells from the root.
function cord(f,path,thick,long,tone,kind){
  const pts=[];for(let s=0;s<=long;s+=.5)pts.push([...path(s),s]);
  const x0=floor(min(...pts.map(p=>p[0]))-9),x1=ceil(max(...pts.map(p=>p[0]))+9),y0=floor(min(...pts.map(p=>p[1]))-3),y1=ceil(max(...pts.map(p=>p[1]))+3);
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    let best=1e9,b=null;for(const p of pts){const d=(x+.5-p[0])**2+(y+.5-p[1])**2-thick(p[2])*.2;if(d<best){best=d;b=p;}}
    const r=thick(b[2]),d=hypot(x+.5-b[0],y+.5-b[1]);if(d>max(.62,r))continue;
    const i=pts.indexOf(b),a=pts[max(0,i-1)],c=pts[min(pts.length-1,i+1)],l=hypot(c[0]-a[0],c[1]-a[1])||1,v=clamp(((x+.5-b[0])*(c[1]-a[1])-(y+.5-b[1])*(c[0]-a[0]))/l/max(.8,r),-1,1);
    const c2=tone(v,b[2]);if(c2){dot(f,x,y,c2);if(kind)kind[y*W+x]=9;}
  }
}

export function render(n,seed=1){
  const S=plan(seed),f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n)+S.shift),[px,py]=place(t),cx=OX+round(px),cy=OY-round(py),kind=new Uint8Array(W*H),beat=t/T*TAU;
  // Its shadow in a pool of green light on the ground. The pool is broken at the rim.
  const low=1-(py-HIGH)/60;
  for(let j=-9;j<=9;j++)for(let i=-58;i<=58;i++){const d=hypot((i+.5-px*.6)/56,(j+.5)/8.4),h=grain(i*4+S.u,j*17+S.v);if(d<1&&h>d*1.5-.5)dot(f,OX+i,OY+j,IRIS[d<.42?5:d<.7?4:3],(.26-.17*d)*low);}
  for(let j=-4;j<=4;j++)for(let i=-23;i<=23;i++){const d=hypot((i+.5)/(21*low),(j+.5)/3.4);if(d<1)dot(f,OX+px+i,OY+j,FLESH[0],d<.62?.62:.36);}

  // What hangs behind. Every part follows the path of the ball late: `lag` frames for each cell of length.
  const hang=(lag,swing,wave,phase,turn,x0)=>s=>{const [bx,by]=place(t-s*lag),k=s/40,q=t-s*lag*.6-1,g=(look(q)[0]+look(q-2)[0]+look(q-4)[0]+look(q-6)[0]+look(q-8)[0])/5;return [OX+bx+x0-g*turn*(1-.4*k)+swing*k**1.3*sin(beat*2-s*wave+phase),OY-by+R-5+s];};
  const orbit=[];
  for(let i=0;i<8;i++){
    const speed=(i%2?1:-1)*(i%3?1:2),r=38+i%3*4,go=q=>{const a=beat*speed+i*TAU/8-speed*q*.035*TAU/8*1.27,z=sin(a);return [OX+px+cos(a)*r,OY-py+z*10-cos(a)*6,z];};orbit.push(go);
  }
  // Motes: a bright head and a streak that thins out. Those behind the ball are drawn before it; no streak
  // is drawn across the iris.
  const motes=front=>{for(const go of orbit)for(let k=9;k>=0;k-=.25){const [x,y,z]=go(k);if((z>=0)!==front)continue;const u=1-k/9.5,under=kind[floor(y)*W+floor(x)];if(k>0&&(under===2||under===3))continue;if(k%.5===0||k<3)dot(f,x,y,IRIS[k<2.5?7:k<5?6:5],.12+.5*u*u);if(k===0){for(const [i,j,c] of [[0,-1,8],[-1,0,8],[0,0,10],[1,0,8],[0,1,7]])dot(f,x+i,y+j,IRIS[c]);}}};
  motes(false);
  const thin=(lag,swing,wave,phase,x0,long,set)=>cord(f,hang(lag,swing,wave,phase,.34,x0),s=>mix(.95,.5,s/long),long,(v,s)=>set[s>long*.75?2:v<-.1?1:0]);
  thin(.74,7.5,.1,.35,5.5,35,[FLESH[4],FLESH[6],FLESH[7]]);
  const trunk=hang(.525,5.2,.08,0,.24,1.5),fat=s=>5.6*Math.exp(-s/2.6)+mix(4.3,1.7,s/40)+.4*sin(s*.9);
  // The trunk frays at its end.
  for(const [k,l] of [[-1,6],[1,8]])cord(f,s=>{const p=trunk(36+s);return [p[0]+k*(.7+s*.1)+.5*sin(beat*3+k*2-s*.4)*s/8,p[1]];},s=>mix(1,.5,s/l),l,(v,s)=>FLESH[s>l*.6?6:v<0?7:5],kind);
  cord(f,trunk,fat,38,(v,s)=>{const day=.62*sqrt(1-v*v)-.62*v,twist=sin(v*2.6+s*.42);return pick(FLESH,2.6+5.6*max(0,day)+(twist>.72?1.3:twist<-.75?-1.5:0)-2.6*smooth(9,1,s));},kind);
  thin(.86,8.5,.12,-.5,-4.5,28,[VEIN[1],VEIN[2],VEIN[3]]);
  const eye=ball(f,S,t,cx,cy,kind);
  // One dark line round all of it.
  const solid=new Uint8Array(W*H);for(let i=0;i<solid.length;i++)solid[i]=kind[i]?1:0;
  for(let y=1;y<OY-10;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(!solid[i]&&(solid[i-1]||solid[i+1]||solid[i-W]||solid[i+W]))over(f.color,i,FLESH[0],.94);}
  motes(true);

  // Light: the iris glows on what is round it, the pupil stays dark; the air takes little, so that pale ground keeps its colour.
  const hole=kind.map(k=>k===3?1:0),open=1-eye.L;
  gleam(f,eye.x,eye.y,30,30,[120,214,74],(.3+.2*eye.start)*open,.3,.34,hole);gleam(f,eye.x,eye.y,13,13,[190,240,110],.3*open,0,.8,hole);
  gleam(f,cx,cy,84,84,[36,120,44],.3,.42,.2,hole);gleam(f,OX+px*.6,OY,62,15,[63,174,58],.2*low,.3,.8);
  for(const go of orbit){const [x,y,z]=go(0);if(z<0&&hypot(x-cx,y-cy)<R+2)continue;gleam(f,x,y,8,8,[110,224,80],.42,.24,.55,hole);}
  return f;
}
